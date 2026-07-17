import { describe, it, expect, vi, beforeEach } from "vitest";
import { runDatabaseSetup } from "@/actions/install";
import { splitSqlStatements } from "@/lib/install-utils";
import { db } from "@/db";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createAdminClient } from "@/lib/supabase/server";
import fs from "fs";

// Helper utilities to parse Drizzle query wrappers in mocks
const getQueryStr = (query: any): string => {
  if (typeof query === "string") return query;
  if (!query) return "";
  if (typeof query.sql === "string") return query.sql;
  if (query.queryChunks) {
    return query.queryChunks
      .map((chunk: any) => {
        if (typeof chunk === "string") return chunk;
        if (chunk && chunk.value) {
          if (typeof chunk.value === "string") return chunk.value;
          if (Array.isArray(chunk.value)) return chunk.value.join("");
        }
        return "";
      })
      .join("");
  }
  return JSON.stringify(query) || String(query);
};

const getTableName = (table: any): string => {
  if (!table) return "";
  if (table._ && table._.name) return table._.name;
  const nameSymbol = Symbol.for("drizzle:Name");
  if (table[nameSymbol]) return table[nameSymbol];
  const origSymbol = Symbol.for("drizzle:OriginalName");
  if (table[origSymbol]) return table[origSymbol];
  return table.name || "";
};

// Mock dependencies
vi.mock("@/db", () => {
  const mockInsert = vi.fn().mockImplementation(() => {
    const mockValues = vi.fn().mockImplementation(() => {
      const promise = Promise.resolve([]);
      (promise as any).onConflictDoUpdate = vi.fn().mockResolvedValue([]);
      return promise;
    });
    return { values: mockValues };
  });

  return {
    db: {
      execute: vi.fn(),
      select: vi.fn(),
      insert: mockInsert,
    },
  };
});

vi.mock("drizzle-orm/postgres-js/migrator", () => ({
  migrate: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createAdminClient: vi.fn(),
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("fs", () => ({
  default: {
    existsSync: vi.fn(),
    readFileSync: vi.fn(),
  },
}));

describe("splitSqlStatements", () => {
  it("splits simple SQL statements by semicolon", () => {
    const sql = "SELECT 1; SELECT 2;";
    const result = splitSqlStatements(sql);
    expect(result).toEqual(["SELECT 1;", "SELECT 2;"]);
  });

  it("respects double-dollar quotes ($$) for functions and does not split internal semicolons", () => {
    const sql = `
      CREATE OR REPLACE FUNCTION test_func() RETURNS void AS $$
      BEGIN
        UPDATE t SET x = 1;
        INSERT INTO y VALUES (2);
      END;
      $$ LANGUAGE plpgsql;
      SELECT 3;
    `;
    const result = splitSqlStatements(sql);
    expect(result).toHaveLength(2);
    expect(result[0]).toContain("CREATE OR REPLACE FUNCTION test_func()");
    expect(result[1]).toBe("SELECT 3;");
  });

  it("respects named dollar quotes ($tag$) and does not split internal semicolons", () => {
    const sql = `
      CREATE OR REPLACE FUNCTION test_func() RETURNS void AS $my_tag$
      BEGIN
        UPDATE t SET x = 1;
      END;
      $my_tag$ LANGUAGE plpgsql;
      SELECT 4;
    `;
    const result = splitSqlStatements(sql);
    expect(result).toHaveLength(2);
    expect(result[0]).toContain("CREATE OR REPLACE FUNCTION test_func()");
    expect(result[1]).toBe("SELECT 4;");
  });
});

describe("runDatabaseSetup", () => {
  const mockInput = {
    fullName: "Master Admin",
      email: "admin@v7hotel.com",
      password: "securepassword123",
      hotelName: "v7 Hotel",
      currency: "IDR",
      timezone: "Asia/Jakarta",
      demoSeed: false,
  };

  const mockAuthUser = {
    user: {
      id: "admin-uuid-1234",
    },
  };

  let mockInsertProfiles: any;

  beforeEach(() => {
    vi.clearAllMocks();

    // Default db.execute mocks (connection check passes)
    (db.execute as any).mockResolvedValue([]);

    // Default profiles check (empty table -> not installed yet)
    (db.select as any).mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]), // No existing admin
        }),
      }),
    });

    // Reset insert profiles mock
    mockInsertProfiles = vi.fn().mockResolvedValue([]);
    (db.insert as any).mockImplementation((table: any) => {
      const mockValues = vi.fn().mockImplementation((valObj: any) => {
        const tableName = getTableName(table);
        if (tableName === "profiles") {
          mockInsertProfiles(valObj);
        }
        const promise = Promise.resolve([]);
        (promise as any).onConflictDoUpdate = vi.fn().mockResolvedValue([]);
        return promise;
      });
      return { values: mockValues };
    });

    // Default migrate mock
    (migrate as any).mockResolvedValue(undefined);

    // Default fs mock (setup files exist)
    (fs.existsSync as any).mockReturnValue(true);
    (fs.readFileSync as any).mockReturnValue("SELECT 1;");

    // Default Supabase Auth client mock
    const mockAuthAdminClient = {
      auth: {
        admin: {
          createUser: vi.fn().mockResolvedValue({ data: mockAuthUser, error: null }),
        },
      },
    };
    (createAdminClient as any).mockReturnValue(mockAuthAdminClient);
  });

  it("fails validation if input parameters are invalid", async () => {
    const result = await runDatabaseSetup({
      fullName: "A", // too short
      email: "invalid-email",
      password: "short",
      hotelName: "v7 Hotel",
      currency: "IDR",
      timezone: "Asia/Jakarta",
      demoSeed: false,
    });

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe("VALIDATION_ERROR");
  });

  it("returns DB_CONNECTION_FAILED if database query test throws an error", async () => {
    (db.execute as any).mockRejectedValueOnce(new Error("Connection refused"));

    const result = await runDatabaseSetup(mockInput);

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe("DB_CONNECTION_FAILED");
    expect(result.error?.detail).toContain("Connection refused");
  });

  it("returns ALREADY_INSTALLED if an admin profile already exists", async () => {
    // Mock existing admin in profiles table
    (db.select as any).mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([{ id: "existing-admin-id", role: "admin" }]),
        }),
      }),
    });

    const result = await runDatabaseSetup(mockInput);

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe("ALREADY_INSTALLED");
  });

  it("returns MIGRATION_FAILED if programmatic Drizzle migrate fails", async () => {
    (migrate as any).mockRejectedValueOnce(new Error("Migration syntax error"));

    const result = await runDatabaseSetup(mockInput);

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe("MIGRATION_FAILED");
    expect(result.error?.detail).toContain("Migration syntax error");
  });

  it("runs SQL editor scripts in sequential order", async () => {
    const executedFiles: string[] = [];
    (fs.readFileSync as any).mockImplementation((filePath: string) => {
      const fileName = filePath.split(/[/\\]/).pop() || "";
      executedFiles.push(fileName);
      return "SELECT 1;";
    });

    const result = await runDatabaseSetup(mockInput);
    if (!result.success) {
      console.log("FAIL RESULT:", JSON.stringify(result, null, 2));
    }

    expect(result.success).toBe(true);
    expect(executedFiles).toEqual([
      "01_rls_policies.sql",
      "02_triggers.sql",
      "03_pg_cron.sql",
      "04_vault_setup.sql",
      "05_storage_setup.sql",
    ]);
    expect(migrate).toHaveBeenCalled();
  });

  it("records non-fatal pg_cron SQL execution failures as warnings and continues", async () => {
    // Mock trigger file reading returning a cron scheduler command
    (fs.readFileSync as any).mockImplementation((filePath: string) => {
      const fileName = filePath.split(/[/\\]/).pop() || "";
      if (fileName === "03_pg_cron.sql") {
        return "SELECT cron.schedule('job', '0 * * * *', 'SELECT cancel_expired_bookings()');";
      }
      return "SELECT 1;";
    });

    // Throw specific SQL error for cron
    (db.execute as any).mockImplementation((queryObj: any) => {
      const queryStr = getQueryStr(queryObj);
      if (queryStr.includes("cron.schedule")) {
        const err = new Error("schema 'cron' does not exist");
        (err as any).code = "42P01";
        return Promise.reject(err);
      }
      return Promise.resolve([]);
    });

    const result = await runDatabaseSetup(mockInput);

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings?.[0]).toContain("pg_cron extension is not supported");
  });

  it("records non-fatal Vault SQL failures as warnings and continues", async () => {
    (fs.readFileSync as any).mockImplementation((filePath: string) => {
      const fileName = filePath.split(/[/\\]/).pop() || "";
      if (fileName === "04_vault_setup.sql") {
        return "SELECT vault.create_secret('test');";
      }
      return "SELECT 1;";
    });

    (db.execute as any).mockImplementation((queryObj: any) => {
      const queryStr = getQueryStr(queryObj);
      if (queryStr.includes("vault.")) {
        const err = new Error("relation 'vault.decrypted_secrets' does not exist");
        (err as any).code = "42P01";
        return Promise.reject(err);
      }
      return Promise.resolve([]);
    });

    const result = await runDatabaseSetup(mockInput);

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings?.[0]).toContain("Supabase Vault is not supported");
  });

  it("records non-fatal Storage SQL failures as warnings and continues", async () => {
    (fs.readFileSync as any).mockImplementation((filePath: string) => {
      const fileName = filePath.split(/[/\\]/).pop() || "";
      if (fileName === "05_storage_setup.sql") {
        return "INSERT INTO storage.buckets (id) VALUES ('room-images');";
      }
      return "SELECT 1;";
    });

    (db.execute as any).mockImplementation((queryObj: any) => {
      const queryStr = getQueryStr(queryObj);
      if (queryStr.includes("storage.buckets")) {
        const err = new Error("relation 'storage.buckets' does not exist");
        (err as any).code = "42P01";
        return Promise.reject(err);
      }
      return Promise.resolve([]);
    });

    const result = await runDatabaseSetup(mockInput);

    expect(result.success).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings?.[0]).toContain("Supabase Storage bucket setup failed");
  });

  it("returns SQL_EXECUTION_FAILED for critical SQL execution errors", async () => {
    let callCount = 0;
    (db.execute as any).mockImplementation((queryObj: any) => {
      callCount++;
      const queryStr = getQueryStr(queryObj);
      // Throw error on something other than cron/vault/storage, ignoring initial connection check
      if (callCount > 1 && queryStr.includes("SELECT 1")) {
        const err = new Error("Syntax error near SELECT");
        (err as any).code = "42601";
        return Promise.reject(err);
      }
      return Promise.resolve([]);
    });

    const result = await runDatabaseSetup(mockInput);

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe("SQL_EXECUTION_FAILED");
    expect(result.error?.detail).toContain("Syntax error");
  });

  it("returns AUTH_USER_CREATION_FAILED if Supabase Auth user registration fails", async () => {
    const mockAuthAdminClient = {
      auth: {
        admin: {
          createUser: vi.fn().mockResolvedValue({ data: null, error: new Error("Auth provider signup limits reached") }),
        },
      },
    };
    (createAdminClient as any).mockReturnValue(mockAuthAdminClient);

    const result = await runDatabaseSetup(mockInput);

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe("AUTH_USER_CREATION_FAILED");
    expect(result.error?.detail).toContain("Auth provider signup limits");
  });

  it("inserts default hotel settings if demoSeed: true is passed", async () => {
    const insertedSettings: string[] = [];

    // Mock profiles table insert
    const mockInsertProfiles = vi.fn().mockResolvedValue([]);
    (db.insert as any).mockImplementation((table: any) => {
      const tableName = getTableName(table);
      if (tableName === "profiles") {
        return { values: mockInsertProfiles };
      }
      // hotelSettings mock chaining insert().values().onConflictDoUpdate()
      if (tableName === "hotel_settings") {
        return {
          values: vi.fn().mockImplementation((valObj: any) => {
            insertedSettings.push(valObj.key);
            return {
              onConflictDoUpdate: vi.fn().mockResolvedValue([]),
            };
          }),
        };
      }
      return { values: vi.fn().mockResolvedValue([]) };
    });

    const result = await runDatabaseSetup({
      ...mockInput,
      demoSeed: true,
    });

    expect(result.success).toBe(true);
    expect(mockInsertProfiles).toHaveBeenCalledWith(
      expect.objectContaining({
        fullName: "Master Admin",
        role: "admin",
      })
    );
    expect(insertedSettings).toContain("hotel_name");
    expect(insertedSettings).toContain("currency");
    expect(insertedSettings).toContain("tax_enabled");
    expect(insertedSettings).toContain("booking_expiry_hours");
  });
});
