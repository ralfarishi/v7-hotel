import { describe, it, expect, vi, afterEach } from "vitest";

// Must mock before imports that transitively import @/env / @/lib/logger
vi.mock("@/env", () => ({
  env: {
    NODE_ENV: "test",
    RESEND_API_KEY: "re_test_key",
    RESEND_FROM_EMAIL: "test@hotel.com",
    SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
    DATABASE_URL: "postgresql://localhost:5432/test",
    TURNSTILE_SECRET_KEY: "test-turnstile-key",
    NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "test-site-key",
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_HOTEL_NAME: "v7 Hotel",
  },
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

import { verifyEnvatoLicense } from "@/lib/license";

/* ============================================================
   verifyEnvatoLicense — dev mode bypass
   ============================================================ */

describe("verifyEnvatoLicense() — dev mode bypass", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns valid: true in 'development' without calling fetch", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await verifyEnvatoLicense("any-code-123", "envato-token", "development");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.valid).toBe(true);
  });

  it("returns valid: true in 'test' without calling fetch", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await verifyEnvatoLicense("any-code-abc", "envato-token", "test");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.buyerUsername).toBe("dev-user");
      expect(result.itemName).toContain("Dev Mode");
    }
  });

  it("echoes back the purchase code in dev mode", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const result = await verifyEnvatoLicense("test-purchase-xyz", "envato-token", "development");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.purchaseCode).toBe("test-purchase-xyz");
    }
  });

  it("trims whitespace from purchase code before validating", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const result = await verifyEnvatoLicense("  padded-code  ", "envato-token", "development");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.purchaseCode).toBe("padded-code");
    }
  });
});

/* ============================================================
   verifyEnvatoLicense — empty purchase code
   ============================================================ */

describe("verifyEnvatoLicense() — empty purchase code", () => {
  it("returns valid: false when purchase code is empty", async () => {
    const result = await verifyEnvatoLicense("", "envato-token", "production");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toMatch(/empty/i);
    }
  });

  it("returns valid: false when purchase code is whitespace-only", async () => {
    const result = await verifyEnvatoLicense("   ", "envato-token", "production");
    expect(result.valid).toBe(false);
  });
});

/* ============================================================
   verifyEnvatoLicense — missing Envato token in production
   ============================================================ */

describe("verifyEnvatoLicense() — missing token in production", () => {
  it("returns valid: false when Envato token is empty in production", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await verifyEnvatoLicense("valid-code", "", "production");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.reason).toMatch(/not configured/i);

    vi.unstubAllGlobals();
  });
});

/* ============================================================
   verifyEnvatoLicense — production: successful verification
   ============================================================ */

describe("verifyEnvatoLicense() — production API calls", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("calls the Envato Author API with correct URL and token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        buyer: "john_doe",
        item: { name: "v7 Hotel PMS" },
        purchase: { code: "abc-123", sold_at: "2025-01-01T00:00:00Z" },
        expires_at: null,
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await verifyEnvatoLicense("abc-123", "envato-personal-token", "production");

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("api.envato.com");
    expect(url).toContain("abc-123");
    expect((init.headers as Record<string, string>)["Authorization"]).toBe("Bearer envato-personal-token");
  });

  it("returns valid: true with buyer and item details on success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        buyer: "alice_buyer",
        item: { name: "v7 Hotel PMS" },
        purchase: { code: "purchase-code-abc", sold_at: "2025-06-01T00:00:00Z" },
        expires_at: "2026-06-01T00:00:00Z",
      }),
    }));

    const result = await verifyEnvatoLicense("purchase-code-abc", "token", "production");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.buyerUsername).toBe("alice_buyer");
      expect(result.itemName).toBe("v7 Hotel PMS");
      expect(result.expiresAt).toBe("2026-06-01T00:00:00Z");
      expect(result.purchaseCode).toBe("purchase-code-abc");
    }
  });

  it("returns valid: false on HTTP 404 (code not found)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({}),
    }));

    const result = await verifyEnvatoLicense("invalid-code", "token", "production");
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.reason).toMatch(/not found/i);
  });

  it("returns valid: false on HTTP 401 (invalid token)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({}),
    }));

    const result = await verifyEnvatoLicense("some-code", "bad-token", "production");
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.reason).toMatch(/invalid or expired/i);
  });

  it("returns valid: false on unexpected non-ok status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({}),
    }));

    const result = await verifyEnvatoLicense("some-code", "token", "production");
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.reason).toContain("500");
  });

  it("returns valid: false when API response contains an error field", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ error: "Purchase code has been refunded" }),
    }));

    const result = await verifyEnvatoLicense("refunded-code", "token", "production");
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.reason).toContain("refunded");
  });

  it("returns valid: false when API response is missing required fields", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ buyer: "someone" }), // missing item and purchase
    }));

    const result = await verifyEnvatoLicense("partial-code", "token", "production");
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.reason).toMatch(/invalid response/i);
  });

  it("returns valid: false and captures message when fetch throws a network error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("ECONNREFUSED")));

    const result = await verifyEnvatoLicense("any-code", "token", "production");
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.reason).toContain("ECONNREFUSED");
  });

  it("returns null expiresAt when API omits expires_at", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        buyer: "buyer_x",
        item: { name: "v7 Hotel PMS" },
        purchase: { code: "code-x", sold_at: "2025-01-01T00:00:00Z" },
        // expires_at intentionally omitted
      }),
    }));

    const result = await verifyEnvatoLicense("code-x", "token", "production");
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.expiresAt).toBeNull();
  });
});
