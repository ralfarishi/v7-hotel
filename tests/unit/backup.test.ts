import { describe, it, expect } from "vitest";
import {
  escapeCsvValue,
  toCsv,
  exportBookingsCsv,
  exportGuestsCsv,
  exportPaymentRecordsCsv,
  BOOKING_CSV_HEADERS,
  GUEST_CSV_HEADERS,
  PAYMENT_RECORD_CSV_HEADERS,
} from "@/lib/backup";
import type { Booking, Guest, PaymentRecord } from "@/db/schema";

/* ============================================================
   Fixtures
   ============================================================ */

const NOW = new Date("2025-06-01T10:00:00.000Z");
const LATER = new Date("2025-06-05T10:00:00.000Z");

function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: "booking-uuid-1",
    bookingRef: "HTL-ABCDEF01",
    guestId: "guest-uuid-1",
    roomId: "room-uuid-1",
    profileId: null,
    status: "confirmed",
    source: "online",
    checkInDate: NOW,
    checkOutDate: LATER,
    actualCheckIn: null,
    actualCheckOut: null,
    totalPrice: "1500000.00",
    depositAmount: "750000.00",
    paymentStatus: "deposit_paid",
    lateCheckoutFee: null,
    rejectionReason: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return {
    id: "guest-uuid-1",
    firstName: "Jane",
    lastName: "Doe",
    email: "jane@example.com",
    phone: "+6281234567890",
    idCardNumber: "vault-secret-uuid", // should NOT appear in CSV
    idCardPhotoUrl: "https://private/photo.jpg", // should NOT appear in CSV
    notes: null,
    createdAt: NOW,
    ...overrides,
  };
}

function makePaymentRecord(overrides: Partial<PaymentRecord> = {}): PaymentRecord {
  return {
    id: "payment-uuid-1",
    bookingId: "booking-uuid-1",
    paymentType: "deposit",
    amount: "750000.00",
    referenceId: "PAY-REF-001",
    recordedBy: "profile-uuid-1",
    createdAt: NOW,
    ...overrides,
  };
}

/* ============================================================
   escapeCsvValue()
   ============================================================ */

describe("escapeCsvValue()", () => {
  it("returns an empty string for null", () => {
    expect(escapeCsvValue(null)).toBe("");
  });

  it("returns an empty string for undefined", () => {
    expect(escapeCsvValue(undefined)).toBe("");
  });

  it("converts a plain string unchanged", () => {
    expect(escapeCsvValue("hello world")).toBe("hello world");
  });

  it("converts a number to string", () => {
    expect(escapeCsvValue(42)).toBe("42");
  });

  it("converts a boolean to string", () => {
    expect(escapeCsvValue(true)).toBe("true");
    expect(escapeCsvValue(false)).toBe("false");
  });

  it("converts a Date to ISO string", () => {
    expect(escapeCsvValue(new Date("2025-01-01T00:00:00.000Z"))).toBe("2025-01-01T00:00:00.000Z");
  });

  it("wraps value containing comma in double-quotes", () => {
    expect(escapeCsvValue("Jl. Sunset Road, No. 7")).toBe('"Jl. Sunset Road, No. 7"');
  });

  it("wraps value containing double-quote and escapes internal quotes", () => {
    expect(escapeCsvValue('She said "hello"')).toBe('"She said ""hello"""');
  });

  it("wraps value containing newline in double-quotes", () => {
    expect(escapeCsvValue("line1\nline2")).toBe('"line1\nline2"');
  });

  it("wraps value containing carriage return in double-quotes", () => {
    expect(escapeCsvValue("line1\r\nline2")).toBe('"line1\r\nline2"');
  });

  it("handles a string with multiple special characters", () => {
    const result = escapeCsvValue('value, with "quotes" and\nnewlines');
    expect(result.startsWith('"')).toBe(true);
    expect(result.endsWith('"')).toBe(true);
    expect(result).toContain('""quotes""');
  });
});

/* ============================================================
   toCsv()
   ============================================================ */

describe("toCsv()", () => {
  it("returns just the header row when rows is empty", () => {
    const result = toCsv(["id", "name"], []);
    expect(result).toBe("id,name\n");
  });

  it("produces correct header + data rows", () => {
    const result = toCsv(["id", "name"], [["1", "Alice"], ["2", "Bob"]]);
    expect(result).toBe("id,name\n1,Alice\n2,Bob\n");
  });

  it("ends with a trailing newline", () => {
    const result = toCsv(["a"], [["1"]]);
    expect(result.endsWith("\n")).toBe(true);
  });
});

/* ============================================================
   exportBookingsCsv()
   ============================================================ */

describe("exportBookingsCsv()", () => {
  it("returns just headers for an empty array", () => {
    const result = exportBookingsCsv([]);
    const firstLine = result.split("\n")[0];
    expect(firstLine).toBe(BOOKING_CSV_HEADERS.join(","));
  });

  it("has the correct number of header columns", () => {
    const result = exportBookingsCsv([]);
    const headerColumns = result.split("\n")[0].split(",");
    expect(headerColumns).toHaveLength(BOOKING_CSV_HEADERS.length);
  });

  it("maps a booking row with correct values in correct order", () => {
    const booking = makeBooking();
    const result = exportBookingsCsv([booking]);
    const lines = result.trim().split("\n");
    expect(lines).toHaveLength(2); // header + 1 data row

    const dataRow = lines[1].split(",");
    expect(dataRow[0]).toBe("booking-uuid-1");           // booking_id
    expect(dataRow[1]).toBe("HTL-ABCDEF01");             // booking_ref
    expect(dataRow[4]).toBe("");                          // profile_id (null)
    expect(dataRow[5]).toBe("confirmed");                 // status
    expect(dataRow[11]).toBe("1500000.00");               // total_price
    expect(dataRow[14]).toBe("");                         // late_checkout_fee (null)
  });

  it("exports multiple bookings in correct order", () => {
    const b1 = makeBooking({ id: "b-1", bookingRef: "HTL-00000001" });
    const b2 = makeBooking({ id: "b-2", bookingRef: "HTL-00000002" });
    const result = exportBookingsCsv([b1, b2]);
    const lines = result.trim().split("\n");
    expect(lines).toHaveLength(3); // header + 2 rows
    expect(lines[1]).toContain("HTL-00000001");
    expect(lines[2]).toContain("HTL-00000002");
  });

  it("escapes booking_ref values containing commas", () => {
    // Unusual but tests that escaping is applied end-to-end
    const booking = makeBooking({ rejectionReason: "No rooms, fully booked" });
    const result = exportBookingsCsv([booking]);
    expect(result).toContain('"No rooms, fully booked"');
  });
});

/* ============================================================
   exportGuestsCsv()
   ============================================================ */

describe("exportGuestsCsv()", () => {
  it("returns just headers for an empty array", () => {
    const result = exportGuestsCsv([]);
    expect(result.trim()).toBe(GUEST_CSV_HEADERS.join(","));
  });

  it("maps a guest row with correct fields", () => {
    const guest = makeGuest();
    const result = exportGuestsCsv([guest]);
    const lines = result.trim().split("\n");
    const dataRow = lines[1].split(",");

    expect(dataRow[0]).toBe("guest-uuid-1");   // guest_id
    expect(dataRow[1]).toBe("Jane");            // first_name
    expect(dataRow[2]).toBe("Doe");             // last_name
    expect(dataRow[3]).toBe("jane@example.com");// email
    expect(dataRow[4]).toBe("+6281234567890"); // phone
  });

  it("does NOT include id_card_number in the export", () => {
    const guest = makeGuest({ idCardNumber: "vault-secret-uuid-sensitive" });
    const result = exportGuestsCsv([guest]);
    expect(result).not.toContain("vault-secret-uuid-sensitive");
  });

  it("does NOT include id_card_photo_url in the export", () => {
    const guest = makeGuest({ idCardPhotoUrl: "https://private/photo.jpg" });
    const result = exportGuestsCsv([guest]);
    expect(result).not.toContain("https://private/photo.jpg");
  });

  it("exports multiple guests in correct order", () => {
    const g1 = makeGuest({ id: "g-1", firstName: "Alice" });
    const g2 = makeGuest({ id: "g-2", firstName: "Bob" });
    const result = exportGuestsCsv([g1, g2]);
    const lines = result.trim().split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain("Alice");
    expect(lines[2]).toContain("Bob");
  });

  it("escapes guest names containing commas", () => {
    const guest = makeGuest({ lastName: "Smith, Jr." });
    const result = exportGuestsCsv([guest]);
    expect(result).toContain('"Smith, Jr."');
  });
});

/* ============================================================
   exportPaymentRecordsCsv()
   ============================================================ */

describe("exportPaymentRecordsCsv()", () => {
  it("returns just headers for an empty array", () => {
    const result = exportPaymentRecordsCsv([]);
    expect(result.trim()).toBe(PAYMENT_RECORD_CSV_HEADERS.join(","));
  });

  it("maps a payment record with correct fields", () => {
    const record = makePaymentRecord();
    const result = exportPaymentRecordsCsv([record]);
    const lines = result.trim().split("\n");
    const dataRow = lines[1].split(",");

    expect(dataRow[0]).toBe("payment-uuid-1");    // record_id
    expect(dataRow[1]).toBe("booking-uuid-1");    // booking_id
    expect(dataRow[2]).toBe("deposit");           // payment_type
    expect(dataRow[3]).toBe("750000.00");         // amount
    expect(dataRow[4]).toBe("PAY-REF-001");       // reference_id
    expect(dataRow[5]).toBe("profile-uuid-1");    // recorded_by
  });

  it("exports null reference_id as empty string", () => {
    const record = makePaymentRecord({ referenceId: null });
    const result = exportPaymentRecordsCsv([record]);
    const lines = result.trim().split("\n");
    const dataRow = lines[1].split(",");
    expect(dataRow[4]).toBe(""); // reference_id
  });

  it("exports multiple records in correct order", () => {
    const r1 = makePaymentRecord({ id: "r-1", amount: "100.00" });
    const r2 = makePaymentRecord({ id: "r-2", amount: "200.00" });
    const result = exportPaymentRecordsCsv([r1, r2]);
    const lines = result.trim().split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain("100.00");
    expect(lines[2]).toContain("200.00");
  });
});
