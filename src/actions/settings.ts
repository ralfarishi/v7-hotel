"use server";

import { db } from "@/db";
import { hotelSettings, profiles } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { clearSettingsCache } from "@/lib/settings";

import { verifyEnvatoLicense } from "@/lib/license";
import { validateReferenceFormat } from "@/lib/reference-generator";

const hexColorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
const updateSettingsSchema = z.record(z.string(), z.string());

/**
 * Updates hotel configuration settings in the hotel_settings table.
 * Gated with admin-only permission.
 * Triggers database-level auditing in Postgres to log updates to activity_logs.
 */
export async function updateHotelSettings(input: Record<string, string>) {
  try {
    const parseResult = updateSettingsSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const settings = parseResult.data;

    // Validate branding settings (colors must be valid hex codes)
    for (const [key, value] of Object.entries(settings)) {
      if (key.startsWith("theme_") && key.endsWith("_color")) {
        if (!hexColorRegex.test(value)) {
          return {
            error: {
              code: "VALIDATION_ERROR",
              message: `Invalid hex color code: ${value} for key ${key}`,
            },
          };
        }
      }

      if (key === "booking_ref_format" || key === "invoice_format") {
        const errorMsg = validateReferenceFormat(value);
        if (errorMsg) {
          return {
            error: {
              code: "VALIDATION_ERROR",
              message: `Format error for key "${key}": ${errorMsg}`,
            },
          };
        }
      }
    }

    // Authenticate user
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    // Verify admin role
    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    if (profileRows.length === 0) {
      return { error: { code: "FORBIDDEN", message: "Profile not found" } };
    }

    const { role } = profileRows[0];
    if (role !== "admin") {
      return { error: { code: "FORBIDDEN", message: "Admin privileges required" } };
    }

    // Bulk upsert — single DB round-trip regardless of how many settings keys are saved.
    const rows = Object.entries(settings).map(([key, value]) => ({
      key,
      value,
      updatedBy: user.id,
      updatedAt: new Date(),
    }));

    await db
      .insert(hotelSettings)
      .values(rows)
      .onConflictDoUpdate({
        target: hotelSettings.key,
        set: {
          value: sql`excluded.value`,
          updatedBy: sql`excluded.updated_by`,
          updatedAt: sql`excluded.updated_at`,
        },
      });

    // Clear settings cache to apply changes immediately
    clearSettingsCache();

    logger.info({ adminId: user.id, updatedKeys: Object.keys(settings) }, "Hotel settings updated successfully");
    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to update hotel settings");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Fetches all hotel settings from the database using Drizzle ORM.
 */
export async function getHotelSettingsAction() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };

    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    if (profileRows.length === 0 || (profileRows[0].role !== "admin" && profileRows[0].role !== "receptionist")) {
      return { error: { code: "FORBIDDEN", message: "Unauthorized access" } };
    }

    const rows = await db
      .select({
        key: hotelSettings.key,
        value: hotelSettings.value,
        description: hotelSettings.description,
      })
      .from(hotelSettings);

    return { data: rows };
  } catch (err) {
    logger.error(err, "Failed to fetch hotel settings");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Verifies the license key (purchase code) and saves it if valid.
 */
export async function verifyLicenseAction(purchaseCode: string) {
  try {
    const trimmedCode = purchaseCode.trim();
    if (!trimmedCode) {
      return { error: { code: "BAD_REQUEST", message: "Purchase code cannot be empty." } };
    }

    // Authenticate user
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    // Verify admin role
    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    if (profileRows.length === 0 || profileRows[0].role !== "admin") {
      return { error: { code: "FORBIDDEN", message: "Admin privileges required" } };
    }

    // Handle simulation for developer testing
    const nodeEnv = process.env.NODE_ENV ?? "development";
    if (nodeEnv !== "production") {
      if (trimmedCode === "INVALID-LICENSE-DEMO") {
        return {
          error: {
            code: "VALIDATION_FAILED",
            message: "The purchase code you entered is invalid or could not be found. Please check your purchase receipt.",
          },
        };
      }

      const mockResult = {
        valid: true,
        purchaseCode: trimmedCode,
        buyerUsername: "demo-buyer",
        itemName: "v7 Hotel PMS (Simulated Success)",
        expiresAt: null,
      };

      // Save to database
      await saveLicenseToDb(trimmedCode, JSON.stringify(mockResult), user.id);
      clearSettingsCache();

      return { data: mockResult };
    }

    // Production flow: get Envato Personal Token
    const envatoToken = process.env.ENVATO_PERSONAL_TOKEN ?? "";
    
    // If not configured, bypass verification progressively (unlocked by default)
    if (!envatoToken) {
      const progressiveResult = {
        valid: true,
        purchaseCode: trimmedCode,
        buyerUsername: "self-hosted-operator",
        itemName: "v7 Hotel PMS (Progressive Bypass)",
        expiresAt: null,
      };

      await saveLicenseToDb(trimmedCode, JSON.stringify(progressiveResult), user.id);
      clearSettingsCache();

      return { data: progressiveResult };
    }

    // Perform actual API check
    const result = await verifyEnvatoLicense(trimmedCode, envatoToken, "production");

    if (!result.valid) {
      return {
        error: {
          code: "VALIDATION_FAILED",
          message: result.reason,
        },
      };
    }

    // Save to database
    await saveLicenseToDb(trimmedCode, JSON.stringify(result), user.id);
    clearSettingsCache();

    return { data: result };
  } catch (err) {
    logger.error(err, "Failed to verify license");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

// Helper to save license key and status JSON to database
async function saveLicenseToDb(licenseKey: string, statusJson: string, userId: string) {
  await db
    .insert(hotelSettings)
    .values([
      { key: "license_key", value: licenseKey, updatedBy: userId, updatedAt: new Date() },
      { key: "license_status_json", value: statusJson, updatedBy: userId, updatedAt: new Date() },
    ])
    .onConflictDoUpdate({
      target: hotelSettings.key,
      set: {
        value: sql`excluded.value`,
        updatedBy: sql`excluded.updated_by`,
        updatedAt: sql`excluded.updated_at`,
      },
    });
}

