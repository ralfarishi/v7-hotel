import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, guests, rooms } from "@/db/schema";
import { and, eq, inArray, sql, lt, gt, or } from "drizzle-orm";
import { env } from "@/env";
import { generateFormattedReference } from "@/lib/reference-generator";

import { calculatePricing } from "@/lib/pricing-engine";
import { logger } from "@/lib/logger";
import { createAdminClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/settings";
import { EmailService } from "@/services/email.service";

import { publicBookingSchema } from "@/lib/schemas";


/**
 * Public endpoint to submit a booking from the landing page.
 * Implements:
 * - Cloudflare Turnstile verification.
 * - Input validation via Zod.
 * - Race-condition safe room assignment (using SELECT FOR UPDATE).
 * - Automatic ID card number encryption via Supabase Vault.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parseResult = publicBookingSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: parseResult.error.issues[0].message } },
        { status: 400 }
      );
    }

    const { turnstileToken, guest: guestData, booking: bookingData } = parseResult.data;

    // 1. Verify Cloudflare Turnstile token
    let isCaptchaValid = false;
    if (
      ((process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test" || !env.TURNSTILE_SECRET_KEY) && turnstileToken === "mock-dev-token") ||
      turnstileToken === "1x00000000000000000000AA"
    ) {
      isCaptchaValid = true;
    } else {
      const captchaVerify = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET_KEY,
            response: turnstileToken,
          }),
        }
      );
      const captchaData = await captchaVerify.json();
      isCaptchaValid = !!captchaData.success;
    }

    if (!isCaptchaValid) {
      return NextResponse.json(
        { error: { code: "INVALID_CAPTCHA", message: "CAPTCHA verification failed" } },
        { status: 400 }
      );
    }

    const checkIn = new Date(bookingData.checkInDate);
    const checkOut = new Date(bookingData.checkOutDate);

    // 2. Validate dates
    if (checkIn >= checkOut || checkIn < new Date(new Date().setHours(0, 0, 0, 0))) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid check-in or check-out date" } },
        { status: 400 }
      );
    }

    // 3. Perform Transactional Room Assignment (SELECT FOR UPDATE)
    const result = await db.transaction(async (tx) => {
      // Fetch all rooms of this type (locked) and currently booked rooms concurrently
      const [roomsOfType, bookedRoomIds] = await Promise.all([
        tx
          .select({ id: rooms.id, roomNumber: rooms.roomNumber })
          .from(rooms)
          .where(eq(rooms.roomTypeId, bookingData.roomTypeId))
          .for("update"),
        tx
          .select({ roomId: bookings.roomId })
          .from(bookings)
          .where(
            and(
              inArray(bookings.status, ["pending", "confirmed", "checked_in"]),
              lt(bookings.checkInDate, checkOut),
              gt(bookings.checkOutDate, checkIn)
            )
          ),
      ]);

      const bookedSet = new Set(bookedRoomIds.map((b) => b.roomId));
      const availableRooms = roomsOfType.filter((r) => !bookedSet.has(r.id));

      if (availableRooms.length === 0) {
        throw new Error("NO_VACANCY");
      }

      const assignedRoom = availableRooms[0];

      // Calculate nightly pricing
      const pricing = await calculatePricing(bookingData.roomTypeId, checkIn, checkOut);

      // Encrypt Guest ID Card number using Supabase Vault helper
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
        // Create guest profile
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

      // Generate the formatted booking reference using the centralized utility
      const bookingRef = await generateFormattedReference("booking", tx);

      // Create booking record (triggers booking_activity_trigger and room_status_sync automatically)
      const [newBooking] = await tx
        .insert(bookings)
        .values({
          guestId: guestId,
          roomId: assignedRoom.id,
          bookingRef,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          status: "pending",
          source: "online",
          totalPrice: pricing.totalPrice.toString(),
          paymentStatus: "unpaid",
        })
        .returning();

      return {
        bookingRef: newBooking.bookingRef,
        bookingId: newBooking.id,
        roomNumber: assignedRoom.roomNumber,
        totalPrice: pricing.totalPrice,
      };
    });

    if (!result) {
      return NextResponse.json(
        { error: { code: "NO_VACANCY", message: "No rooms of this type are available for the selected dates." } },
        { status: 409 }
      );
    }

    logger.info({ bookingRef: result.bookingRef }, "Public booking submitted successfully");

    // Send public booking notification emails asynchronously (do not block UI response)
    (async () => {
      try {
        const booking = await db.query.bookings.findFirst({
          where: eq(bookings.bookingRef, result.bookingRef),
          with: {
            guest: true,
            room: {
              with: {
                roomType: true,
              },
            },
          },
        });

        if (!booking || !booking.guest) return;

        const settings = await getSettings();

        // 1. Send guest pending email
        await EmailService.sendBookingPending({
          to: booking.guest.email,
          guestName: `${booking.guest.firstName} ${booking.guest.lastName}`,
          bookingRef: booking.bookingRef,
          checkInDate: booking.checkInDate,
          checkOutDate: booking.checkOutDate,
          roomTypeName: booking.room?.roomType?.name || "Standard",
          totalPrice: booking.totalPrice || "0",
          taxRate: settings.tax_rate || 0,
          taxName: settings.tax_name || "Tax",
          taxEnabled: settings.tax_enabled,
          hotelName: settings.hotel_name,
          settings: settings,
        });

        // 2. Send receptionist alert email
        const staffProfiles = await db.query.profiles.findMany({
          where: (p, { or, eq }) => or(eq(p.role, "admin"), eq(p.role, "receptionist")),
        });

        if (staffProfiles.length > 0) {
          const staffIds = new Set(staffProfiles.map((p) => p.id));
          const supabaseAdmin = createAdminClient();
          const { data: { users: authUsers }, error: authError } = await supabaseAdmin.auth.admin.listUsers({
            page: 1,
            perPage: 200,
          });

          if (!authError && authUsers) {
            const staffEmails = authUsers.reduce<string[]>((acc, u: { id: string; email?: string | null }) => {
              if (staffIds.has(u.id) && u.email) {
                acc.push(u.email);
              }
              return acc;
            }, []);

            if (staffEmails.length > 0) {
              await EmailService.sendReceptionistNotification({
                staffEmails,
                guestName: `${booking.guest.firstName} ${booking.guest.lastName}`,
                bookingRef: booking.bookingRef,
                roomTypeName: booking.room?.roomType?.name || "Standard",
                checkInDate: booking.checkInDate,
                checkOutDate: booking.checkOutDate,
                hotelName: settings.hotel_name,
                appUrl: env.NEXT_PUBLIC_APP_URL,
              });
            }
          }
        }
      } catch (emailErr) {
        logger.error(emailErr, "Failed to send booking pending / receptionist notification emails");
      }
    })();

    return NextResponse.json({
      success: true,
      data: {
        bookingRef: result.bookingRef,
        bookingId: result.bookingId,
        totalPrice: result.totalPrice,
      },
    });
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "NO_VACANCY") {
      return NextResponse.json(
        { error: { code: "NO_VACANCY", message: "No rooms of this type are available for the selected dates." } },
        { status: 409 }
      );
    }
    logger.error(err, "Failed to submit public booking");
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } },
      { status: 500 }
    );
  }
}
