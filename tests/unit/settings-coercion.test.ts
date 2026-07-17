import { describe, it, expect, vi, beforeEach } from "vitest";
import { getSettings, clearSettingsCache } from "@/lib/settings";
import { db } from "@/db";

/**
 * Tests for getSettings() — specifically the key-coercion loop and edge cases
 * not covered by settings-branding.test.ts (which focuses on hex validation,
 * cache invalidation, and action-layer behaviour).
 *
 * Coverage targets:
 *   - Boolean key coercion: "true"/"false" strings → boolean
 *   - Numeric key coercion: valid floats, integer strings → number
 *   - Numeric edge cases: "NaN", empty string, whitespace → NaN (parseFloat behaviour)
 *   - Unknown keys: forwarded as strings, do not overwrite typed defaults
 *   - Default values: returned when DB is empty
 *   - bypassCache flag: forces a fresh DB fetch even within the cache window
 */

vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
  },
}));

vi.mock("@/lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

type DbRow = { key: string; value: string };

const mockDbRows = (rows: DbRow[]) => {
  (db.select as ReturnType<typeof vi.fn>).mockReturnValue({
    from: vi.fn().mockResolvedValue(rows),
  });
};

beforeEach(() => {
  vi.clearAllMocks();
  clearSettingsCache();
});

/* ============================================================
   Default values
   ============================================================ */

describe("default values — returned when DB has no rows", () => {
  it("returns hotel_name default 'v7 Hotel' when DB is empty", async () => {
    mockDbRows([]);
    const settings = await getSettings();
    expect(settings.hotel_name).toBe("v7 Hotel");
  });

  it("returns tax_rate default 11 when DB is empty", async () => {
    mockDbRows([]);
    const settings = await getSettings();
    expect(settings.tax_rate).toBe(11);
  });

  it("returns tax_enabled default true when DB is empty", async () => {
    mockDbRows([]);
    const settings = await getSettings();
    expect(settings.tax_enabled).toBe(true);
  });

  it("returns payment_gateway default 'disabled' when DB is empty", async () => {
    mockDbRows([]);
    const settings = await getSettings();
    expect(settings.payment_gateway).toBe("disabled");
  });

  it("returns late_checkout_fee_pct default 50 when DB is empty", async () => {
    mockDbRows([]);
    const settings = await getSettings();
    expect(settings.late_checkout_fee_pct).toBe(50);
  });

  it("returns booking_expiry_hours default 24 when DB is empty", async () => {
    mockDbRows([]);
    const settings = await getSettings();
    expect(settings.booking_expiry_hours).toBe(24);
  });
});

/* ============================================================
   Boolean key coercion
   ============================================================ */

describe("boolean key coercion", () => {
  it("coerces 'true' string to boolean true for tax_enabled", async () => {
    mockDbRows([{ key: "tax_enabled", value: "true" }]);
    const settings = await getSettings();
    expect(settings.tax_enabled).toBe(true);
    expect(typeof settings.tax_enabled).toBe("boolean");
  });

  it("coerces 'false' string to boolean false for tax_enabled", async () => {
    mockDbRows([{ key: "tax_enabled", value: "false" }]);
    const settings = await getSettings();
    expect(settings.tax_enabled).toBe(false);
    expect(typeof settings.tax_enabled).toBe("boolean");
  });

  it("coerces 'true' string to boolean true for tax_inclusive", async () => {
    mockDbRows([{ key: "tax_inclusive", value: "true" }]);
    const settings = await getSettings();
    expect(settings.tax_inclusive).toBe(true);
  });

  it("coerces 'false' string to boolean false for tax_inclusive", async () => {
    mockDbRows([{ key: "tax_inclusive", value: "false" }]);
    const settings = await getSettings();
    expect(settings.tax_inclusive).toBe(false);
  });

  it("coerces 'true' string to boolean true for midtrans_is_production", async () => {
    mockDbRows([{ key: "midtrans_is_production", value: "true" }]);
    const settings = await getSettings();
    expect(settings.midtrans_is_production).toBe(true);
  });

  it("coerces 'false' string to boolean false for midtrans_is_production", async () => {
    mockDbRows([{ key: "midtrans_is_production", value: "false" }]);
    const settings = await getSettings();
    expect(settings.midtrans_is_production).toBe(false);
  });

  it("any value other than 'true' is coerced to false (e.g. 'TRUE' uppercase)", async () => {
    // The implementation uses `value === "true"` (strict equality), not a loose check.
    mockDbRows([{ key: "tax_enabled", value: "TRUE" }]);
    const settings = await getSettings();
    expect(settings.tax_enabled).toBe(false);
  });

  it("any value other than 'true' is coerced to false (e.g. '1')", async () => {
    mockDbRows([{ key: "tax_enabled", value: "1" }]);
    const settings = await getSettings();
    expect(settings.tax_enabled).toBe(false);
  });
});

/* ============================================================
   Numeric key coercion
   ============================================================ */

describe("numeric key coercion", () => {
  it("coerces valid float string to number for tax_rate", async () => {
    mockDbRows([{ key: "tax_rate", value: "11.00" }]);
    const settings = await getSettings();
    expect(settings.tax_rate).toBe(11);
    expect(typeof settings.tax_rate).toBe("number");
  });

  it("coerces integer string to number for late_checkout_fee_pct", async () => {
    mockDbRows([{ key: "late_checkout_fee_pct", value: "75" }]);
    const settings = await getSettings();
    expect(settings.late_checkout_fee_pct).toBe(75);
  });

  it("coerces decimal string to number for tax_rate", async () => {
    mockDbRows([{ key: "tax_rate", value: "8.5" }]);
    const settings = await getSettings();
    expect(settings.tax_rate).toBeCloseTo(8.5);
  });

  it("coerces booking_expiry_hours string to number", async () => {
    mockDbRows([{ key: "booking_expiry_hours", value: "48" }]);
    const settings = await getSettings();
    expect(settings.booking_expiry_hours).toBe(48);
    expect(typeof settings.booking_expiry_hours).toBe("number");
  });

  it("produces NaN for a non-numeric string (parseFloat behaviour)", async () => {
    // This is a known parseFloat edge-case — the implementation passes through NaN
    // rather than falling back to the default. Documenting the actual behaviour.
    mockDbRows([{ key: "tax_rate", value: "not-a-number" }]);
    const settings = await getSettings();
    expect(isNaN(settings.tax_rate)).toBe(true);
  });

  it("produces NaN for an empty string (parseFloat behaviour)", async () => {
    mockDbRows([{ key: "tax_rate", value: "" }]);
    const settings = await getSettings();
    expect(isNaN(settings.tax_rate)).toBe(true);
  });

  it("produces 0 for '0' (parseFloat treats as valid number)", async () => {
    mockDbRows([{ key: "late_checkout_fee_pct", value: "0" }]);
    const settings = await getSettings();
    expect(settings.late_checkout_fee_pct).toBe(0);
  });
});

/* ============================================================
   String key passthrough
   ============================================================ */

describe("string key passthrough", () => {
  it("overwrites hotel_name default with DB value", async () => {
    mockDbRows([{ key: "hotel_name", value: "Seaside Resort" }]);
    const settings = await getSettings();
    expect(settings.hotel_name).toBe("Seaside Resort");
  });

  it("overwrites currency default with DB value", async () => {
    mockDbRows([{ key: "currency", value: "USD" }]);
    const settings = await getSettings();
    expect(settings.currency).toBe("USD");
  });

  it("overwrites payment_gateway default with DB value", async () => {
    mockDbRows([{ key: "payment_gateway", value: "stripe" }]);
    const settings = await getSettings();
    expect(settings.payment_gateway).toBe("stripe");
  });

  it("overwrites timezone default with DB value", async () => {
    mockDbRows([{ key: "timezone", value: "America/New_York" }]);
    const settings = await getSettings();
    expect(settings.timezone).toBe("America/New_York");
  });

  it("handles an unknown key by storing it as string (does not throw)", async () => {
    mockDbRows([{ key: "unknown_future_key", value: "some-value" }]);
    // Should not throw; unknown keys are written via the string branch
    await expect(getSettings()).resolves.not.toThrow();
  });
});

/* ============================================================
   Multiple rows — DB overrides multiple defaults at once
   ============================================================ */

describe("multiple row processing", () => {
  it("applies all rows from a mixed payload correctly", async () => {
    mockDbRows([
      { key: "hotel_name", value: "Mountain Lodge" },
      { key: "tax_rate", value: "10.00" },
      { key: "tax_enabled", value: "false" },
      { key: "late_checkout_fee_pct", value: "25" },
      { key: "currency", value: "SGD" },
    ]);

    const settings = await getSettings();

    expect(settings.hotel_name).toBe("Mountain Lodge");
    expect(settings.tax_rate).toBe(10);
    expect(settings.tax_enabled).toBe(false);
    expect(settings.late_checkout_fee_pct).toBe(25);
    expect(settings.currency).toBe("SGD");
  });

  it("last row wins when the same key appears multiple times", async () => {
    // In practice Postgres won't return duplicates for a unique key, but the
    // loop processes them in order and the last value would win.
    mockDbRows([
      { key: "hotel_name", value: "First Name" },
      { key: "hotel_name", value: "Second Name" },
    ]);

    const settings = await getSettings();
    expect(settings.hotel_name).toBe("Second Name");
  });
});

/* ============================================================
   bypassCache flag
   ============================================================ */

describe("bypassCache flag", () => {
  it("re-fetches from DB even when cache is valid when bypassCache=true", async () => {
    const dbSelectMock = vi.fn().mockResolvedValue([
      { key: "hotel_name", value: "First Fetch" },
    ]);
    (db.select as ReturnType<typeof vi.fn>).mockReturnValue({
      from: dbSelectMock,
    });

    clearSettingsCache();

    // Prime the cache
    await getSettings();
    expect(dbSelectMock).toHaveBeenCalledTimes(1);

    // Normal call: reads from cache
    await getSettings();
    expect(dbSelectMock).toHaveBeenCalledTimes(1);

    // bypassCache: forces a DB call
    await getSettings(true);
    expect(dbSelectMock).toHaveBeenCalledTimes(2);
  });

  it("returns updated values when bypassCache=true and DB row changed", async () => {
    const dbSelectMock = vi
      .fn()
      .mockResolvedValueOnce([{ key: "hotel_name", value: "Old Name" }])
      .mockResolvedValueOnce([{ key: "hotel_name", value: "New Name" }]);

    (db.select as ReturnType<typeof vi.fn>).mockReturnValue({
      from: dbSelectMock,
    });

    clearSettingsCache();

    const first = await getSettings();
    expect(first.hotel_name).toBe("Old Name");

    const second = await getSettings(true);
    expect(second.hotel_name).toBe("New Name");
  });
});
