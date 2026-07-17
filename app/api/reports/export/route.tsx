import { NextResponse } from "next/server";
import { and, eq, gte, lte, ne } from "drizzle-orm";
// pdf is imported dynamically when needed
import ExcelJS from "exceljs";

import { db } from "@/db";
import { bookings, paymentRecords, extraCharges, profiles, rooms } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/settings";
import { ReportBriefDocument } from "@/components/dashboard/analytics/ReportBriefDocument";

// Force dynamic execution
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "7d";
    const customStart = searchParams.get("startDate");
    const customEnd = searchParams.get("endDate");
    const format = searchParams.get("format") || "excel";

    // 1. Authenticate user server-side and verify Staff permissions (admin or receptionist)
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const profile = await db.query.profiles.findFirst({
      where: eq(profiles.id, user.id),
    });

    if (!profile || (profile.role !== "admin" && profile.role !== "receptionist")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    // 2. Resolve Date Range boundaries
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
    const settingsPromise = getSettings();
    const [settings, roomsCount, activeGuestsCount, periodBookings, periodPayments, periodCharges] = await Promise.all([
      settingsPromise,
      db.select().from(rooms).execute().then((r) => r.length || 1),
      db.select().from(bookings).where(eq(bookings.status, "checked_in")).execute().then((r) => r.length),
      db.select().from(bookings).where(
        and(
          ne(bookings.status, "cancelled"),
          lte(bookings.checkInDate, today),
          gte(bookings.checkOutDate, startDate)
        )
      ),
      db.select().from(paymentRecords).where(
        and(
          gte(paymentRecords.createdAt, startDate),
          lte(paymentRecords.createdAt, today)
        )
      ),
      db.select().from(extraCharges).where(
        and(
          gte(extraCharges.createdAt, startDate),
          lte(extraCharges.createdAt, today)
        )
      ),
    ]);

    // 4. Compute KPI summaries and trends matching Analytics Page exactly
    const totalRevenue = periodPayments.reduce((sum, p) => {
      const amt = parseFloat(p.amount);
      return p.paymentType === "refund" ? sum - amt : sum + amt;
    }, 0);

    const datesList: Date[] = [];
    const curr = new Date(startDate);
    while (curr <= today) {
      datesList.push(new Date(curr));
      if (range === "12m") {
        curr.setMonth(curr.getMonth() + 1);
      } else {
        curr.setDate(curr.getDate() + 1);
      }
    }

    // Occupancy trend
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

      const uniqueRooms = new Set(activeOnDay.map((b) => b.roomId)).size;
      const rate = Math.min(100, (uniqueRooms / roomsCount) * 100);
      const label = range === "12m" 
        ? d.toLocaleDateString(settings.currency_locale, { month: "short", year: "2-digit" })
        : d.toLocaleDateString(settings.currency_locale, { month: "short", day: "numeric" });

      return { date: label, occupancyRate: rate };
    });

    const avgOccupancy = occupancyTrend.reduce((sum, item) => sum + item.occupancyRate, 0) / (occupancyTrend.length || 1);

    // Revenue trend
    const revenueTrend = datesList.map((d) => {
      const groupStart = new Date(d);
      groupStart.setHours(0, 0, 0, 0);
      const groupEnd = new Date(d);
      groupEnd.setHours(23, 59, 59, 999);

      if (range === "12m") {
        groupEnd.setMonth(groupStart.getMonth() + 1);
        groupEnd.setDate(0);
      }

      const slotPayments = periodPayments.filter((p) => {
        const pDate = new Date(p.createdAt);
        return pDate >= groupStart && pDate <= groupEnd;
      });

      const roomRevenue = slotPayments
        .filter((p) => p.paymentType !== "refund" && (p.paymentType === "final_payment" || p.paymentType === "deposit"))
        .reduce((sum, p) => sum + parseFloat(p.amount), 0);

      const slotCharges = periodCharges.filter((c) => {
        const cDate = new Date(c.createdAt);
        return cDate >= groupStart && cDate <= groupEnd;
      });

      const incidentalRevenue = slotCharges.reduce((sum, c) => sum + parseFloat(c.amount), 0);
      const label = range === "12m" 
        ? d.toLocaleDateString(settings.currency_locale, { month: "short", year: "2-digit" })
        : d.toLocaleDateString(settings.currency_locale, { month: "short", day: "numeric" });

      return { date: label, roomRevenue, incidentalRevenue };
    });

    // 5. Build output depending on requested Format (Excel vs PDF)
    if (format === "pdf") {
      const printedAt = new Date().toLocaleDateString(settings.currency_locale);
      const doc = (
        <ReportBriefDocument
          kpis={{
            totalRevenue,
            occupancyRate: avgOccupancy,
            totalBookings: periodBookings.length,
            activeGuests: activeGuestsCount,
          }}
          revenueTrend={revenueTrend}
          occupancyTrend={occupancyTrend}
          range={range}
          hotelName={settings.hotel_name}
          printedAt={printedAt}
        />
      );

      const { pdf } = await import("@react-pdf/renderer");
      const pdfBlob = await pdf(doc).toBlob();

      return new NextResponse(pdfBlob, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `inline; filename="analytics-report-${range}.pdf"`,
        },
      });
    }

    // Default to Excel generation using exceljs
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Revenue Summary");

    // Configure Columns
    sheet.columns = [
      { header: "Period / Date", key: "date", width: 18 },
      { header: `Room Bookings Revenue (${settings.currency})`, key: "roomRevenue", width: 28 },
      { header: `Incidentals Revenue (${settings.currency})`, key: "incidentalRevenue", width: 28 },
      { header: `Total Period Revenue (${settings.currency})`, key: "totalRevenue", width: 28 },
    ];

    // Style Header Row
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF6B3F26" }, // Espresso primary color
    };

    // Add rows data
    revenueTrend.forEach((row) => {
      const total = row.roomRevenue + row.incidentalRevenue;
      sheet.addRow({
        date: row.date,
        roomRevenue: row.roomRevenue,
        incidentalRevenue: row.incidentalRevenue,
        totalRevenue: total,
      });
    });

    // Format Number Columns
    const excelCurrencyFmt = `"${settings.currency_symbol} "#,##0`;
    sheet.getColumn("roomRevenue").numFmt = excelCurrencyFmt;
    sheet.getColumn("incidentalRevenue").numFmt = excelCurrencyFmt;
    sheet.getColumn("totalRevenue").numFmt = excelCurrencyFmt;

    // Add totals row at bottom
    const totalRowIndex = revenueTrend.length + 2;
    sheet.addRow({
      date: "GRAND TOTALS",
      roomRevenue: { formula: `SUM(B2:B${totalRowIndex - 1})` },
      incidentalRevenue: { formula: `SUM(C2:C${totalRowIndex - 1})` },
      totalRevenue: { formula: `SUM(D2:D${totalRowIndex - 1})` },
    });

    const totalRow = sheet.getRow(totalRowIndex);
    totalRow.font = { bold: true };
    totalRow.border = {
      top: { style: "thin" },
      bottom: { style: "double" },
    };

    // Add Worksheet 2: Occupancy Summary
    const sheet2 = workbook.addWorksheet("Occupancy Trend");
    sheet2.columns = [
      { header: "Period / Date", key: "date", width: 18 },
      { header: "Occupancy Rate (%)", key: "occupancyRate", width: 28 },
    ];

    const headerRow2 = sheet2.getRow(1);
    headerRow2.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow2.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF6B3F26" },
    };

    occupancyTrend.forEach((row) => {
      sheet2.addRow({
        date: row.date,
        occupancyRate: row.occupancyRate / 100, // represent as fraction for percentage formatting
      });
    });

    sheet2.getColumn("occupancyRate").numFmt = "0.0%";

    // Write file to buffer
    const excelBuffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(excelBuffer as ArrayBuffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="analytics-report-${range}-${new Date().toISOString().slice(0,10)}.xlsx"`,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return new NextResponse(message, { status: 500 });
  }
}
