import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock env and logger before any module that transitively imports @/env is loaded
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

import {
  StripeAdapter,
  MidtransAdapter,
  DisabledGatewayAdapter,
  resolvePaymentGateway,
  type GuestDetails,
} from "@/lib/payment-gateway";
import type { HotelSettings } from "@/lib/settings";

/* ============================================================
   Helpers
   ============================================================ */

const GUEST: GuestDetails = {
  firstName: "Jane",
  lastName: "Doe",
  email: "jane@example.com",
  phone: "+6281234567890",
};

function makeSettings(overrides: Partial<HotelSettings> = {}): HotelSettings {
  return {
    hotel_name: "Test Hotel",
    currency: "IDR",
    currency_symbol: "Rp",
    currency_locale: "id-ID",
    tax_enabled: true,
    tax_name: "PPN",
    tax_rate: 11,
    tax_inclusive: false,
    late_checkout_time: "12:00",
    late_checkout_fee_pct: 50,
    booking_expiry_hours: 24,
    timezone: "Asia/Jakarta",
    
    // Policies
    hotel_terms_conditions: "Test terms",
    early_checkin_full_cutoff: "06:00",
    early_checkin_half_cutoff: "10:00",
    late_checkout_grace_cutoff: "13:00",
    late_checkout_half_cutoff: "18:00",
    invoice_format: "INV-{YYYYMMDD}-{NUM:5}",
    theme_primary_color: "#6B3F26",
    theme_secondary_color: "#3B2314",
    theme_accent_color: "#A0522D",
    theme_background_color: "#F2EDE4",
    theme_surface_color: "#E4DDD2",
    theme_foreground_color: "#FDFAF5",
    theme_muted_color: "#8A7060",
    theme_border_color: "#D4C9BB",
    logo_url: "",
    invoice_logo_url: "",
    contact_phone: "",
    contact_email: "",
    contact_address: "",
    contact_maps_embed: "",
    custom_head_scripts: "",
    custom_body_scripts: "",
    seo_meta_title: "",
    seo_meta_description: "",
    seo_meta_keywords: "",
    seo_meta_image: "",
    seo_favicon_url: "",
    cms_hero_section: "",
    cms_philosophy_section: "",
    cms_testimonials: "",
    cms_destinations: "",
    payment_gateway: "disabled",
    stripe_publishable_key: "",
    stripe_secret_key: "",
    stripe_webhook_secret: "",
    midtrans_client_key: "",
    midtrans_server_key: "",
    midtrans_is_production: false,
    resend_api_key_override: "",
    resend_from_email_override: "",
    turnstile_site_key_override: "",
    ...overrides,
  } as HotelSettings;
}

/* ============================================================
   resolvePaymentGateway factory
   ============================================================ */

describe("resolvePaymentGateway()", () => {
  it("returns DisabledGatewayAdapter when gateway is 'disabled'", () => {
    const adapter = resolvePaymentGateway(makeSettings({ payment_gateway: "disabled" }));
    expect(adapter.name).toBe("disabled");
    expect(adapter).toBeInstanceOf(DisabledGatewayAdapter);
  });

  it("returns StripeAdapter when gateway is 'stripe' and credentials are present", () => {
    const adapter = resolvePaymentGateway(
      makeSettings({
        payment_gateway: "stripe",
        stripe_secret_key: "sk_test_abc",
        stripe_publishable_key: "pk_test_abc",
      })
    );
    expect(adapter.name).toBe("stripe");
    expect(adapter).toBeInstanceOf(StripeAdapter);
  });

  it("falls back to DisabledGatewayAdapter when Stripe keys are missing", () => {
    const adapter = resolvePaymentGateway(
      makeSettings({ payment_gateway: "stripe", stripe_secret_key: "", stripe_publishable_key: "" })
    );
    expect(adapter.name).toBe("disabled");
  });

  it("falls back to DisabledGatewayAdapter when only stripe_secret_key is missing", () => {
    const adapter = resolvePaymentGateway(
      makeSettings({ payment_gateway: "stripe", stripe_secret_key: "", stripe_publishable_key: "pk_test_abc" })
    );
    expect(adapter.name).toBe("disabled");
  });

  it("falls back to DisabledGatewayAdapter when only stripe_publishable_key is missing", () => {
    const adapter = resolvePaymentGateway(
      makeSettings({ payment_gateway: "stripe", stripe_secret_key: "sk_test_abc", stripe_publishable_key: "" })
    );
    expect(adapter.name).toBe("disabled");
  });

  it("returns MidtransAdapter when gateway is 'midtrans' and credentials are present", () => {
    const adapter = resolvePaymentGateway(
      makeSettings({
        payment_gateway: "midtrans",
        midtrans_server_key: "SB-Mid-server-xxx",
        midtrans_client_key: "SB-Mid-client-xxx",
      })
    );
    expect(adapter.name).toBe("midtrans");
    expect(adapter).toBeInstanceOf(MidtransAdapter);
  });

  it("falls back to DisabledGatewayAdapter when Midtrans keys are missing", () => {
    const adapter = resolvePaymentGateway(
      makeSettings({ payment_gateway: "midtrans", midtrans_server_key: "", midtrans_client_key: "" })
    );
    expect(adapter.name).toBe("disabled");
  });

  it("falls back to DisabledGatewayAdapter when only midtrans_server_key is missing", () => {
    const adapter = resolvePaymentGateway(
      makeSettings({ payment_gateway: "midtrans", midtrans_server_key: "", midtrans_client_key: "SB-Mid-client-xxx" })
    );
    expect(adapter.name).toBe("disabled");
  });
});

/* ============================================================
   StripeAdapter constructor
   ============================================================ */

describe("StripeAdapter constructor", () => {
  it("throws when secretKey is empty", () => {
    expect(() => new StripeAdapter("", "pk_test_abc")).toThrow("secretKey is required");
  });

  it("throws when publishableKey is empty", () => {
    expect(() => new StripeAdapter("sk_test_abc", "")).toThrow("publishableKey is required");
  });

  it("throws when both keys are empty", () => {
    expect(() => new StripeAdapter("", "")).toThrow();
  });
});

/* ============================================================
   StripeAdapter - createPaymentSession
   ============================================================ */

describe("StripeAdapter.createPaymentSession()", () => {
  const adapter = new StripeAdapter("sk_test_secret", "pk_test_public");
  const BOOKING_ID = "booking-uuid-1234-5678";

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls Stripe API with correct Authorization header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "pi_123", client_secret: "pi_123_secret", status: "requires_payment_method" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await adapter.createPaymentSession(BOOKING_ID, 500_000, GUEST);

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.stripe.com/v1/payment_intents");
    expect((init.headers as Record<string, string>)["Authorization"]).toBe("Bearer sk_test_secret");
  });

  it("converts amount to cents", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "pi_abc", client_secret: "pi_abc_secret", status: "requires_payment_method" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await adapter.createPaymentSession(BOOKING_ID, 1500.75, GUEST);

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = new URLSearchParams(init.body as string);
    expect(body.get("amount")).toBe("150075");
  });

  it("returns token and redirectUrl on success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "pi_xyz", client_secret: "pi_xyz_secret", status: "requires_payment_method" }),
    }));

    const result = await adapter.createPaymentSession(BOOKING_ID, 100_000, GUEST);
    expect(result.token).toBe("pi_xyz_secret");
    expect(result.referenceId).toBe("pi_xyz");
    expect(result.redirectUrl).toContain("/booking/stripe-payment");
    expect(result.redirectUrl).toContain("pk_test_public");
  });

  it("includes guest email in receipt_email", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "pi_123", client_secret: "pi_123_secret", status: "requires_payment_method" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await adapter.createPaymentSession(BOOKING_ID, 200_000, GUEST);

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = new URLSearchParams(init.body as string);
    expect(body.get("receipt_email")).toBe("jane@example.com");
  });

  it("throws when Stripe API returns a non-ok response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => "Unauthorized",
    }));

    await expect(adapter.createPaymentSession(BOOKING_ID, 100, GUEST)).rejects.toThrow("Stripe API error: 401");
  });
});

/* ============================================================
   StripeAdapter - verifyPayment
   ============================================================ */

describe("StripeAdapter.verifyPayment()", () => {
  const adapter = new StripeAdapter("sk_test_secret", "pk_test_public");

  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  const cases: Array<[string, "pending" | "success" | "failed" | "expired"]> = [
    ["succeeded", "success"],
    ["processing", "pending"],
    ["requires_payment_method", "failed"],
    ["canceled", "expired"],
    ["requires_action", "pending"], // unmapped → default pending
  ];

  it.each(cases)("maps Stripe status '%s' → '%s'", async (stripeStatus, expected) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: stripeStatus }),
    }));

    const result = await adapter.verifyPayment("pi_123");
    expect(result.status).toBe(expected);
    expect(result.rawStatus).toBe(stripeStatus);
    expect(result.referenceId).toBe("pi_123");
  });

  it("returns 'failed' status when API call fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    const result = await adapter.verifyPayment("pi_err");
    expect(result.status).toBe("failed");
    expect(result.rawStatus).toBe("error");
  });
});

/* ============================================================
   StripeAdapter - refundPayment
   ============================================================ */

describe("StripeAdapter.refundPayment()", () => {
  const adapter = new StripeAdapter("sk_test_secret", "pk_test_public");

  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to /v1/refunds with correct amount in cents", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "re_abc123", status: "succeeded" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await adapter.refundPayment("pi_xyz", 250.5);

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.stripe.com/v1/refunds");
    const body = new URLSearchParams(init.body as string);
    expect(body.get("amount")).toBe("25050");
    expect(result.refundId).toBe("re_abc123");
    expect(result.status).toBe("success");
  });

  it("returns 'failed' when refund API call fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      text: async () => "Bad Request",
    }));

    const result = await adapter.refundPayment("pi_xyz", 100);
    expect(result.status).toBe("failed");
    expect(result.refundId).toBe("");
  });
});

/* ============================================================
   MidtransAdapter constructor
   ============================================================ */

describe("MidtransAdapter constructor", () => {
  it("throws when serverKey is empty", () => {
    expect(() => new MidtransAdapter("", "client-key", false)).toThrow("serverKey is required");
  });

  it("throws when clientKey is empty", () => {
    expect(() => new MidtransAdapter("server-key", "", false)).toThrow("clientKey is required");
  });
});

/* ============================================================
   MidtransAdapter - createPaymentSession
   ============================================================ */

describe("MidtransAdapter.createPaymentSession()", () => {
  const sandboxAdapter = new MidtransAdapter("SB-Mid-server-xxx", "SB-Mid-client-xxx", false);
  const productionAdapter = new MidtransAdapter("Mid-server-xxx", "Mid-client-xxx", true);
  const BOOKING_ID = "book-uuid-abcd-efgh";

  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  it("calls sandbox Snap API in non-production mode", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: "snap-token-123", redirect_url: "https://app.sandbox.midtrans.com/pay/xxx" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await sandboxAdapter.createPaymentSession(BOOKING_ID, 300_000, GUEST);

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("sandbox.midtrans.com");
  });

  it("calls production Snap API when isProduction is true", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: "snap-token-prod", redirect_url: "https://app.midtrans.com/pay/xxx" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await productionAdapter.createPaymentSession(BOOKING_ID, 300_000, GUEST);

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("https://app.midtrans.com");
    expect(url).not.toContain("sandbox");
  });

  it("uses Basic Auth header derived from serverKey", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: "t", redirect_url: "https://x.com" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await sandboxAdapter.createPaymentSession(BOOKING_ID, 100_000, GUEST);

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const expectedAuth = `Basic ${Buffer.from("SB-Mid-server-xxx:").toString("base64")}`;
    expect((init.headers as Record<string, string>)["Authorization"]).toBe(expectedAuth);
  });

  it("includes customer details in the request body", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: "t", redirect_url: "https://x.com" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await sandboxAdapter.createPaymentSession(BOOKING_ID, 100_000, GUEST);

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const payload = JSON.parse(init.body as string) as {
      customer_details: { first_name: string; email: string };
    };
    expect(payload.customer_details.first_name).toBe("Jane");
    expect(payload.customer_details.email).toBe("jane@example.com");
  });

  it("returns token and referenceId on success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: "snap-token-ok", redirect_url: "https://midtrans.com/pay/ref" }),
    }));

    const result = await sandboxAdapter.createPaymentSession(BOOKING_ID, 200_000, GUEST);
    expect(result.token).toBe("snap-token-ok");
    expect(result.redirectUrl).toBe("https://midtrans.com/pay/ref");
    expect(result.referenceId).toMatch(/^HTL-/);
  });

  it("throws when Midtrans API returns non-ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      text: async () => "Forbidden",
    }));

    await expect(sandboxAdapter.createPaymentSession(BOOKING_ID, 100, GUEST)).rejects.toThrow("Midtrans API error: 403");
  });
});

/* ============================================================
   MidtransAdapter - verifyPayment
   ============================================================ */

describe("MidtransAdapter.verifyPayment()", () => {
  const adapter = new MidtransAdapter("SB-Mid-server-xxx", "SB-Mid-client-xxx", false);

  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  const cases: Array<[string, string | undefined, "pending" | "success" | "failed" | "expired"]> = [
    ["settlement", "accept", "success"],
    ["capture", "accept", "success"],
    ["capture", "challenge", "failed"],   // fraud flagged
    ["settlement", "deny", "failed"],      // fraud deny
    ["deny", undefined, "failed"],
    ["cancel", undefined, "failed"],
    ["failure", undefined, "failed"],
    ["expire", undefined, "expired"],
    ["pending", undefined, "pending"],
  ];

  it.each(cases)(
    "transaction_status='%s' fraud_status='%s' → '%s'",
    async (txStatus, fraudStatus, expected) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          transaction_status: txStatus,
          ...(fraudStatus !== undefined ? { fraud_status: fraudStatus } : {}),
        }),
      }));

      const result = await adapter.verifyPayment("order-123");
      expect(result.status).toBe(expected);
      expect(result.rawStatus).toBe(txStatus);
    }
  );

  it("returns 'failed' when API returns non-ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    const result = await adapter.verifyPayment("order-err");
    expect(result.status).toBe("failed");
    expect(result.rawStatus).toBe("error");
  });
});

/* ============================================================
   MidtransAdapter - refundPayment
   ============================================================ */

describe("MidtransAdapter.refundPayment()", () => {
  const adapter = new MidtransAdapter("SB-Mid-server-xxx", "SB-Mid-client-xxx", false);

  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to the correct refund endpoint", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ refund_key: "REF-order-123-1234567890" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await adapter.refundPayment("order-123", 50_000);

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/order-123/refund");
    expect(result.status).toBe("success");
    expect(result.refundId).toBe("REF-order-123-1234567890");
  });

  it("returns 'failed' when refund API call fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      text: async () => "cannot refund",
    }));

    const result = await adapter.refundPayment("order-err", 10_000);
    expect(result.status).toBe("failed");
    expect(result.refundId).toBe("");
    expect(result.message).toContain("cannot refund");
  });
});

/* ============================================================
   DisabledGatewayAdapter (simulation mode)
   ============================================================ */

describe("DisabledGatewayAdapter", () => {
  const adapter = new DisabledGatewayAdapter();

  it("createPaymentSession returns a simulation token without calling fetch", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await adapter.createPaymentSession("booking-sim", 500_000, GUEST);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.token).toMatch(/^sim-token-/);
    expect(result.referenceId).toMatch(/^PAY-/);
    expect(result.redirectUrl).toContain("/booking/payment-simulation");

    vi.unstubAllGlobals();
  });

  it("verifyPayment always returns success without calling fetch", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await adapter.verifyPayment("PAY-sim-ref");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.status).toBe("success");
    expect(result.rawStatus).toBe("simulated");

    vi.unstubAllGlobals();
  });

  it("refundPayment always returns success without calling fetch", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await adapter.refundPayment("PAY-sim-ref", 100_000);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.status).toBe("success");
    expect(result.refundId).toMatch(/^REF-SIM-/);

    vi.unstubAllGlobals();
  });
});
