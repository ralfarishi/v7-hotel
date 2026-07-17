"use server";

import { db } from "@/db";
import { invoices, bookings, profiles, activityLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { generateFormattedReference } from "@/lib/reference-generator";

const generateInvoiceSchema = z.object({
  bookingId: z.uuid(),
});

export async function generateInvoiceNumber(): Promise<string> {
  const supabase = await createClient();
  await supabase.auth.getUser();
  return generateFormattedReference("invoice", db);
}

/**
 * Generates a guest invoice record for a check-out booking.
 * Returns the created database record. PDF stream will be served via api route.
 */
export async function generateInvoice(input: { bookingId: string }) {
  try {
    const parseResult = generateInvoiceSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const { bookingId } = parseResult.data;

    // Authenticate user
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    // Verify staff role
    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    if (profileRows.length === 0) {
      return { error: { code: "FORBIDDEN", message: "Profile not found" } };
    }

    const { role } = profileRows[0];
    if (role !== "admin" && role !== "receptionist") {
      return { error: { code: "FORBIDDEN", message: "Staff permissions required" } };
    }

    // Verify booking
    const bookingRows = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (bookingRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Booking not found" } };
    }

    // Check if invoice already exists
    const existingInvoiceRows = await db
      .select()
      .from(invoices)
      .where(eq(invoices.bookingId, bookingId))
      .limit(1);

    if (existingInvoiceRows.length > 0) {
      return { data: existingInvoiceRows[0] };
    }

    const invoiceNumber = await generateInvoiceNumber();

    // Create invoice record
    const [newInvoice] = await db
      .insert(invoices)
      .values({
        bookingId,
        invoiceNumber,
        generatedBy: user.id,
        generatedAt: new Date(),
      })
      .returning();

    // Log action in activity_logs
    await db.insert(activityLogs).values({
      profileId: user.id,
      role: role,
      actionType: "invoice_generated",
      entityType: "invoices",
      entityId: newInvoice.id,
      actionDetails: {
        booking_id: bookingId,
        invoice_number: invoiceNumber,
      },
      createdAt: new Date(),
    });

    logger.info(
      { bookingId, invoiceId: newInvoice.id, invoiceNumber, staffId: user.id },
      "Invoice generated successfully"
    );

    return { data: newInvoice };
  } catch (err) {
    logger.error(err, "Failed to generate invoice");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Fetches all invoices with booking and guest details.
 */
export async function getInvoices() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const data = await db.query.invoices.findMany({
      orderBy: (invoices, { desc }) => [desc(invoices.generatedAt)],
      with: {
        booking: {
          with: {
            guest: true,
            room: true,
          }
        },
        generatedByProfile: true,
      }
    });

    const serializedData = data.map(inv => ({
      ...inv,
      generatedAt: inv.generatedAt.toISOString(),
      booking: inv.booking ? {
        ...inv.booking,
        checkInDate: inv.booking.checkInDate.toISOString(),
        checkOutDate: inv.booking.checkOutDate.toISOString(),
        actualCheckIn: inv.booking.actualCheckIn ? inv.booking.actualCheckIn.toISOString() : null,
        actualCheckOut: inv.booking.actualCheckOut ? inv.booking.actualCheckOut.toISOString() : null,
        createdAt: inv.booking.createdAt.toISOString(),
        updatedAt: inv.booking.updatedAt.toISOString(),
        guest: inv.booking.guest ? {
          ...inv.booking.guest,
          createdAt: inv.booking.guest.createdAt.toISOString(),
        } : null,
        room: inv.booking.room ? {
          ...inv.booking.room,
          createdAt: inv.booking.room.createdAt.toISOString(),
          updatedAt: inv.booking.room.updatedAt.toISOString(),
        } : null,
      } : null,
      generatedByProfile: inv.generatedByProfile ? {
        ...inv.generatedByProfile,
        createdAt: inv.generatedByProfile.createdAt.toISOString(),
      } : null,
    }));

    return { data: serializedData };
  } catch (err) {
    logger.error(err, "Failed to get invoices");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

