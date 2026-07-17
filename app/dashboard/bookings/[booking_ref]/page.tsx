import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { bookings } from "@/db/schema";
import { BookingFolioClient } from "@/components/dashboard/booking-folio/BookingFolioClient";

// Force dynamic execution
export const revalidate = 0;

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ booking_ref: string }>;
}) {
  const { booking_ref } = await params;

  if (!booking_ref) {
    notFound();
  }

  // Fetch the booking with all related details
  const booking = await db.query.bookings.findFirst({
    where: eq(bookings.bookingRef, booking_ref),
    with: {
      guest: true,
      room: {
        with: {
          roomType: true,
        },
      },
      extraCharges: {
        with: {
          addedByProfile: true,
        },
      },
      paymentRecords: {
        with: {
          recordedByProfile: true,
        },
      },
    },
  });

  if (!booking) {
    notFound();
  }

  // Serialize entity fields for clean RSC -> Client boundary transfer
  const serializedBooking = {
    id: booking.id,
    bookingRef: booking.bookingRef,
    checkInDate: booking.checkInDate.toISOString(),
    checkOutDate: booking.checkOutDate.toISOString(),
    actualCheckIn: booking.actualCheckIn ? booking.actualCheckIn.toISOString() : null,
    actualCheckOut: booking.actualCheckOut ? booking.actualCheckOut.toISOString() : null,
    status: booking.status,
    source: booking.source,
    totalPrice: booking.totalPrice,
    depositAmount: booking.depositAmount,
    paymentStatus: booking.paymentStatus,
    lateCheckoutFee: booking.lateCheckoutFee,
    guest: booking.guest
      ? {
          id: booking.guest.id,
          firstName: booking.guest.firstName,
          lastName: booking.guest.lastName,
          email: booking.guest.email,
          phone: booking.guest.phone,
        }
      : null,
    room: booking.room
      ? {
          id: booking.room.id,
          roomNumber: booking.room.roomNumber,
          floor: booking.room.floor,
          roomType: booking.room.roomType
            ? {
                name: booking.room.roomType.name,
                basePrice: booking.room.roomType.basePrice,
              }
            : null,
        }
      : null,
    extraCharges: booking.extraCharges.map((charge) => ({
      id: charge.id,
      chargeType: charge.chargeType,
      description: charge.description,
      amount: charge.amount,
      createdAt: charge.createdAt.toISOString(),
      addedByProfile: charge.addedByProfile
        ? {
            fullName: charge.addedByProfile.fullName,
          }
        : null,
    })),
    paymentRecords: booking.paymentRecords.map((p) => ({
      id: p.id,
      paymentType: p.paymentType,
      amount: p.amount,
      referenceId: p.referenceId,
      createdAt: p.createdAt.toISOString(),
      recordedByProfile: p.recordedByProfile
        ? {
            fullName: p.recordedByProfile.fullName,
          }
        : null,
    })),
  };

  return <BookingFolioClient booking={serializedBooking} />;
}
