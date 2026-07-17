"use server";

import React from "react";
import { db } from "@/db";
import { bookings, profiles, rooms, guests, activityLogs, invoices } from "@/db/schema";
import { eq, sql, or } from "drizzle-orm";
import { calculatePricing } from "@/lib/pricing-engine";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { getSettings } from "@/lib/settings";
import { EmailService } from "@/services/email.service";
import { generateFormattedReference } from "@/lib/reference-generator";
import { InvoiceDocument } from "@/components/dashboard/billing/InvoiceDocument";
import { generateInvoice } from "@/actions/invoices";
// pdf is imported dynamically when needed
// Validation schemas
const idSchema = z.uuid();
const rejectSchema = z.object({
  bookingId: z.uuid(),
  reason: z.string().min(1, "Reason must not be empty"),
});

/**
 * Helper to authenticate user and verify they have employee roles (admin or receptionist).
 */
async function verifyStaff(userId: string) {
  const profileRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  if (profileRows.length === 0) {
    return { error: { code: "FORBIDDEN", message: "Profile not found" } };
  }

  const role = profileRows[0].role;
  if (role !== "admin" && role !== "receptionist") {
    return { error: { code: "FORBIDDEN", message: "Staff permissions required" } };
  }

  return { userId };
}

/**
 * Confirms a pending booking.
 */
export async function confirmBooking(rawBookingId: string) {
  try {
    const parseResult = idSchema.safeParse(rawBookingId);
    if (!parseResult.success) {
      return { error: { code: "BAD_REQUEST", message: "Invalid booking ID format" } };
    }
    const bookingId = parseResult.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return { error: staff.error };

    const bookingRows = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (bookingRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Booking not found" } };
    }

    if (bookingRows[0].status !== "pending") {
      return {
        error: { code: "BAD_REQUEST", message: "Only pending bookings can be confirmed" },
      };
    }

    await db
      .update(bookings)
      .set({
        status: "confirmed",
        profileId: staff.userId,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId));

    // Send confirmation email asynchronously (do not block UI response)
    (async () => {
      try {
        const guest = await db.query.guests.findFirst({
          where: eq(guests.id, bookingRows[0].guestId),
        });
        const room = await db.query.rooms.findFirst({
          where: eq(rooms.id, bookingRows[0].roomId),
        });
        const settings = await getSettings();
        if (guest) {
          await EmailService.sendBookingConfirmed({
            to: guest.email,
            guestName: `${guest.firstName} ${guest.lastName}`,
            bookingRef: bookingRows[0].bookingRef,
            checkInDate: bookingRows[0].checkInDate,
            checkOutDate: bookingRows[0].checkOutDate,
            roomNumber: room?.roomNumber || "TBD",
            hotelName: settings.hotel_name,
          });
        }
      } catch (emailErr) {
        logger.error(emailErr, "Failed to send booking confirmation email");
      }
    })();

    logger.info({ bookingId, staffId: staff.userId }, "Booking confirmed");
    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to confirm booking");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Rejects a pending booking with a reason.
 */
export async function rejectBooking(input: { bookingId: string; reason: string }) {
  try {
    const parseResult = rejectSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const { bookingId, reason } = parseResult.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return { error: staff.error };

    const bookingRows = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (bookingRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Booking not found" } };
    }

    if (bookingRows[0].status !== "pending") {
      return {
        error: { code: "BAD_REQUEST", message: "Only pending bookings can be rejected" },
      };
    }

    await db
      .update(bookings)
      .set({
        status: "cancelled",
        rejectionReason: reason,
        profileId: staff.userId,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId));

    // Send rejection email asynchronously (do not block UI response)
    (async () => {
      try {
        const guest = await db.query.guests.findFirst({
          where: eq(guests.id, bookingRows[0].guestId),
        });
        const settings = await getSettings();
        if (guest) {
          await EmailService.sendBookingRejected({
            to: guest.email,
            guestName: `${guest.firstName} ${guest.lastName}`,
            bookingRef: bookingRows[0].bookingRef,
            rejectionReason: reason,
            hotelName: settings.hotel_name,
          });
        }
      } catch (emailErr) {
        logger.error(emailErr, "Failed to send booking rejection email");
      }
    })();

    logger.info({ bookingId, staffId: staff.userId, reason }, "Booking rejected");
    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to reject booking");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Cancels a confirmed or pending booking.
 */
export async function cancelBooking(rawBookingId: string) {
  try {
    const parseResult = idSchema.safeParse(rawBookingId);
    if (!parseResult.success) {
      return { error: { code: "BAD_REQUEST", message: "Invalid booking ID format" } };
    }
    const bookingId = parseResult.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return { error: staff.error };

    const bookingRows = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (bookingRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Booking not found" } };
    }

    const currentStatus = bookingRows[0].status;
    if (currentStatus === "cancelled" || currentStatus === "checked_out") {
      return {
        error: { code: "BAD_REQUEST", message: `Cannot cancel a booking that is ${currentStatus}` },
      };
    }

    await db
      .update(bookings)
      .set({
        status: "cancelled",
        profileId: staff.userId,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId));

    // Send cancellation email asynchronously (do not block UI response)
    (async () => {
      try {
        const guest = await db.query.guests.findFirst({
          where: eq(guests.id, bookingRows[0].guestId),
        });
        const settings = await getSettings();
        if (guest) {
          await EmailService.sendEmail({
            to: guest.email,
            subject: `Booking Cancelled — [Ref: ${bookingRows[0].bookingRef}]`,
            html: `
              <p style="margin-top: 0;">Dear ${guest.firstName} ${guest.lastName},</p>
              <p>This email confirms that your reservation at <strong>${settings.hotel_name}</strong> has been cancelled.</p>
              <p><strong>Reservation Reference:</strong> ${bookingRows[0].bookingRef}</p>
              <p>If you have any questions or did not authorize this change, please contact us immediately.</p>
              <p style="margin-bottom: 0;">Warm regards,<br>The ${settings.hotel_name} Team</p>
            `,
            text: `Dear ${guest.firstName} ${guest.lastName},\n\nThis email confirms that your reservation [Ref: ${bookingRows[0].bookingRef}] at ${settings.hotel_name} has been cancelled.\n\nWarm regards,\nThe ${settings.hotel_name} Team`
          });
        }
      } catch (emailErr) {
        logger.error(emailErr, "Failed to send manual cancellation email");
      }
    })();

    logger.info({ bookingId, staffId: staff.userId }, "Booking cancelled");
    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to cancel booking");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Performs check-in for a confirmed booking.
 */
export async function checkInBooking(rawBookingId: string) {
  try {
    const parseResult = idSchema.safeParse(rawBookingId);
    if (!parseResult.success) {
      return { error: { code: "BAD_REQUEST", message: "Invalid booking ID format" } };
    }
    const bookingId = parseResult.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return { error: staff.error };

    const bookingRows = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (bookingRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Booking not found" } };
    }

    const currentStatus = bookingRows[0].status;
    if (currentStatus !== "confirmed") {
      return {
        error: { code: "BAD_REQUEST", message: `Only confirmed bookings can be checked in (current status: ${currentStatus})` },
      };
    }

    const { startOfDay } = await import("date-fns");
    const checkInDate = startOfDay(new Date(bookingRows[0].checkInDate));
    const today = startOfDay(new Date());

    if (today < checkInDate) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: "Guest is arriving early by one or more days. Please modify the reservation dates before checking in.",
        },
      };
    }

    if (today > checkInDate) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: "Guest is arriving past their scheduled check-in date. This booking should be marked as a No-Show or its dates must be modified.",
        },
      };
    }

    const settings = await getSettings();
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;

    const earlyFull = settings.early_checkin_full_cutoff || "08:00";
    const earlyHalf = settings.early_checkin_half_cutoff || "12:00";

    let feeMultiplier = 0;
    let feeDescription = "";
    
    // We only apply early check-in fees if they are arriving on the actual check-in date
    // If they arrive after the standard check-in time or after the half cutoff, feeMultiplier remains 0.
    if (today.getTime() === checkInDate.getTime()) {
      if (currentTime < earlyFull) {
        feeMultiplier = 1.0;
        feeDescription = `Early Check-In Fee (100% - Before ${earlyFull})`;
      } else if (currentTime < earlyHalf) {
        feeMultiplier = 0.5;
        feeDescription = `Early Check-In Fee (50% - Before ${earlyHalf})`;
      }
    }

    if (feeMultiplier > 0) {
      const { roomTypes, rooms, extraCharges } = await import("@/db/schema");
      const roomRecord = await db.select({ basePrice: roomTypes.basePrice })
        .from(rooms)
        .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
        .where(eq(rooms.id, bookingRows[0].roomId))
        .limit(1);

      if (roomRecord.length > 0) {
        const basePrice = parseFloat(roomRecord[0].basePrice);
        const feeAmount = basePrice * feeMultiplier;
        
        await db.insert(extraCharges).values({
          bookingId: bookingId,
          chargeType: "other",
          description: feeDescription,
          amount: feeAmount.toFixed(2),
          addedBy: staff.userId,
        });
      }
    }

    await db
      .update(bookings)
      .set({
        status: "checked_in",
        actualCheckIn: new Date(),
        profileId: staff.userId,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId));

    // Send welcome email asynchronously (do not block UI response)
    (async () => {
      try {
        const guest = await db.query.guests.findFirst({
          where: eq(guests.id, bookingRows[0].guestId),
        });
        const room = await db.query.rooms.findFirst({
          where: eq(rooms.id, bookingRows[0].roomId),
        });
        // We already fetched settings, but we'll use the existing variable
        if (guest && room) {
          await EmailService.sendCheckInCompleted({
            to: guest.email,
            guestName: `${guest.firstName} ${guest.lastName}`,
            bookingRef: bookingRows[0].bookingRef,
            roomNumber: room.roomNumber,
            checkOutDate: bookingRows[0].checkOutDate,
            hotelName: settings.hotel_name,
          });
        }
      } catch (emailErr) {
        logger.error(emailErr, "Failed to send check-in welcome email");
      }
    })();

    logger.info({ bookingId, staffId: staff.userId }, "Booking checked in");
    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to check in booking");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Performs check-out for a checked-in booking.
 */
export async function checkOutBooking(rawBookingId: string) {
  try {
    const parseResult = idSchema.safeParse(rawBookingId);
    if (!parseResult.success) {
      return { error: { code: "BAD_REQUEST", message: "Invalid booking ID format" } };
    }
    const bookingId = parseResult.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return { error: staff.error };

    const bookingRows = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (bookingRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Booking not found" } };
    }

    const currentStatus = bookingRows[0].status;
    if (currentStatus !== "checked_in") {
      return {
        error: { code: "BAD_REQUEST", message: `Only checked-in bookings can be checked out (current status: ${currentStatus})` },
      };
    }

    const { startOfDay } = await import("date-fns");
    const checkOutDate = startOfDay(new Date(bookingRows[0].checkOutDate));
    const today = startOfDay(new Date());

    const settings = await getSettings();
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const checkOutDateStr = bookingRows[0].checkOutDate.toISOString().split("T")[0];
    const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;

    const lateGrace = settings.late_checkout_grace_cutoff || "13:00";
    const lateHalf = settings.late_checkout_half_cutoff || "18:00";

    let lateFeeMultiplier = 0;
    let lateFeeMessage = "";
    
    // Only apply late checkout if they are checking out on or after their actual check out date
    if (todayStr >= checkOutDateStr) {
      if (todayStr > checkOutDateStr) {
        lateFeeMultiplier = 1.0;
        lateFeeMessage = `Late Check-Out Fee (100% - Past Checkout Date)`;
      } else if (currentTime > lateHalf) {
        lateFeeMultiplier = 1.0;
        lateFeeMessage = `Late Check-Out Fee (100% - Past ${lateHalf})`;
      } else if (currentTime > lateGrace) {
        lateFeeMultiplier = 0.5;
        lateFeeMessage = `Late Check-Out Fee (50% - Past ${lateGrace})`;
      }
    }

    let lateFeeAmountToRecord = null;
    if (lateFeeMultiplier > 0) {
      const { roomTypes, rooms, extraCharges } = await import("@/db/schema");
      const roomRecord = await db.select({ basePrice: roomTypes.basePrice })
        .from(rooms)
        .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
        .where(eq(rooms.id, bookingRows[0].roomId))
        .limit(1);

      if (roomRecord.length > 0) {
        const basePrice = parseFloat(roomRecord[0].basePrice);
        const feeAmount = basePrice * lateFeeMultiplier;
        lateFeeAmountToRecord = feeAmount.toFixed(2);
        
        await db.insert(extraCharges).values({
          bookingId: bookingId,
          chargeType: "other",
          description: lateFeeMessage,
          amount: lateFeeAmountToRecord,
          addedBy: staff.userId,
        });
      }
    }

    await db
      .update(bookings)
      .set({
        status: "checked_out",
        actualCheckOut: new Date(),
        profileId: staff.userId,
        lateCheckoutFee: lateFeeAmountToRecord,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId));

    // Compile invoice, upload PDF, and send check-out invoice email asynchronously
    (async () => {
      try {
        const booking = await db.query.bookings.findFirst({
          where: eq(bookings.id, bookingId),
          with: {
            guest: true,
            room: {
              with: {
                roomType: true,
              },
            },
            extraCharges: true,
            paymentRecords: true,
          },
        });

        if (!booking) return;

        let invoice = await db.query.invoices.findFirst({
          where: eq(invoices.bookingId, bookingId),
        });

        if (!invoice) {
          const invoiceRes = await generateInvoice({ bookingId });
          if (invoiceRes.error || !invoiceRes.data) {
            logger.error({ error: invoiceRes.error }, "Failed to generate invoice during checkout email");
            return;
          }
          invoice = invoiceRes.data;
        }

        const settings = await getSettings();

        // Compile PDF invoice document
        const doc = React.createElement(InvoiceDocument, {
          booking: {
            bookingRef: booking.bookingRef,
            checkInDate: booking.checkInDate,
            checkOutDate: booking.checkOutDate,
            totalPrice: booking.totalPrice,
            lateCheckoutFee: booking.lateCheckoutFee,
            guest: booking.guest,
            room: booking.room,
          },
          invoice: {
            invoiceNumber: invoice.invoiceNumber,
            generatedAt: invoice.generatedAt,
          },
          extraCharges: booking.extraCharges,
          paymentRecords: booking.paymentRecords,
          hotelName: settings.hotel_name,
        }) as React.JSX.Element;

        const { pdf } = await import("@react-pdf/renderer");
        const blob = await pdf(doc).toBlob();
        const pdfBuffer = Buffer.from(await blob.arrayBuffer());

        const taxRate = settings.tax_rate / 100;

        // Calculate final invoice summary for email body
        const roomPrice = parseFloat(booking.totalPrice || "0");
        const incidentalsTotal = booking.extraCharges.reduce(
          (sum, charge) => sum + parseFloat(charge.amount),
          0
        );
        const lateFee = parseFloat(booking.lateCheckoutFee || "0");
        const subtotal = roomPrice + incidentalsTotal + lateFee;
        const tax = subtotal * taxRate;
        const grandTotal = subtotal + tax;
        const totalPaid = booking.paymentRecords.reduce(
          (sum, p) => (p.paymentType === "refund" ? sum - parseFloat(p.amount) : sum + parseFloat(p.amount)),
          0
        );
        const balanceDue = Math.max(0, grandTotal - totalPaid);

        if (booking.guest?.email) {
          const base64Pdf = pdfBuffer.toString("base64");
          await EmailService.sendCheckOutInvoice({
            to: booking.guest.email,
            guestName: `${booking.guest.firstName} ${booking.guest.lastName}`,
            bookingRef: booking.bookingRef,
            invoiceNumber: invoice.invoiceNumber,
            subtotal,
            lateFee,
            taxAmount: tax,
            grandTotal,
            paymentsMade: totalPaid,
            balanceDue,
            hotelName: settings.hotel_name,
            settings: settings,
            taxName: settings.tax_name,
            taxRate: settings.tax_rate,
            invoicePdfBase64: base64Pdf,
          });
        }
      } catch (err) {
        logger.error(err, "Failed in asynchronous checkout email routine");
      }
    })();

    logger.info({ bookingId, staffId: staff.userId }, "Booking checked out");
    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to check out booking");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

// Validation schema for Walk-In booking
const walkInSchema = z.object({
  guest: z.object({
    firstName: z.string().min(1, "First name is required").regex(/^[a-zA-Z\s-]+$/, "First name can only contain letters, spaces, and hyphens"),
    lastName: z.string().min(1, "Last name is required").regex(/^[a-zA-Z\s-]+$/, "Last name can only contain letters, spaces, and hyphens"),
    email: z.email("Invalid email address"),
    phone: z.string().min(1, "Phone number is required").regex(/^\+?[0-9]{8,15}$/, "Phone number must contain 8 to 15 digits, optionally starting with +"),
    idCardNumber: z.string().optional(),
  }),
  booking: z.object({
    roomId: z.uuid("Invalid room ID"),
    checkOutDate: z.iso.datetime(),
  }),
});

/**
 * Creates a walk-in booking and checks the guest in immediately.
 */
export async function createWalkInBooking(input: z.infer<typeof walkInSchema>) {
  try {
    const parseResult = walkInSchema.safeParse(input);
    if (!parseResult.success) {
      return { error: { code: "BAD_REQUEST", message: parseResult.error.issues[0].message } };
    }
    const { guest: guestData, booking: bookingData } = parseResult.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return { error: staff.error };

    const checkIn = new Date(); // Walk-in starts today
    const checkOut = new Date(bookingData.checkOutDate);

    if (checkIn >= checkOut) {
      return { error: { code: "BAD_REQUEST", message: "Check-out date must be in the future" } };
    }

    // Perform inside a transaction
    const result = await db.transaction(async (tx) => {
      // Verify room exists and is currently available
      const roomRows = await tx
        .select()
        .from(rooms)
        .where(eq(rooms.id, bookingData.roomId))
        .limit(1);

      if (roomRows.length === 0) {
        throw new Error("ROOM_NOT_FOUND");
      }

      const room = roomRows[0];
      if (room.status !== "available") {
        throw new Error("ROOM_CONFLICT");
      }

      // Calculate pricing
      const pricing = await calculatePricing(room.roomTypeId, checkIn, checkOut);

      // Encrypt Guest ID Card number using Vault
      let encryptedIdCard: string | null = null;
      if (guestData.idCardNumber) {
        const encryptRes = await tx.execute<{ id: string }>(
          sql`SELECT encrypt_guest_id_card(${guestData.idCardNumber}) as id`
        );
        encryptedIdCard = encryptRes[0]?.id || null;
      }

      // Check for existing guest by email or phone
      const existingGuestRows = await tx
        .select()
        .from(guests)
        .where(
          or(
            eq(guests.email, guestData.email),
            eq(guests.phone, guestData.phone)
          )
        )
        .limit(1);

      let guestId: string;
      if (existingGuestRows.length > 0) {
        const existingGuest = existingGuestRows[0];
        guestId = existingGuest.id;

        // Update guest fields if they have changed
        const updateFields: Partial<typeof guests.$inferInsert> = {};
        if (guestData.firstName !== existingGuest.firstName) updateFields.firstName = guestData.firstName;
        if (guestData.lastName !== existingGuest.lastName) updateFields.lastName = guestData.lastName;
        if (guestData.email !== existingGuest.email) updateFields.email = guestData.email;
        if (guestData.phone !== existingGuest.phone) updateFields.phone = guestData.phone;
        
        // Only update idCardNumber if provided
        if (encryptedIdCard && encryptedIdCard !== existingGuest.idCardNumber) {
          updateFields.idCardNumber = encryptedIdCard;
        }

        if (Object.keys(updateFields).length > 0) {
          await tx
            .update(guests)
            .set(updateFields)
            .where(eq(guests.id, guestId));
        }
      } else {
        // Insert guest
        const [newGuest] = await tx
          .insert(guests)
          .values({
            firstName: guestData.firstName,
            lastName: guestData.lastName,
            email: guestData.email,
            phone: guestData.phone,
            idCardNumber: encryptedIdCard,
          })
          .returning();
        guestId = newGuest.id;
      }

      const bookingRef = await generateFormattedReference("booking", tx);

      // Run all inserts and updates in parallel
      const [[newBooking]] = await Promise.all([
        tx.insert(bookings).values({
          guestId: guestId,
          roomId: room.id,
          bookingRef,
          profileId: user.id,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          actualCheckIn: checkIn,
          status: "checked_in",
          source: "walk_in",
          totalPrice: pricing.totalPrice.toString(),
          paymentStatus: "unpaid",
        }).returning(),
        tx.update(rooms)
          .set({ status: "occupied", updatedAt: new Date() })
          .where(eq(rooms.id, room.id))
      ]);

      // Log activity
      await tx.insert(activityLogs).values({
        profileId: staff.userId,
        role: "receptionist",
        actionType: "booking_created",
        entityType: "bookings",
        entityId: newBooking.id,
        actionDetails: {
          booking_ref: newBooking.bookingRef,
          guest_name: `${guestData.firstName} ${guestData.lastName}`,
          room_number: room.roomNumber,
        },
        createdAt: new Date(),
      });

      return { data: { success: true, bookingRef: newBooking.bookingRef } };
    });

    if (!result) {
      return { error: { code: "TRANSACTION_FAILED", message: "Failed to complete walk-in booking transaction" } };
    }
    if ("error" in result) {
      return { error: result.error };
    }

    // Send welcome email asynchronously (do not block UI response)
    (async () => {
      try {
        const booking = await db.query.bookings.findFirst({
          where: eq(bookings.bookingRef, result.data.bookingRef),
          with: {
            guest: true,
            room: true,
          },
        });
        const settings = await getSettings();
        if (booking && booking.guest && booking.room) {
          await EmailService.sendCheckInCompleted({
            to: booking.guest.email,
            guestName: `${booking.guest.firstName} ${booking.guest.lastName}`,
            bookingRef: booking.bookingRef,
            roomNumber: booking.room.roomNumber,
            checkOutDate: booking.checkOutDate,
            hotelName: settings.hotel_name,
          });
        }
      } catch (emailErr) {
        logger.error(emailErr, "Failed to send walk-in welcome email");
      }
    })();

    logger.info({ staffId: staff.userId, bookingRef: result.data.bookingRef }, "Walk-in booking created successfully");
    return { data: result.data };
  } catch (err: unknown) {
    if (err instanceof Error) {
      if (err.message === "ROOM_NOT_FOUND") {
        return { error: { code: "NOT_FOUND", message: "Room not found" } };
      }
      if (err.message === "ROOM_CONFLICT") {
        return { error: { code: "CONFLICT", message: "Selected room is not available" } };
      }
    }
    logger.error(err, "Failed to create walk-in booking");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Fetches all bookings with guest and room details.
 */
export async function getBookings() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return { error: staff.error };

    const data = await db.query.bookings.findMany({
      orderBy: (bookings, { desc }) => [desc(bookings.createdAt)],
      with: {
        guest: true,
        room: {
          with: {
            roomType: true,
          },
        },
        extraCharges: true,
        paymentRecords: true,
      },
    });

    const serializedData = data.map((b) => ({
      ...b,
      checkInDate: b.checkInDate.toISOString(),
      checkOutDate: b.checkOutDate.toISOString(),
      actualCheckIn: b.actualCheckIn ? b.actualCheckIn.toISOString() : null,
      actualCheckOut: b.actualCheckOut ? b.actualCheckOut.toISOString() : null,
      createdAt: b.createdAt.toISOString(),
      updatedAt: b.updatedAt.toISOString(),
      guest: b.guest ? {
        ...b.guest,
        createdAt: b.guest.createdAt.toISOString(),
      } : null,
      room: b.room ? {
        ...b.room,
        createdAt: b.room.createdAt.toISOString(),
        updatedAt: b.room.updatedAt.toISOString(),
        roomType: b.room.roomType ? {
          ...b.room.roomType,
          createdAt: b.room.roomType.createdAt.toISOString(),
        } : null,
      } : null,
      extraCharges: b.extraCharges ? b.extraCharges.map((ec) => ({
        ...ec,
        createdAt: ec.createdAt.toISOString(),
      })) : [],
      paymentRecords: b.paymentRecords ? b.paymentRecords.map((pr) => ({
        ...pr,
        createdAt: pr.createdAt.toISOString(),
      })) : [],
    }));

    return { data: serializedData };
  } catch (err) {
    logger.error(err, "Failed to get bookings");
    return { error: { code: "INTERNAL_ERROR", message: "Failed to fetch bookings" } };
  }
}

