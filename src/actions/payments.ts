"use server";

import { db } from "@/db";
import { paymentRecords, bookings, profiles, activityLogs, extraCharges } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { getSettings } from "@/lib/settings";

const recordPaymentSchema = z.object({
  bookingId: z.uuid(),
  paymentType: z.enum(["deposit", "final_payment", "refund"]),
  amount: z.number().positive("Amount must be a positive number"),
  referenceId: z.string().optional(),
});

/**
 * Server Action to record a payment ledger update.
 * Authenticates staff, inserts a payment record, and automatically
 * computes and updates the booking payment status.
 */
export async function recordPayment(input: z.infer<typeof recordPaymentSchema>) {
  try {
    const parseResult = recordPaymentSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const { bookingId, paymentType, amount, referenceId } = parseResult.data;

    // Authenticate user
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    // Verify staff permissions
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

    const booking = bookingRows[0];
    if (booking.status === "cancelled") {
      return {
        error: {
          code: "BAD_REQUEST",
          message: "Cannot record payments for cancelled bookings",
        },
      };
    }

    // Perform inside transaction to guarantee state consistency
    const result = await db.transaction(async (tx) => {
      const [newRecord] = await tx
        .insert(paymentRecords)
        .values({
          bookingId,
          paymentType,
          amount: amount.toString(),
          referenceId: referenceId || null,
          recordedBy: user.id,
          createdAt: new Date(),
        })
        .returning();

      // Fetch payment records, extra charges, and settings in parallel — independent reads
      // react-doctor-disable-next-line react-doctor/server-sequential-independent-await
      const [allPayments, allExtraCharges, settings] = await Promise.all([
        tx.select().from(paymentRecords).where(eq(paymentRecords.bookingId, bookingId)),
        tx.select().from(extraCharges).where(eq(extraCharges.bookingId, bookingId)),
        getSettings(),
      ]);

      const totalPaid = allPayments.reduce(
        (sum, p) => (p.paymentType === "refund" ? sum - parseFloat(p.amount) : sum + parseFloat(p.amount)),
        0
      );
      const totalIncidentals = allExtraCharges.reduce((sum, c) => sum + parseFloat(c.amount), 0);
      const roomPrice = parseFloat(booking.totalPrice || "0");

      // Read tax rate from hotel_settings (cached — no extra round-trip in practice).
      const taxRate = settings.tax_rate / 100;
      const grandTotal = (roomPrice + totalIncidentals) * (1 + taxRate);

      let nextPaymentStatus: "unpaid" | "deposit_paid" | "fully_paid" | "refunded" = "unpaid";
      if (totalPaid <= 0) {
        nextPaymentStatus = "unpaid";
      } else if (totalPaid >= grandTotal - 0.01) {
        nextPaymentStatus = "fully_paid";
      } else {
        nextPaymentStatus = "deposit_paid";
      }

      // Update payment status on the booking
      await tx
        .update(bookings)
        .set({
          paymentStatus: nextPaymentStatus,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingId));

      // Log this payment to activity log
      await tx.insert(activityLogs).values({
        profileId: user.id,
        role: role,
        actionType: "charge_added", // mapped to closest actionTypeEnum
        entityType: "bookings",
        entityId: bookingId,
        actionDetails: {
          payment_id: newRecord.id,
          payment_type: paymentType,
          amount,
          reference_id: referenceId,
          new_payment_status: nextPaymentStatus,
        },
        createdAt: new Date(),
      });

      return { record: newRecord, nextPaymentStatus };
    });

    logger.info(
      { bookingId, paymentId: result.record.id, amount, paymentStatus: result.nextPaymentStatus },
      "Payment recorded and booking payment status updated successfully"
    );

    return { data: result.record };
  } catch (err) {
    logger.error(err, "Failed to record payment");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}
