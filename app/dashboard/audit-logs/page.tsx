import { redirect } from "next/navigation";
import { and, eq, gte, lte, desc } from "drizzle-orm";
import { InfoCircle, Search, RefreshDouble } from "iconoir-react";
import Link from "next/link";

import { db } from "@/db";
import { activityLogs, profiles } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { AuditLogsTable } from "@/components/dashboard/audit-logs/AuditLogsTable";

// Force dynamic execution


export const revalidate = 0;

/** Static lookup for all supported action type filter values — hoisted to module scope. */
const ACTION_TYPES = [
  "booking_created",
  "booking_confirmed",
  "booking_rejected",
  "booking_cancelled",
  "check_in",
  "check_out",
  "room_status_updated",
  "charge_added",
  "invoice_generated",
  "pii_accessed",
  "pricing_rule_changed",
  "report_exported",
] as const;

export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{
    actionType?: string;
    startDate?: string;
    endDate?: string;
  }>;
}) {
  const resolvedSearchParams = await searchParams;
  const actionType = resolvedSearchParams.actionType || "all";
  const startDateStr = resolvedSearchParams.startDate || "";
  const endDateStr = resolvedSearchParams.endDate || "";

  // 1. Authenticate user and verify Admin role
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profileRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (profileRows.length === 0) {
    redirect("/login");
  }

  const profile = profileRows[0];

  // Admin gate
  if (profile.role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-foreground border border-danger/20 rounded-card text-center gap-4 w-full">
        <InfoCircle className="size-10 text-danger" />
        <h3 className="font-display text-h3 text-secondary font-bold">Access Forbidden</h3>
        <p className="text-xs text-muted max-w-sm">
          You do not have administrative privileges to access the immutable audit logs. Please contact the administrator.
        </p>
      </div>
    );
  }

  // 2. Build Query Filters
  const conditions = [];

  if (actionType !== "all") {
    conditions.push(eq(activityLogs.actionType, actionType as typeof activityLogs.$inferSelect.actionType));
  }

  if (startDateStr) {
    const start = new Date(startDateStr);
    start.setHours(0, 0, 0, 0);
    conditions.push(gte(activityLogs.createdAt, start));
  }

  if (endDateStr) {
    const end = new Date(endDateStr);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(activityLogs.createdAt, end));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // 3. Query immutable logs
  const logs = await db
    .select({
      id: activityLogs.id,
      actionType: activityLogs.actionType,
      actionDetails: activityLogs.actionDetails,
      entityType: activityLogs.entityType,
      entityId: activityLogs.entityId,
      createdAt: activityLogs.createdAt,
      ipAddress: activityLogs.ipAddress,
      role: activityLogs.role,
      fullName: profiles.fullName,
    })
    .from(activityLogs)
    .leftJoin(profiles, eq(activityLogs.profileId, profiles.id))
    .where(whereClause)
    .orderBy(desc(activityLogs.createdAt))
    .limit(100);

  const actionTypes = ACTION_TYPES;
  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/20 pb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 border border-border/50 rounded-full text-secondary">
            <InfoCircle className="size-5 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-widest text-muted font-bold">Security & Audit</span>
            <h1 className="font-display text-h1 text-secondary font-semibold">
              Immutable Activity Logs
            </h1>
          </div>
        </div>
        <Link
          href="/dashboard/audit-logs"
          className="h-9 px-4 border border-border/70 hover:border-primary hover:text-primary rounded-input flex items-center gap-1.5 bg-background text-secondary transition-all text-xs font-semibold self-stretch sm:self-auto justify-center"
          title="Reset Filters"
        >
          <RefreshDouble className="size-4" /> Reset Filters
        </Link>
      </div>

      {/* Filter Toolbar (RSC Page State Reload via form submit) */}
      <form method="GET" className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-foreground border border-border/60 p-4 rounded-card shadow-card">
        {/* Action Type */}
        <div className="flex flex-col gap-1">
          <label htmlFor="field-b95537" className="text-[10px] uppercase font-bold text-muted tracking-wider">Action Type</label>
          <select id="field-b95537"
            name="actionType"
            defaultValue={actionType}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          >
            <option value="all">All Actions</option>
            {actionTypes.map((type) => (
              <option key={type} value={type}>
                {type.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>

        {/* Start Date */}
        <div className="flex flex-col gap-1">
          <label htmlFor="field-db3794" className="text-[10px] uppercase font-bold text-muted tracking-wider">Start Date</label>
          <input id="field-db3794"
            type="date"
            name="startDate"
            defaultValue={startDateStr}
            className="bg-background border border-border/70 rounded-input px-3 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>

        {/* End Date */}
        <div className="flex flex-col gap-1">
          <label htmlFor="field-3c1429" className="text-[10px] uppercase font-bold text-muted tracking-wider">End Date</label>
          <input id="field-3c1429"
            type="date"
            name="endDate"
            defaultValue={endDateStr}
            className="bg-background border border-border/70 rounded-input px-3 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>

        {/* Search Submit */}
        <div className="flex items-end">
          <Button type="submit" variant="default" size="sm" className="h-9 w-full flex items-center justify-center gap-1.5">
            <Search className="size-4" /> Filter Logs
          </Button>
        </div>
      </form>

      {/* Logs Table */}
      {logs.length === 0 ? (
        <div className="text-center p-16 bg-foreground border border-border/40 rounded-card text-muted text-sm font-medium">
          No audit log entries match the selected filters.
        </div>
      ) : (
        <AuditLogsTable logs={logs} />
      )}
    </div>
  );
}
