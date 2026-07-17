"use server";

import { db } from "@/db";
import { extraCharges, bookings, profiles, activityLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";

const addChargeSchema = z.object({
  bookingId: z.uuid(),
  chargeType: z.enum(["laundry", "room_service", "extra_bedding", "minibar", "other"]),
  description: z.string().optional(),
  amount: z.number().positive("Amount must be a positive number"),
});

/**
 * Adds an incidental/extra charge to an active booking folio.
 */
export async function addExtraCharge(input: z.infer<typeof addChargeSchema>) {
  try {
    const parseResult = addChargeSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const { bookingId, chargeType, description, amount } = parseResult.data;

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

    // Verify booking is active (checked_in) or confirmed
    const bookingRows = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (bookingRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Booking not found" } };
    }

    const bookingStatus = bookingRows[0].status;
    if (bookingStatus !== "checked_in" && bookingStatus !== "confirmed") {
      return {
        error: {
          code: "BAD_REQUEST",
          message: `Cannot add charges to a booking in status: ${bookingStatus}`,
        },
      };
    }

    // Insert extra charge record
    const [newCharge] = await db
      .insert(extraCharges)
      .values({
        bookingId,
        chargeType,
        description: description || null,
        amount: amount.toString(), // numeric stored as string in JS
        addedBy: user.id,
        createdAt: new Date(),
      })
      .returning();

    // Log this action in activity_logs
    await db.insert(activityLogs).values({
      profileId: user.id,
      role: role,
      actionType: "charge_added",
      entityType: "bookings",
      entityId: bookingId,
      actionDetails: {
        charge_id: newCharge.id,
        charge_type: chargeType,
        amount: amount,
        description: description,
      },
      createdAt: new Date(),
    });

    logger.info(
      { bookingId, chargeId: newCharge.id, amount, staffId: user.id },
      "Extra charge added successfully to booking folio"
    );

    return { data: newCharge };
  } catch (err) {
    logger.error(err, "Failed to add extra charge");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Fetches incidental charges for a booking folio using Drizzle ORM.
 */
export async function getExtraCharges(bookingId: string) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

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

    const rows = await db
      .select()
      .from(extraCharges)
      .where(eq(extraCharges.bookingId, bookingId));

    return { data: rows };
  } catch (err) {
    logger.error(err, "Failed to fetch extra charges");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}
