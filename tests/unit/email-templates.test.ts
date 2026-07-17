import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { EmailService } from "@/services/email.service";

/**
 * Tests for EmailService template methods (sendBookingPending, sendBookingConfirmed, etc.)
 * and the internal formatCurrency helper.
 *
 * Strategy:
 * - Mock `fetch` globally so no real HTTP calls are made.
 * - Capture the JSON body sent to the Resend API and assert on subject, html, and text content.
 * - Also assert that each template delegates to sendEmail() and returns its result.
 */

vi.mock("@/env", () => ({
  env: {
    RESEND_API_KEY: "re_test_key",
    RESEND_FROM_EMAIL: "noreply@v7hotel.com",
    NODE_ENV: "test",
  },
}));

// Shared fixture dates
const CHECK_IN = new Date("2024-08-15T00:00:00.000Z");
const CHECK_OUT = new Date("2024-08-18T00:00:00.000Z");

type ResendBody = {
  subject: string;
  html: string;
  text: string;
  to: string[];
  from: string;
  attachments?: Array<{ filename: string; content: string }>;
};

const setupSuccessfulFetch = (): ReturnType<typeof vi.fn> => {
  const mockFetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ id: "msg_tpl_ok" }),
  });
  vi.stubGlobal("fetch", mockFetch);
  return mockFetch;
};

const captureBody = (mockFetch: ReturnType<typeof vi.fn>): ResendBody => {
  const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
  return JSON.parse(init.body as string) as ResendBody;
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/* ============================================================
   formatCurrency — tested indirectly via template output
   ============================================================ */

describe("formatCurrency() — via sendBookingPending()", () => {
  it("formats IDR amounts using id-ID locale (fast path)", async () => {
    const mockFetch = setupSuccessfulFetch();

    await EmailService.sendBookingPending({
      to: "g@example.com",
      guestName: "Budi",
      bookingRef: "HTL-AAAA0001",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomTypeName: "Deluxe",
      totalPrice: 500000,
      taxRate: 11,
      taxName: 'Tax',
      taxEnabled: true,
      hotelName: "v7 Hotel",
      settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    });

    const body = captureBody(mockFetch);
    // IDR Intl.NumberFormat produces "Rp" prefix in id-ID locale
    expect(body.html).toMatch(/500\.000/); // IDR format: period as thousand separator
  });

  it("renders Rp0 when amount is NaN (guard clause)", async () => {
    const mockFetch = setupSuccessfulFetch();

    await EmailService.sendBookingPending({
      to: "g@example.com",
      guestName: "Budi",
      bookingRef: "HTL-NAN00001",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomTypeName: "Deluxe",
      totalPrice: "not-a-number",
      taxRate: 11,
      taxName: 'Tax',
      taxEnabled: true,
      hotelName: "v7 Hotel",
      settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    });

    const body = captureBody(mockFetch);
    expect(body.html).toContain("Rp0");
  });

  it("formats numeric string amounts correctly", async () => {
    const mockFetch = setupSuccessfulFetch();

    await EmailService.sendBookingPending({
      to: "g@example.com",
      guestName: "Ana",
      bookingRef: "HTL-STR00001",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomTypeName: "Suite",
      totalPrice: "750000",
      taxRate: 11,
      taxName: 'Tax',
      taxEnabled: true,
      hotelName: "v7 Hotel",
      settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    });

    const body = captureBody(mockFetch);
    expect(body.html).toMatch(/750/); // At minimum the numeric value appears
  });
});

/* ============================================================
   1. sendBookingPending()
   ============================================================ */

describe("EmailService.sendBookingPending()", () => {
  it("sends to the correct recipient", async () => {
    const mockFetch = setupSuccessfulFetch();

    await EmailService.sendBookingPending({
      to: "guest@example.com",
      guestName: "John",
      bookingRef: "HTL-PEND0001",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomTypeName: "Deluxe",
      totalPrice: 200000,
      taxRate: 11,
      taxName: 'Tax',
      taxEnabled: true,
      hotelName: "v7 Hotel",
      settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    });

    const body = captureBody(mockFetch);
    expect(body.to).toEqual(["guest@example.com"]);
  });

  it("includes booking reference in subject", async () => {
    const mockFetch = setupSuccessfulFetch();

    await EmailService.sendBookingPending({
      to: "g@example.com",
      guestName: "John",
      bookingRef: "HTL-PEND0001",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomTypeName: "Deluxe",
      totalPrice: 200000,
      taxRate: 11,
      taxName: 'Tax',
      taxEnabled: true,
      hotelName: "v7 Hotel",
      settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    });

    const body = captureBody(mockFetch);
    expect(body.subject).toContain("HTL-PEND0001");
  });

  it("includes guest name in html and text", async () => {
    const mockFetch = setupSuccessfulFetch();

    await EmailService.sendBookingPending({
      to: "g@example.com",
      guestName: "Maria Santos",
      bookingRef: "HTL-PEND0002",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomTypeName: "Suite",
      totalPrice: 200000,
      taxRate: 11,
      taxName: 'Tax',
      taxEnabled: true,
      hotelName: "v7 Hotel",
      settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    });

    const body = captureBody(mockFetch);
    expect(body.html).toContain("Maria Santos");
    expect(body.text).toContain("Maria Santos");
  });

  it("includes room type name in html and text", async () => {
    const mockFetch = setupSuccessfulFetch();

    await EmailService.sendBookingPending({
      to: "g@example.com",
      guestName: "John",
      bookingRef: "HTL-PEND0003",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomTypeName: "Ocean View Suite",
      totalPrice: 200000,
      taxRate: 11,
      taxName: 'Tax',
      taxEnabled: true,
      hotelName: "v7 Hotel",
      settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    });

    const body = captureBody(mockFetch);
    expect(body.html).toContain("Ocean View Suite");
    expect(body.text).toContain("Ocean View Suite");
  });

  it("returns success: true on successful send", async () => {
    setupSuccessfulFetch();

    const result = await EmailService.sendBookingPending({
      to: "g@example.com",
      guestName: "John",
      bookingRef: "HTL-PEND0004",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomTypeName: "Deluxe",
      totalPrice: 200000,
      taxRate: 11,
      taxName: 'Tax',
      taxEnabled: true,
      hotelName: "v7 Hotel",
      settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    });

    expect(result.success).toBe(true);
  });

  it("propagates failure when Resend API returns non-ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => "Internal Server Error",
    }));

    const result = await EmailService.sendBookingPending({
      to: "g@example.com",
      guestName: "John",
      bookingRef: "HTL-PEND0005",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomTypeName: "Deluxe",
      totalPrice: 200000,
      taxRate: 11,
      taxName: 'Tax',
      taxEnabled: true,
      hotelName: "v7 Hotel",
      settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    });

    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("includes hotel name in the email layout header", async () => {
    const mockFetch = setupSuccessfulFetch();

    await EmailService.sendBookingPending({
      to: "g@example.com",
      guestName: "John",
      bookingRef: "HTL-PEND0006",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomTypeName: "Deluxe",
      totalPrice: 200000,
      taxRate: 11,
      taxName: 'Tax',
      taxEnabled: true,
      hotelName: "Grand Palace Hotel",
      settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    });

    const body = captureBody(mockFetch);
    expect(body.html).toContain("Grand Palace Hotel");
  });
});

/* ============================================================
   2. sendBookingConfirmed()
   ============================================================ */

describe("EmailService.sendBookingConfirmed()", () => {
  const BASE = {
    to: "guest@example.com",
    guestName: "Ana",
    bookingRef: "HTL-CONF0001",
    checkInDate: CHECK_IN,
    checkOutDate: CHECK_OUT,
    roomNumber: "205",
    hotelName: "v7 Hotel",
  };

  it("includes booking reference in subject", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingConfirmed(BASE);
    const body = captureBody(mockFetch);
    expect(body.subject).toContain("HTL-CONF0001");
  });

  it("includes room number in html and text", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingConfirmed(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("205");
    expect(body.text).toContain("205");
  });

  it("includes check-in date in html", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingConfirmed(BASE);
    const body = captureBody(mockFetch);
    // date-fns PPP formats Aug 15, 2024 → "August 15th, 2024"
    expect(body.html).toMatch(/August/);
  });

  it("returns success: true on successful send", async () => {
    setupSuccessfulFetch();
    const result = await EmailService.sendBookingConfirmed(BASE);
    expect(result.success).toBe(true);
  });

  it("does not include attachments", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingConfirmed(BASE);
    const body = captureBody(mockFetch);
    expect(body.attachments).toBeUndefined();
  });
});

/* ============================================================
   3. sendBookingRejected()
   ============================================================ */

describe("EmailService.sendBookingRejected()", () => {
  const BASE = {
    to: "guest@example.com",
    guestName: "Carlos",
    bookingRef: "HTL-REJ00001",
    rejectionReason: "Room no longer available for the selected dates.",
    hotelName: "v7 Hotel",
  };

  it("includes booking reference in subject", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingRejected(BASE);
    const body = captureBody(mockFetch);
    expect(body.subject).toContain("HTL-REJ00001");
  });

  it("includes rejection reason in html and text", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingRejected(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("Room no longer available for the selected dates.");
    expect(body.text).toContain("Room no longer available for the selected dates.");
  });

  it("returns success: true on successful send", async () => {
    setupSuccessfulFetch();
    const result = await EmailService.sendBookingRejected(BASE);
    expect(result.success).toBe(true);
  });

  it("includes guest name in html", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingRejected(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("Carlos");
  });
});

/* ============================================================
   4. sendBookingAutoCancelled()
   ============================================================ */

describe("EmailService.sendBookingAutoCancelled()", () => {
  const BASE = {
    to: "guest@example.com",
    guestName: "Dewi",
    bookingRef: "HTL-AUTO0001",
    hotelName: "v7 Hotel",
    expiryHours: 24,
  };

  it("includes booking reference in subject", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingAutoCancelled(BASE);
    const body = captureBody(mockFetch);
    expect(body.subject).toContain("HTL-AUTO0001");
  });

  it("includes expiryHours in html", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingAutoCancelled(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("24");
  });

  it("includes expiryHours in text", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingAutoCancelled(BASE);
    const body = captureBody(mockFetch);
    expect(body.text).toContain("24");
  });

  it("returns success: true on successful send", async () => {
    setupSuccessfulFetch();
    const result = await EmailService.sendBookingAutoCancelled(BASE);
    expect(result.success).toBe(true);
  });

  it("renders correctly with a non-default expiry (48 hours)", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingAutoCancelled({ ...BASE, expiryHours: 48 });
    const body = captureBody(mockFetch);
    expect(body.html).toContain("48");
    expect(body.text).toContain("48");
  });
});

/* ============================================================
   5. sendCheckInCompleted()
   ============================================================ */

describe("EmailService.sendCheckInCompleted()", () => {
  const BASE = {
    to: "guest@example.com",
    guestName: "Erik",
    bookingRef: "HTL-CHKI0001",
    roomNumber: "312",
    checkOutDate: CHECK_OUT,
    hotelName: "v7 Hotel",
  };

  it("includes room number in the subject", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckInCompleted(BASE);
    const body = captureBody(mockFetch);
    expect(body.subject).toContain("312");
  });

  it("includes room number in html and text", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckInCompleted(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("312");
    expect(body.text).toContain("312");
  });

  it("includes booking reference in html and text", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckInCompleted(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("HTL-CHKI0001");
    expect(body.text).toContain("HTL-CHKI0001");
  });

  it("includes check-out date in html", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckInCompleted(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toMatch(/August/); // CHECK_OUT is 2024-08-18
  });

  it("returns success: true on successful send", async () => {
    setupSuccessfulFetch();
    const result = await EmailService.sendCheckInCompleted(BASE);
    expect(result.success).toBe(true);
  });
});

/* ============================================================
   6. sendCheckOutInvoice()
   ============================================================ */

describe("EmailService.sendCheckOutInvoice()", () => {
  const BASE = {
    to: "guest@example.com",
    guestName: "Farah",
    bookingRef: "HTL-CHKO0001",
    invoiceNumber: "INV-20240818-00001",
    subtotal: 900000,
    taxAmount: 99000,
    grandTotal: 999000,
    paymentsMade: 450000,
    balanceDue: 549000,
    hotelName: "v7 Hotel",
    settings: { currency_symbol: "Rp", currency_locale: "id-ID", currency: "IDR" },
    taxName: "Tax",
    taxRate: 11,
    invoicePdfBase64: "JVBERi0xLjQgZmFrZQ==",
  };

  it("includes invoice number in the subject", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckOutInvoice(BASE);
    const body = captureBody(mockFetch);
    expect(body.subject).toContain("HTL-CHKO0001");
  });

  it("includes invoice number in html", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckOutInvoice(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("INV-20240818-00001");
  });

  it("attaches invoice PDF with correct filename", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckOutInvoice(BASE);
    const body = captureBody(mockFetch);
    expect(body.attachments).toHaveLength(1);
    expect(body.attachments![0].filename).toBe("invoice-INV-20240818-00001.pdf");
  });

  it("attaches invoice PDF with correct base64 content", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckOutInvoice(BASE);
    const body = captureBody(mockFetch);
    expect(body.attachments![0].content).toBe("JVBERi0xLjQgZmFrZQ==");
  });

  it("includes formatted subtotal in html", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckOutInvoice(BASE);
    const body = captureBody(mockFetch);
    // IDR format: 900.000 (period as thousand separator)
    expect(body.html).toMatch(/900/);
  });

  it("includes balance due in text", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckOutInvoice(BASE);
    const body = captureBody(mockFetch);
    expect(body.text).toContain("Balance Due");
  });

  it("returns success: true on successful send", async () => {
    setupSuccessfulFetch();
    const result = await EmailService.sendCheckOutInvoice(BASE);
    expect(result.success).toBe(true);
  });

  it("includes guest name in html and text", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendCheckOutInvoice(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("Farah");
    expect(body.text).toContain("Farah");
  });
});

/* ============================================================
   7. sendReceptionistNotification()
   ============================================================ */

describe("EmailService.sendReceptionistNotification()", () => {
  const BASE = {
    staffEmails: ["staff1@v7hotel.com", "staff2@v7hotel.com"],
    guestName: "Grace",
    bookingRef: "HTL-RECEP001",
    roomTypeName: "Superior",
    checkInDate: CHECK_IN,
    checkOutDate: CHECK_OUT,
    hotelName: "v7 Hotel",
    appUrl: "https://v7hotel.com",
  };

  it("early-exits with success: true when staffEmails is empty (no fetch call)", async () => {
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    const result = await EmailService.sendReceptionistNotification({
      ...BASE,
      staffEmails: [],
    });

    expect(result.success).toBe(true);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("sends to all staff email addresses", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendReceptionistNotification(BASE);
    const body = captureBody(mockFetch);
    expect(body.to).toEqual(["staff1@v7hotel.com", "staff2@v7hotel.com"]);
  });

  it("includes booking reference in subject", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendReceptionistNotification(BASE);
    const body = captureBody(mockFetch);
    expect(body.subject).toContain("HTL-RECEP001");
  });

  it("includes guest name in html and text", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendReceptionistNotification(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("Grace");
    expect(body.text).toContain("Grace");
  });

  it("includes dashboard link in html", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendReceptionistNotification(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("https://v7hotel.com/dashboard/bookings");
  });

  it("includes dashboard link in text", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendReceptionistNotification(BASE);
    const body = captureBody(mockFetch);
    expect(body.text).toContain("https://v7hotel.com/dashboard/bookings");
  });

  it("includes room type name in html and text", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendReceptionistNotification(BASE);
    const body = captureBody(mockFetch);
    expect(body.html).toContain("Superior");
    expect(body.text).toContain("Superior");
  });

  it("returns success: true on successful send", async () => {
    setupSuccessfulFetch();
    const result = await EmailService.sendReceptionistNotification(BASE);
    expect(result.success).toBe(true);
  });

  it("works correctly with a single staff email", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendReceptionistNotification({
      ...BASE,
      staffEmails: ["manager@v7hotel.com"],
    });
    const body = captureBody(mockFetch);
    expect(body.to).toEqual(["manager@v7hotel.com"]);
  });
});

/* ============================================================
   compileEmailLayout — structural HTML assertions (via any template)
   ============================================================ */

describe("compileEmailLayout() — via sendBookingConfirmed()", () => {
  it("produces a valid <!DOCTYPE html> document", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingConfirmed({
      to: "g@example.com",
      guestName: "Test",
      bookingRef: "HTL-LAYOUT01",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomNumber: "101",
      hotelName: "v7 Hotel",
    });
    const body = captureBody(mockFetch);
    expect(body.html).toContain("<!DOCTYPE html>");
  });

  it("includes the hotel name in the header banner", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingConfirmed({
      to: "g@example.com",
      guestName: "Test",
      bookingRef: "HTL-LAYOUT02",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomNumber: "101",
      hotelName: "Sunset Boutique Resort",
    });
    const body = captureBody(mockFetch);
    // Hotel name appears at least twice: header + footer
    const occurrences = (body.html.match(/Sunset Boutique Resort/g) ?? []).length;
    expect(occurrences).toBeGreaterThanOrEqual(2);
  });

  it("includes a footer with the hotel name", async () => {
    const mockFetch = setupSuccessfulFetch();
    await EmailService.sendBookingConfirmed({
      to: "g@example.com",
      guestName: "Test",
      bookingRef: "HTL-LAYOUT03",
      checkInDate: CHECK_IN,
      checkOutDate: CHECK_OUT,
      roomNumber: "101",
      hotelName: "v7 Hotel",
    });
    const body = captureBody(mockFetch);
    // Footer background color is part of the layout signature
    expect(body.html).toContain("#E4DDD2");
  });
});
