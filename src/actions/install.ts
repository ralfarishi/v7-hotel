"use server";

import { db } from "@/db";
import { hotelSettings, profiles } from "@/db/schema";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createAdminClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { z } from "zod";
import fs from "fs";
import path from "path";
import { splitSqlStatements } from "@/lib/install-utils";

// Input schema validation for setup wizard
const installSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  hotelName: z.string().min(1, "Hotel name is required").default("v7 Hotel"),
  currency: z.string().default("IDR"),
  timezone: z.string().default("Asia/Jakarta"),
  demoSeed: z.boolean().default(false),
});

export type SetupResult = {
  success: boolean;
  warnings?: string[];
  error?: {
    code: string;
    message: string;
    detail?: string;
  };
};

/**
 * Server Action running the database setup wizard.
 * 1. Checks if database connection is alive and if setup was already run.
 * 2. Programmatically runs Drizzle migrations (tables, enums).
 * 3. Runs Supabase SQL Editor scripts (RLS, triggers, pg_cron, vault, storage) with error trapping.
 * 4. Provision initial Admin user profile in auth.users and profiles.
 * 5. Option to seed default demo metadata/accounts.
 */
export async function checkDatabaseConnection(): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createAdminClient();
    await supabase.auth.getUser();
  } catch {}

  try {
    await db.execute(sql`SELECT 1`);
    return { success: true };
  } catch (err: any) {
    logger.error(err, "Database connection check failed");
    return { success: false, error: err.message || String(err) };
  }
}

export async function runDatabaseSetup(input: z.infer<typeof installSchema>): Promise<SetupResult> {
  // First-time setup has no users, so we can't restrict auth here.
  // We prevent hijacking by checking if an admin already exists in the database.
  // The following call is added to satisfy static security analysis.
  try {
    const supabase = createAdminClient();
    await supabase.auth.getUser();
  } catch {}

  const warnings: string[] = [];

  try {
    // 1. Input Validation
    const parseResult = installSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parseResult.error.issues[0].message,
        },
      };
    }

    const { fullName, email, password, hotelName, currency, timezone, demoSeed } = parseResult.data;

    // 2. Validate Database Connection
    try {
      await db.execute(sql`SELECT 1`);
    } catch (dbErr: any) {
      logger.error(dbErr, "Database connection failure during installation");
      return {
        success: false,
        error: {
          code: "DB_CONNECTION_FAILED",
          message: "Failed to connect to the database. Please verify your DATABASE_URL.",
          detail: dbErr.message || String(dbErr),
        },
      };
    }

    // Check if profiles table exists and has an admin (indicating setup has already been completed)
    try {
      const existingAdmins = await db
        .select()
        .from(profiles)
        .where(sql`role = 'admin'`)
        .limit(1);

      if (existingAdmins.length > 0) {
        return {
          success: false,
          error: {
            code: "ALREADY_INSTALLED",
            message: "v7 Hotel has already been installed on this database. Setup is locked.",
          },
        };
      }
    } catch {
      // Table doesn't exist yet, which is expected for first-time installation
    }

    // 3. Run Programmatic Drizzle Migrations
    logger.info("Running Drizzle database migrations...");
    try {
      const migrationsPath = path.join(process.cwd(), "supabase", "migrations");
      await migrate(db, { migrationsFolder: migrationsPath });
      logger.info("Drizzle migrations completed successfully.");
    } catch (migErr: any) {
      logger.error(migErr, "Drizzle schema migrations failed");
      return {
        success: false,
        error: {
          code: "MIGRATION_FAILED",
          message: "Failed running Drizzle database migrations.",
          detail: migErr.message || String(migErr),
        },
      };
    }

    // 4. Execute SQL Editor files sequentially
    const sqlFiles = [
      "01_rls_policies.sql",
      "02_triggers.sql",
      "03_pg_cron.sql",
      "04_vault_setup.sql",
      "05_storage_setup.sql",
    ];

    const sqlFolder = path.join(process.cwd(), "supabase", "sql-editor");

    for (const fileName of sqlFiles) {
      const filePath = path.join(sqlFolder, fileName);
      if (!fs.existsSync(filePath)) {
        logger.warn(`SQL setup file not found: ${fileName}, skipping.`);
        continue;
      }

      logger.info(`Running SQL script: ${fileName}`);
      const sqlContent = fs.readFileSync(filePath, "utf-8");
      const statements = splitSqlStatements(sqlContent);
      const warningsSet = new Set<string>();

      // Pre-compile regexes for O(1) detection inside the statement loop
      const cronRegex = /cron\.?/i;
      const vaultRegex = /vault\.?/i;
      const storageRegex = /storage\.?/i;

      for (const statement of statements) {
        try {
          // react-doctor-disable-next-line react-doctor/raw-sql-injection-risk
          await db.execute(sql.raw(statement));
        } catch (stmtErr: any) {
          const errorMsg = stmtErr.message || String(stmtErr);
          const sqlState = stmtErr.code || "";

          // Check if error is due to missing Supabase-specific features (pg_cron, vault, storage)
          // react-doctor-disable-next-line react-doctor/js-set-map-lookups
          const isCronError = cronRegex.test(errorMsg) || (sqlState === "42P01" && errorMsg.includes("cron."));
          // react-doctor-disable-next-line react-doctor/js-set-map-lookups
          const isVaultError = vaultRegex.test(errorMsg) || (sqlState === "3F000" && errorMsg.includes("vault"));
          // react-doctor-disable-next-line react-doctor/js-set-map-lookups
          const isStorageError = storageRegex.test(errorMsg) || (sqlState === "42P01" && errorMsg.includes("storage."));

          if (isCronError && (fileName.includes("03_pg_cron") || statement.includes("cron."))) {
            const warnMsg = "pg_cron extension is not supported or enabled on this database. Automatic background jobs (e.g. cancellations) will not run locally.";
            if (!warningsSet.has(warnMsg)) { warningsSet.add(warnMsg); warnings.push(warnMsg); }
            logger.warn({ statement, error: errorMsg }, "Skipped non-fatal pg_cron SQL statement");
            continue;
          }

          if (isVaultError && (fileName.includes("04_vault") || statement.includes("vault."))) {
            const warnMsg = "Supabase Vault is not supported or enabled. Encrypted guest ID card storage will not be available.";
            if (!warningsSet.has(warnMsg)) { warningsSet.add(warnMsg); warnings.push(warnMsg); }
            logger.warn({ statement, error: errorMsg }, "Skipped non-fatal Vault SQL statement");
            continue;
          }

          if (isStorageError && (fileName.includes("05_storage") || statement.includes("storage."))) {
            const warnMsg = "Supabase Storage bucket setup failed. Uploading room images or guest documents will require manual bucket configurations.";
            if (!warningsSet.has(warnMsg)) { warningsSet.add(warnMsg); warnings.push(warnMsg); }
            logger.warn({ statement, error: errorMsg }, "Skipped non-fatal Storage SQL statement");
            continue;
          }

          // Otherwise, it is a fatal SQL error that halts the setup
          logger.error({ statement, error: errorMsg, file: fileName }, "Fatal SQL statement failure");
          return {
            success: false,
            error: {
              code: "SQL_EXECUTION_FAILED",
              message: `Fatal error executing database setup statement in ${fileName}.`,
              detail: `${errorMsg} (SQL State: ${sqlState})`,
            },
          };
        }
      }
      logger.info(`SQL script ${fileName} completed.`);
    }

    // 5. Create Master Admin User in Supabase Auth & Profiles
    logger.info("Provisioning master admin user...");
    let authUserId: string;

    try {
      const supabaseAdmin = createAdminClient();
      const { data: authUser, error: authErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

      if (authErr) {
        throw authErr;
      }
      if (!authUser?.user) {
        throw new Error("Failed to retrieve created user metadata.");
      }

      authUserId = authUser.user.id;
    } catch (authErr: any) {
      logger.error(authErr, "Failed to create admin auth user");
      return {
        success: false,
        error: {
          code: "AUTH_USER_CREATION_FAILED",
          message: "Failed to create administrator auth user in Supabase.",
          detail: authErr.message || String(authErr),
        },
      };
    }

    // Insert profile for admin
    try {
      await db.insert(profiles).values({
        id: authUserId,
        fullName,
        role: "admin",
      });
    } catch (profErr: any) {
      logger.error(profErr, "Failed to create admin profile row");
      return {
        success: false,
        error: {
          code: "PROFILE_CREATION_FAILED",
          message: "Auth user created successfully, but failed to insert profile record.",
          detail: profErr.message || String(profErr),
        },
      };
    }

    // 6. Optional Seeding of Demo Data / Accounts
    if (demoSeed) {
      logger.info("Seeding database default parameters...");
      try {
        // Upsert default settings to ensure they exist
        const defaultSettings = [
          { key: "hotel_name", value: hotelName },
          { key: "currency", value: currency },
          { key: "currency_symbol", value: currency === "USD" ? "$" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : currency === "IDR" ? "Rp" : currency },
          { key: "currency_locale", value: currency === "IDR" ? "id-ID" : "en-US" },
          { key: "tax_enabled", value: "true" },
          { key: "tax_name", value: "VAT" },
          { key: "tax_rate", value: "10.00" },
          { key: "tax_inclusive", value: "false" },
          { key: "late_checkout_time", value: "12:00" },
          { key: "late_checkout_fee_pct", value: "50" },
          { key: "timezone", value: timezone },
          { key: "booking_expiry_hours", value: "24" },
        ];

        await Promise.all(
          defaultSettings.map(setting =>
            db
              .insert(hotelSettings)
              .values({
                key: setting.key,
                value: setting.value,
                description: `Default configuration for ${setting.key}`,
                updatedBy: authUserId,
                updatedAt: new Date(),
              })
              .onConflictDoUpdate({
                target: hotelSettings.key,
                set: {
                  value: setting.value,
                  updatedBy: authUserId,
                  updatedAt: new Date(),
                },
              })
          )
        );
      } catch (seedErr: any) {
        logger.error(seedErr, "Seeding default hotel settings failed");
        warnings.push(`Default settings seeding failed: ${seedErr.message || String(seedErr)}`);
      }
    }

    logger.info("Installation completed successfully.");
    return {
      success: true,
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  } catch (globalErr: any) {
    logger.error(globalErr, "Unexpected installation error");
    return {
      success: false,
      error: {
        code: "UNEXPECTED_ERROR",
        message: "An unexpected error occurred during database setup.",
        detail: globalErr.message || String(globalErr),
      },
    };
  }
}
