import { NextResponse } from "next/server";
import { runHealthChecks, type HealthReport } from "@/lib/health";

/**
 * GET /api/health
 * Returns a structured health report for the application.
 * HTTP 503 when any check is unhealthy, 200 otherwise.
 */
export async function GET(): Promise<NextResponse<HealthReport>> {
  const report = await runHealthChecks();
  const httpStatus = report.status === "unhealthy" ? 503 : 200;
  return NextResponse.json(report, { status: httpStatus });
}
