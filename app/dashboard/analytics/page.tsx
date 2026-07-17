import { Suspense } from "react";
import { redirect } from "next/navigation";
import { and, eq, gte, lte, ne, sql } from "drizzle-orm";

import { db } from "@/db";
import { bookings, paymentRecords, extraCharges, profiles, rooms } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/settings";
import { AnalyticsClient } from "@/components/dashboard/analytics/AnalyticsClient";

// Enable dynamic execution
export const revalidate = 0;

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{
    range?: string;
    startDate?: string;
    endDate?: string;
  }>;
}) {
  const resolvedSearchParams = await searchParams;
  const range = resolvedSearchParams.range || "7d";
  const customStart = resolvedSearchParams.startDate;
  const customEnd = resolvedSearchParams.endDate;

  // 1. Authenticate user server-side and verify Admin role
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

  // Admin gate — redirect non-admins back to the dashboard root
  if (profile.role !== "admin") {
    redirect("/dashboard");
  }

  // 2. Resolve Date Ranges
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  
  let startDate = new Date();
  startDate.setHours(0, 0, 0, 0);

  if (range === "30d") {
    startDate.setDate(today.getDate() - 30);
  } else if (range === "12m") {
    startDate.setMonth(today.getMonth() - 12);
  } else if (range === "custom" && customStart && customEnd) {
    startDate = new Date(customStart);
    startDate.setHours(0, 0, 0, 0);
    today.setTime(new Date(customEnd).getTime());
    today.setHours(23, 59, 59, 999);
  } else {
    // Default 7 days
    startDate.setDate(today.getDate() - 7);
  }

  // 3. Fetch data from DB in parallel
  const [roomsCountRes, activeGuestsCountRes, periodBookings, revenueStats, chargesStats] = await Promise.all([
    // Total rooms count
    db.select({ count: sql<number>`count(*)` }).from(rooms).execute(),
    // Active checked_in guests (in-house bookings)
    db.select({ count: sql<number>`count(*)` }).from(bookings).where(eq(bookings.status, "checked_in")).execute(),
    // Bookings overlapping the selected range (only fetch necessary fields)
    db.select({
      id: bookings.id,
      roomId: bookings.roomId,
      checkInDate: bookings.checkInDate,
      checkOutDate: bookings.checkOutDate,
      source: bookings.source,
    }).from(bookings).where(
      and(
        ne(bookings.status, "cancelled"),
        lte(bookings.checkInDate, today),
        gte(bookings.checkOutDate, startDate)
      )
    ),
    // Payments aggregated by date
    db.select({
      groupDate: range === "12m" ? sql<string>`DATE_TRUNC('month', created_at)` : sql<string>`DATE_TRUNC('day', created_at)`,
      revenue: sql<number>`SUM(CASE WHEN payment_type = 'refund' THEN -amount ELSE amount END)`,
    }).from(paymentRecords).where(
      and(
        gte(paymentRecords.createdAt, startDate),
        lte(paymentRecords.createdAt, today)
      )
    ).groupBy(range === "12m" ? sql`DATE_TRUNC('month', created_at)` : sql`DATE_TRUNC('day', created_at)`),
    // Incidentals aggregated by date
    db.select({
      groupDate: range === "12m" ? sql<string>`DATE_TRUNC('month', created_at)` : sql<string>`DATE_TRUNC('day', created_at)`,
      revenue: sql<number>`SUM(amount)`,
    }).from(extraCharges).where(
      and(
        gte(extraCharges.createdAt, startDate),
        lte(extraCharges.createdAt, today)
      )
    ).groupBy(range === "12m" ? sql`DATE_TRUNC('month', created_at)` : sql`DATE_TRUNC('day', created_at)`),
  ]);

  const roomsCount = roomsCountRes[0]?.count || 1;
  const activeGuestsCount = activeGuestsCountRes[0]?.count || 0;

  // 4. Compute KPIs
  const settings = await getSettings();
  const totalRevenue = revenueStats.reduce((sum, stat) => sum + Number(stat.revenue), 0);
  const totalBookings = periodBookings.length;

  // Generate date list for Trends mapping
  const datesList: Date[] = [];
  const curr = new Date(startDate);
  while (curr <= today) {
    datesList.push(new Date(curr));
    // Step depending on grouping mode
    if (range === "12m") {
      curr.setMonth(curr.getMonth() + 1);
    } else {
      curr.setDate(curr.getDate() + 1);
    }
  }

  // 5. Compute Occupancy Trend Day-by-Day (or Month-by-Month)
  const occupancyTrend = datesList.map((d) => {
    const dayStart = new Date(d);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(d);
    dayEnd.setHours(23, 59, 59, 999);

    const activeOnDay = periodBookings.filter((b) => {
      const bIn = new Date(b.checkInDate);
      const bOut = new Date(b.checkOutDate);
      return bIn <= dayEnd && bOut >= dayStart;
    });

    // Count unique rooms booked
    const uniqueRooms = new Set(activeOnDay.map((b) => b.roomId)).size;
    const rate = Math.min(100, (uniqueRooms / roomsCount) * 100);

    const label = range === "12m" 
      ? d.toLocaleDateString(settings.currency_locale, { month: "short", year: "2-digit" })
      : d.toLocaleDateString(settings.currency_locale, { month: "short", day: "numeric" });

    return {
      date: label,
      occupancyRate: rate,
    };
  });

  // Average occupancy over the period
  const avgOccupancy = occupancyTrend.reduce((sum, item) => sum + item.occupancyRate, 0) / (occupancyTrend.length || 1);

  // 6. Compute Revenue Trend
  const revenueTrend = datesList.map((d) => {
    const isoDateStr = d.getFullYear() + "-" + 
      String(d.getMonth() + 1).padStart(2, "0") + "-" + 
      (range === "12m" ? "01" : String(d.getDate()).padStart(2, "0"));

    const revMatch = revenueStats.find(r => r.groupDate && r.groupDate.startsWith(isoDateStr));
    const chargesMatch = chargesStats.find(c => c.groupDate && c.groupDate.startsWith(isoDateStr));

    const roomRevenue = revMatch ? Number(revMatch.revenue) : 0;
    const incidentalRevenue = chargesMatch ? Number(chargesMatch.revenue) : 0;

    const label = range === "12m" 
      ? d.toLocaleDateString(settings.currency_locale, { month: "short", year: "2-digit" })
      : d.toLocaleDateString(settings.currency_locale, { month: "short", day: "numeric" });

    return {
      date: label,
      roomRevenue,
      incidentalRevenue,
    };
  });

  const onlineCount = periodBookings.filter((b) => b.source === "online").length;
  const walkInCount = periodBookings.filter((b) => b.source === "walk_in").length;

  return (
    <Suspense fallback={<div className="p-8 text-center text-muted">Loading analytics dashboard...</div>}>
      <AnalyticsClient
        kpis={{
          totalRevenue,
          occupancyRate: avgOccupancy,
          totalBookings,
          activeGuests: activeGuestsCount,
        }}
        occupancyTrend={occupancyTrend}
        revenueTrend={revenueTrend}
        bookingSources={[
          { name: "Online", value: onlineCount },
          { name: "Walk-In", value: walkInCount },
        ]}
      />
    </Suspense>
  );
}
