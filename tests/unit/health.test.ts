import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

/* ============================================================
   Module-level mocks — must precede imports
   ============================================================ */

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

vi.mock("@/db", () => ({
  db: {
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockResolvedValue([]),
    }),
  },
}));

import {
  checkDatabase,
  checkMailer,
  checkStorage,
  runHealthChecks,
} from "@/lib/health";
import { db } from "@/db";

/* ============================================================
   Helper
   ============================================================ */

function stubFetch(status: number, ok = status < 400): void {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok, status }));
}

function stubFetchThrow(message: string): void {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error(message)));
}

function stubDbOk(): void {
  (db.select as ReturnType<typeof vi.fn>).mockReturnValue({
    from: vi.fn().mockResolvedValue([]),
  });
}

function stubDbFail(message = "Connection refused"): void {
  (db.select as ReturnType<typeof vi.fn>).mockReturnValue({
    from: vi.fn().mockRejectedValue(new Error(message)),
  });
}

/* ============================================================
   checkDatabase()
   ============================================================ */

describe("checkDatabase()", () => {
  afterEach(() => vi.clearAllMocks());

  it("returns 'healthy' when query succeeds", async () => {
    stubDbOk();
    const result = await checkDatabase();
    expect(result.name).toBe("database");
    expect(result.status).toBe("healthy");
    expect(result.detail).toBeUndefined();
  });

  it("returns 'unhealthy' when query throws", async () => {
    stubDbFail("ECONNREFUSED");
    const result = await checkDatabase();
    expect(result.status).toBe("unhealthy");
    expect(result.detail).toContain("ECONNREFUSED");
  });

  it("always includes latencyMs as a number", async () => {
    stubDbOk();
    const result = await checkDatabase();
    expect(typeof result.latencyMs).toBe("number");
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("latencyMs is present even on failure", async () => {
    stubDbFail();
    const result = await checkDatabase();
    expect(typeof result.latencyMs).toBe("number");
  });
});

/* ============================================================
   checkMailer()
   ============================================================ */

describe("checkMailer()", () => {
  it("returns 'healthy' when RESEND_API_KEY is present in env mock", async () => {
    const result = await checkMailer();
    expect(result.name).toBe("mailer");
    expect(result.status).toBe("healthy");
    expect(result.detail).toBeUndefined();
  });

  it("always returns latencyMs as a number", async () => {
    const result = await checkMailer();
    expect(typeof result.latencyMs).toBe("number");
  });
});

/* ============================================================
   checkStorage()
   ============================================================ */

describe("checkStorage()", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns 'healthy' when HEAD returns 200", async () => {
    stubFetch(200);
    const result = await checkStorage();
    expect(result.name).toBe("storage");
    expect(result.status).toBe("healthy");
    expect(result.detail).toBeUndefined();
  });

  it("returns 'healthy' for 401 (auth-gated but reachable)", async () => {
    stubFetch(401, false);
    const result = await checkStorage();
    expect(result.status).toBe("healthy");
  });

  it("returns 'healthy' for 403 (reachable, forbidden)", async () => {
    stubFetch(403, false);
    const result = await checkStorage();
    expect(result.status).toBe("healthy");
  });

  it("returns 'unhealthy' when HEAD returns 500", async () => {
    stubFetch(500, false);
    const result = await checkStorage();
    expect(result.status).toBe("unhealthy");
    expect(result.detail).toContain("500");
  });

  it("returns 'unhealthy' when HEAD returns 503", async () => {
    stubFetch(503, false);
    const result = await checkStorage();
    expect(result.status).toBe("unhealthy");
    expect(result.detail).toContain("503");
  });

  it("returns 'unhealthy' when fetch throws a network error", async () => {
    stubFetchThrow("ENOTFOUND storage.supabase.co");
    const result = await checkStorage();
    expect(result.status).toBe("unhealthy");
    expect(result.detail).toContain("ENOTFOUND");
  });

  it("includes latencyMs as a number", async () => {
    stubFetch(200);
    const result = await checkStorage();
    expect(typeof result.latencyMs).toBe("number");
  });

  it("sends HEAD request to the correct storage URL", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", mockFetch);
    await checkStorage();
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("https://test.supabase.co/storage/v1/bucket");
    expect((init as { method: string }).method).toBe("HEAD");
  });
});

/* ============================================================
   runHealthChecks() — aggregate
   ============================================================ */

describe("runHealthChecks()", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("returns 'healthy' when all checks pass", async () => {
    stubFetch(200);
    stubDbOk();
    const report = await runHealthChecks();
    expect(report.status).toBe("healthy");
  });

  it("returns 'unhealthy' when database is down", async () => {
    stubFetch(200);
    stubDbFail("DB down");
    const report = await runHealthChecks();
    expect(report.status).toBe("unhealthy");
  });

  it("returns 'unhealthy' when storage is down", async () => {
    stubFetch(500, false);
    stubDbOk();
    const report = await runHealthChecks();
    expect(report.status).toBe("unhealthy");
  });

  it("returns 'unhealthy' (not degraded) when DB fails even if others pass", async () => {
    stubFetch(200);
    stubDbFail();
    const report = await runHealthChecks();
    expect(report.status).toBe("unhealthy");
  });

  it("contains exactly 3 checks", async () => {
    stubFetch(200);
    stubDbOk();
    const report = await runHealthChecks();
    expect(report.checks).toHaveLength(3);
  });

  it("checks contain 'database', 'mailer', 'storage'", async () => {
    stubFetch(200);
    stubDbOk();
    const report = await runHealthChecks();
    const names = report.checks.map((c) => c.name);
    expect(names).toContain("database");
    expect(names).toContain("mailer");
    expect(names).toContain("storage");
  });

  it("timestamp is a valid ISO string", async () => {
    stubFetch(200);
    stubDbOk();
    const report = await runHealthChecks();
    expect(new Date(report.timestamp).toISOString()).toBe(report.timestamp);
  });

  it("totalLatencyMs is a non-negative number", async () => {
    stubFetch(200);
    stubDbOk();
    const report = await runHealthChecks();
    expect(typeof report.totalLatencyMs).toBe("number");
    expect(report.totalLatencyMs).toBeGreaterThanOrEqual(0);
  });
});
