import { NextResponse } from "next/server";
import { and, eq, lt, inArray, isNull } from "drizzle-orm";
import { subHours } from "date-fns";

import { db } from "@/db";
import { bookings } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { EmailService } from "@/services/email.service";
import { logger } from "@/lib/logger";
import { env } from "@/env";

export const revalidate = 0;

/**
 * Hourly cron route to perform automated booking cancellations and apply late checkout fees.
 * Secured using Authorization Bearer token (comparing with SUPABASE_SERVICE_ROLE_KEY).
 */
export async function GET(request: Request) {
  try {
    // 1. Authenticate request using service role key
    const authHeader = request.headers.get("Authorization");
    const { searchParams } = new URL(request.url);
    const isDevBypass = env.NODE_ENV === "development" && searchParams.get("bypass") === "true";

    if (authHeader !== `Bearer ${env.SUPABASE_SERVICE_KEY}` && !isDevBypass) {
      logger.warn("Unauthorized access attempt to bookings cron endpoint");
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const settings = await getSettings(true); // Bypass cache to get fresh configurations
    const now = new Date();

    logger.info("Executing hourly bookings cron job...");

    /* ============================================================
       Task A: Auto-cancel expired pending bookings
       ============================================================ */
    const expiryHours = settings.booking_expiry_hours || 24;
    const cutoffDate = subHours(now, expiryHours);

    // Find pending bookings that have exceeded the expiry timeframe
    const expiredBookings = await db.query.bookings.findMany({
      where: and(
        eq(bookings.status, "pending"),
        lt(bookings.createdAt, cutoffDate)
      ),
      with: {
        guest: true,
      },
    });

    if (expiredBookings.length > 0) {
      const expiredIds = expiredBookings.map((b) => b.id);
      
      // Update booking status to cancelled
      await db
        .update(bookings)
        .set({
          status: "cancelled",
          rejectionReason: "Auto-cancelled due to payment/confirmation timeout",
          updatedAt: now,
        })
        .where(inArray(bookings.id, expiredIds));

      logger.info({ count: expiredBookings.length }, "Auto-cancelled expired pending bookings");

      // Dispatch auto-cancellation emails asynchronously
      for (const booking of expiredBookings) {
        if (booking.guest?.email) {
          EmailService.sendBookingAutoCancelled({
            to: booking.guest.email,
            guestName: `${booking.guest.firstName} ${booking.guest.lastName}`,
            bookingRef: booking.bookingRef,
            hotelName: settings.hotel_name,
            expiryHours,
          }).catch((err) => {
            logger.error(err, `Failed to send auto-cancel email for booking ${booking.bookingRef}`);
          });
        }
      }
    }

    /* ============================================================
       Task B: Apply overdue late checkout fees
       ============================================================ */
    const lcTimeStr = settings.late_checkout_time || "12:00";
    const lcFeePct = settings.late_checkout_fee_pct || 50;

    // Find checked_in bookings that do not have a late checkout fee applied yet
    const overdueBookings = await db.query.bookings.findMany({
      where: and(
        eq(bookings.status, "checked_in"),
        isNull(bookings.lateCheckoutFee)
      ),
      with: {
        room: {
          with: {
            roomType: true,
          },
        },
      },
    });

    let appliedFeesCount = 0;
    const [lcHour, lcMinute] = lcTimeStr.split(":").map(Number);

    await Promise.all(
      overdueBookings.map(async (booking) => {
        // Build checkout boundary timestamp for the scheduled checkout date
        const checkoutLimit = new Date(booking.checkOutDate);
        checkoutLimit.setHours(lcHour, lcMinute, 0, 0);

        // If they are past the checkout time boundary, apply the fee
        if (now > checkoutLimit) {
          const basePrice = parseFloat(booking.room?.roomType?.basePrice || "0");
          const feeAmount = basePrice * (lcFeePct / 100);

          await db
            .update(bookings)
            .set({
              lateCheckoutFee: feeAmount.toFixed(2),
              updatedAt: now,
            })
            .where(eq(bookings.id, booking.id));

          appliedFeesCount++;
          logger.info(
            { bookingRef: booking.bookingRef, feeAmount },
            "Overdue checkout: Late checkout fee applied"
          );
        }
      })
    );

    logger.info(
      { cancelled: expiredBookings.length, feesApplied: appliedFeesCount },
      "Bookings cron job executed successfully"
    );

    return NextResponse.json({
      success: true,
      summary: {
        cancelledCount: expiredBookings.length,
        appliedFeesCount,
      },
    });
  } catch (err: unknown) {
    logger.error(err, "Failed to run bookings cron job");
    const message = err instanceof Error ? err.message : "Cron job failed";
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message } },
      { status: 500 }
    );
  }
}
