import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import fs from "fs";
import path from "path";

import { db } from "@/db";
import { bookings, guests, paymentRecords, profiles } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import {
  exportBookingsCsv,
  exportGuestsCsv,
  exportPaymentRecordsCsv,
} from "@/lib/backup";
import { getSettings } from "@/lib/settings";

export const revalidate = 0;

let cachedSchemaSql: string | null = null;
async function getSchemaSql(hotelName: string) {
  if (cachedSchemaSql) return cachedSchemaSql;
  const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
  if (!fs.existsSync(migrationsDir)) return null;
  
  const files = await fs.promises.readdir(migrationsDir);
  const sqlFiles = files
    .filter((f) => f.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

  let schemaSql = `-- ${hotelName} Database Schema Backup\n`;
  schemaSql += `-- Generated on ${new Date().toISOString()}\n\n`;

  const fileContents = await Promise.all(
    sqlFiles.map((file) => fs.promises.readFile(path.join(migrationsDir, file), "utf-8"))
  );

  for (let i = 0; i < sqlFiles.length; i++) {
    schemaSql += `-- ==========================================\n`;
    schemaSql += `-- MIGRATION: ${sqlFiles[i]}\n`;
    schemaSql += `-- ==========================================\n`;
    schemaSql += fileContents[i];
    schemaSql += "\n\n";
  }
  
  cachedSchemaSql = schemaSql;
  return schemaSql;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    if (!type || !["bookings", "guests", "payments", "schema"].includes(type)) {
      return new NextResponse(
        JSON.stringify({
          error: { code: "BAD_REQUEST", message: "Invalid or missing backup type parameter." },
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // 1. Authenticate user
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // 2. Authorize user (admin only)
    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    if (profileRows.length === 0 || profileRows[0].role !== "admin") {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const settings = await getSettings();
    const hotelPrefix = settings.hotel_name.toLowerCase().replace(/[^a-z0-9]+/g, "_");

    // 3. Handle backup downloads
    if (type === "bookings") {
      const allBookings = await db.select().from(bookings);
      const csvContent = exportBookingsCsv(allBookings);
      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="${hotelPrefix}_bookings_backup_${todayStr}.csv"`,
        },
      });
    }

    if (type === "guests") {
      const allGuests = await db.select().from(guests);
      const csvContent = exportGuestsCsv(allGuests);
      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="${hotelPrefix}_guests_backup_${todayStr}.csv"`,
        },
      });
    }

    if (type === "payments") {
      const allPayments = await db.select().from(paymentRecords);
      const csvContent = exportPaymentRecordsCsv(allPayments);
      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="${hotelPrefix}_payments_backup_${todayStr}.csv"`,
        },
      });
    }

    if (type === "schema") {
      const schemaSql = await getSchemaSql(settings.hotel_name);
      if (!schemaSql) {
        return new NextResponse(
          JSON.stringify({
            error: { code: "NOT_FOUND", message: "Database migrations directory not found." },
          }),
          { status: 404, headers: { "Content-Type": "application/json" } }
        );
      }

      return new NextResponse(schemaSql, {
        headers: {
          "Content-Type": "application/sql",
          "Content-Disposition": `attachment; filename="${hotelPrefix}_database_schema_${todayStr}.sql"`,
        },
      });
    }

    return new NextResponse("Internal Server Error", { status: 500 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unexpected backup error";
    return new NextResponse(
      JSON.stringify({
        error: { code: "INTERNAL_ERROR", message: msg },
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
