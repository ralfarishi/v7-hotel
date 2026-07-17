import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { resolveResendConfig, EmailService } from "@/services/email.service";

/* ============================================================
   Env mock
   ============================================================ */

vi.mock("@/env", () => ({
  env: {
    RESEND_API_KEY: "re_env_fallback_key",
    RESEND_FROM_EMAIL: "noreply@env-hotel.com",
  },
}));

/* ============================================================
   resolveResendConfig()
   ============================================================ */

describe("resolveResendConfig()", () => {
  it("uses env vars when settings is null", () => {
    const config = resolveResendConfig(null);
    expect(config.apiKey).toBe("re_env_fallback_key");
    expect(config.fromEmail).toBe("noreply@env-hotel.com");
  });

  it("uses env vars when settings override fields are empty strings", () => {
    const config = resolveResendConfig({
      resend_api_key_override: "",
      resend_from_email_override: "",
    });
    expect(config.apiKey).toBe("re_env_fallback_key");
    expect(config.fromEmail).toBe("noreply@env-hotel.com");
  });

  it("uses env vars when override fields contain only whitespace", () => {
    const config = resolveResendConfig({
      resend_api_key_override: "   ",
      resend_from_email_override: "   ",
    });
    expect(config.apiKey).toBe("re_env_fallback_key");
    expect(config.fromEmail).toBe("noreply@env-hotel.com");
  });

  it("uses DB override key when set, falls back env fromEmail", () => {
    const config = resolveResendConfig({
      resend_api_key_override: "re_db_custom_key",
      resend_from_email_override: "",
    });
    expect(config.apiKey).toBe("re_db_custom_key");
    expect(config.fromEmail).toBe("noreply@env-hotel.com");
  });

  it("uses DB override fromEmail when set, falls back env apiKey", () => {
    const config = resolveResendConfig({
      resend_api_key_override: "",
      resend_from_email_override: "bookings@myproperty.com",
    });
    expect(config.apiKey).toBe("re_env_fallback_key");
    expect(config.fromEmail).toBe("bookings@myproperty.com");
  });

  it("uses both DB overrides when both are set", () => {
    const config = resolveResendConfig({
      resend_api_key_override: "re_db_custom_key",
      resend_from_email_override: "bookings@myproperty.com",
    });
    expect(config.apiKey).toBe("re_db_custom_key");
    expect(config.fromEmail).toBe("bookings@myproperty.com");
  });

  it("trims whitespace from DB override values", () => {
    const config = resolveResendConfig({
      resend_api_key_override: "  re_trimmed_key  ",
      resend_from_email_override: "  trimmed@hotel.com  ",
    });
    expect(config.apiKey).toBe("re_trimmed_key");
    expect(config.fromEmail).toBe("trimmed@hotel.com");
  });
});

/* ============================================================
   EmailService.sendEmail() — Resend API integration
   ============================================================ */

describe("EmailService.sendEmail()", () => {
  const BASE_PARAMS = {
    to: "guest@example.com",
    subject: "Test Subject",
    html: "<p>Hello</p>",
    text: "Hello",
  };

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls Resend API with env API key by default", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_123" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail(BASE_PARAMS);

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>)["Authorization"]).toBe("Bearer re_env_fallback_key");
  });

  it("calls Resend API with env fromEmail by default", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_123" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail(BASE_PARAMS);

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as { from: string };
    expect(body.from).toBe("noreply@env-hotel.com");
  });

  it("overrides API key when resendConfig is provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_456" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail(BASE_PARAMS, {
      apiKey: "re_custom_db_key",
      fromEmail: "custom@hotel.com",
    });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Authorization"]).toBe("Bearer re_custom_db_key");
  });

  it("overrides fromEmail when resendConfig is provided", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_456" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail(BASE_PARAMS, {
      apiKey: "re_custom_db_key",
      fromEmail: "custom@hotel.com",
    });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as { from: string };
    expect(body.from).toBe("custom@hotel.com");
  });

  it("normalises 'to' string to array in the request body", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_789" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail({ ...BASE_PARAMS, to: "single@example.com" });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as { to: string[] };
    expect(Array.isArray(body.to)).toBe(true);
    expect(body.to).toEqual(["single@example.com"]);
  });

  it("passes through 'to' array as-is", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_789" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail({ ...BASE_PARAMS, to: ["a@example.com", "b@example.com"] });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as { to: string[] };
    expect(body.to).toEqual(["a@example.com", "b@example.com"]);
  });

  it("maps attachments correctly", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_pdf" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail({
      ...BASE_PARAMS,
      attachments: [{ filename: "invoice.pdf", content: "base64encodedcontent==" }],
    });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as {
      attachments: Array<{ filename: string; content: string }>;
    };
    expect(body.attachments).toHaveLength(1);
    expect(body.attachments[0].filename).toBe("invoice.pdf");
    expect(body.attachments[0].content).toBe("base64encodedcontent==");
  });

  it("returns { success: false, error } when Resend returns non-ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      text: async () => "Invalid email",
    }));

    const result = await EmailService.sendEmail(BASE_PARAMS);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Invalid email");
  });

  it("returns { success: false, error } when fetch throws", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network error")));

    const result = await EmailService.sendEmail(BASE_PARAMS);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Network error");
  });

  it("returns { success: true } on successful send", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_ok" }),
    }));

    const result = await EmailService.sendEmail(BASE_PARAMS);
    expect(result.success).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it("sends correct Content-Type header", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_ct" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail(BASE_PARAMS);

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("sends POST method to Resend API", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_method" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail(BASE_PARAMS);

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
  });
});

/* ============================================================
   EmailService.sendEmail() — no attachments edge case
   ============================================================ */

describe("EmailService.sendEmail() — attachment edge cases", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  it("omits attachments key from body when undefined", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_no_att" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail({
      to: "x@y.com",
      subject: "s",
      html: "<p>h</p>",
      text: "t",
      attachments: undefined,
    });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as { attachments?: unknown };
    // attachments mapped via optional chain — will be undefined → omitted by JSON.stringify
    expect(body.attachments).toBeUndefined();
  });

  it("handles empty attachments array gracefully", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "msg_empty_att" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await EmailService.sendEmail({
      to: "x@y.com",
      subject: "s",
      html: "<p>h</p>",
      text: "t",
      attachments: [],
    });

    const result = await EmailService.sendEmail({
      to: "x@y.com",
      subject: "s",
      html: "<p>h</p>",
      text: "t",
      attachments: [],
    });
    expect(result.success).toBe(true);
  });
});
