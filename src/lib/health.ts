import { db } from "@/db";
import { hotelSettings } from "@/db/schema";
import { sql } from "drizzle-orm";
import { env } from "@/env";
import { logger } from "@/lib/logger";

/* ============================================================
   Types
   ============================================================ */

export type CheckStatus = "healthy" | "unhealthy" | "degraded";

export type HealthCheck = {
  name: string;
  status: CheckStatus;
  latencyMs: number;
  detail?: string;
};

export type HealthReport = {
  status: CheckStatus;
  timestamp: string;
  checks: HealthCheck[];
  totalLatencyMs: number;
};

/* ============================================================
   Individual check runners (exported for unit testing)
   ============================================================ */

export async function checkDatabase(): Promise<HealthCheck> {
  const start = Date.now();
  try {
    await db.select({ count: sql<number>`count(*)` }).from(hotelSettings);
    const latencyMs = Date.now() - start;
    return { name: "database", status: "healthy", latencyMs };
  } catch (err: unknown) {
    const latencyMs = Date.now() - start;
    const detail = err instanceof Error ? err.message : "Unknown database error";
    logger.error({ err }, "Health check: database failure");
    return { name: "database", status: "unhealthy", latencyMs, detail };
  }
}

export async function checkMailer(): Promise<HealthCheck> {
  const start = Date.now();
  const hasKey = !!(env.RESEND_API_KEY?.trim());
  const latencyMs = Date.now() - start;
  return {
    name: "mailer",
    status: hasKey ? "healthy" : "degraded",
    latencyMs,
    detail: hasKey ? undefined : "RESEND_API_KEY is not configured",
  };
}

export async function checkStorage(): Promise<HealthCheck> {
  const start = Date.now();
  const storageUrl = `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/bucket`;
  try {
    const response = await fetch(storageUrl, {
      method: "HEAD",
      headers: {
        Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      },
      signal: AbortSignal.timeout(5000),
    });
    const latencyMs = Date.now() - start;
    // 200–4xx = reachable (4xx can be auth-gated but endpoint exists)
    const reachable = response.status < 500;
    return {
      name: "storage",
      status: reachable ? "healthy" : "unhealthy",
      latencyMs,
      detail: reachable ? undefined : `Storage returned ${response.status}`,
    };
  } catch (err: unknown) {
    const latencyMs = Date.now() - start;
    const detail = err instanceof Error ? err.message : "Storage unreachable";
    logger.error({ err }, "Health check: storage failure");
    return { name: "storage", status: "unhealthy", latencyMs, detail };
  }
}

/* ============================================================
   Aggregate runner
   ============================================================ */

export async function runHealthChecks(): Promise<HealthReport> {
  const start = Date.now();

  const [databaseCheck, mailerCheck, storageCheck] = await Promise.all([
    checkDatabase(),
    checkMailer(),
    checkStorage(),
  ]);

  const checks: HealthCheck[] = [databaseCheck, mailerCheck, storageCheck];
  const hasUnhealthy = checks.some((c) => c.status === "unhealthy");
  const hasDegraded = checks.some((c) => c.status === "degraded");
  const overallStatus: CheckStatus = hasUnhealthy
    ? "unhealthy"
    : hasDegraded
    ? "degraded"
    : "healthy";

  return {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    checks,
    totalLatencyMs: Date.now() - start,
  };
}
