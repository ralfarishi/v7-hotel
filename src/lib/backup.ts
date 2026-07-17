import type { Booking, Guest, PaymentRecord } from "@/db/schema";

/* ============================================================
   Shared CSV helpers
   ============================================================ */

/**
 * Escapes a single value for RFC-4180 CSV:
 * - Wraps in double-quotes if value contains a comma, double-quote, or newline
 * - Doubles any internal double-quote characters
 * - Converts null/undefined to an empty string
 */
export function escapeCsvValue(value: string | number | boolean | null | undefined | Date): string {
  if (value === null || value === undefined) return "";
  const str = value instanceof Date ? value.toISOString() : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converts an array of records to a CSV string with a header row.
 * Keeps each record's column order consistent with the supplied headers.
 */
export function toCsv(headers: string[], rows: string[][]): string {
  if (rows.length === 0) {
    return headers.join(",") + "\n";
  }
  const headerLine = headers.join(",");
  const dataLines = rows.map((row) => row.join(","));
  return [headerLine, ...dataLines].join("\n") + "\n";
}

/* ============================================================
   Bookings export
   ============================================================ */

export const BOOKING_CSV_HEADERS = [
  "booking_id",
  "booking_ref",
  "guest_id",
  "room_id",
  "profile_id",
  "status",
  "source",
  "check_in_date",
  "check_out_date",
  "actual_check_in",
  "actual_check_out",
  "total_price",
  "deposit_amount",
  "payment_status",
  "late_checkout_fee",
  "rejection_reason",
  "created_at",
  "updated_at",
];

export function exportBookingsCsv(bookings: Booking[]): string {
  const rows = bookings.map((b) => [
    escapeCsvValue(b.id),
    escapeCsvValue(b.bookingRef),
    escapeCsvValue(b.guestId),
    escapeCsvValue(b.roomId),
    escapeCsvValue(b.profileId),
    escapeCsvValue(b.status),
    escapeCsvValue(b.source),
    escapeCsvValue(b.checkInDate),
    escapeCsvValue(b.checkOutDate),
    escapeCsvValue(b.actualCheckIn),
    escapeCsvValue(b.actualCheckOut),
    escapeCsvValue(b.totalPrice),
    escapeCsvValue(b.depositAmount),
    escapeCsvValue(b.paymentStatus),
    escapeCsvValue(b.lateCheckoutFee),
    escapeCsvValue(b.rejectionReason),
    escapeCsvValue(b.createdAt),
    escapeCsvValue(b.updatedAt),
  ]);

  return toCsv(BOOKING_CSV_HEADERS, rows);
}

/* ============================================================
   Guests export
   NOTE: id_card_number is EXCLUDED from exports (PII / Vault-encrypted)
   ============================================================ */

export const GUEST_CSV_HEADERS = [
  "guest_id",
  "first_name",
  "last_name",
  "email",
  "phone",
  "created_at",
];

export function exportGuestsCsv(guests: Guest[]): string {
  const rows = guests.map((g) => [
    escapeCsvValue(g.id),
    escapeCsvValue(g.firstName),
    escapeCsvValue(g.lastName),
    escapeCsvValue(g.email),
    escapeCsvValue(g.phone),
    escapeCsvValue(g.createdAt),
  ]);

  return toCsv(GUEST_CSV_HEADERS, rows);
}

/* ============================================================
   Payment records export
   ============================================================ */

export const PAYMENT_RECORD_CSV_HEADERS = [
  "record_id",
  "booking_id",
  "payment_type",
  "amount",
  "reference_id",
  "recorded_by",
  "created_at",
];

export function exportPaymentRecordsCsv(records: PaymentRecord[]): string {
  const rows = records.map((r) => [
    escapeCsvValue(r.id),
    escapeCsvValue(r.bookingId),
    escapeCsvValue(r.paymentType),
    escapeCsvValue(r.amount),
    escapeCsvValue(r.referenceId),
    escapeCsvValue(r.recordedBy),
    escapeCsvValue(r.createdAt),
  ]);

  return toCsv(PAYMENT_RECORD_CSV_HEADERS, rows);
}
