import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
// pdf is imported dynamically when needed

import { db } from "@/db";
import { bookings, invoices } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { InvoiceDocument } from "@/components/dashboard/billing/InvoiceDocument";
import { createClient } from "@/lib/supabase/server";
import { generateInvoice } from "@/actions/invoices";

// Enable dynamic execution
export const revalidate = 0;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ ref: string }> }
) {
  try {
    const { ref: bookingRef } = await params;

    if (!bookingRef) {
      return new NextResponse("Missing booking reference", { status: 400 });
    }

    // 1. Authenticate user server-side (only staff: receptionist or admin can download)
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Verify staff role
    const profile = await db.query.profiles.findFirst({
      where: (p, { eq }) => eq(p.id, user.id),
    });

    if (!profile || (profile.role !== "admin" && profile.role !== "receptionist")) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    // 2. Fetch full booking details
    const booking = await db.query.bookings.findFirst({
      where: eq(bookings.bookingRef, bookingRef),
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

    if (!booking) {
      return new NextResponse("Booking not found", { status: 404 });
    }

    const bookingId = booking.id;

    // 3. Fetch or generate invoice database record
    let invoice = await db.query.invoices.findFirst({
      where: eq(invoices.bookingId, bookingId),
    });

    if (!invoice) {
      // Create invoice database record using existing server action
      const invoiceRes = await generateInvoice({ bookingId });
      if (invoiceRes.error || !invoiceRes.data) {
        return new NextResponse(
          invoiceRes.error?.message || "Failed to generate invoice record",
          { status: 500 }
        );
      }
      invoice = invoiceRes.data;
    }

    // 4. Fetch hotel settings for branding
    const settings = await getSettings();

    // 5. Compile and generate PDF stream
    let effectiveLateFee = Number(booking.lateCheckoutFee || 0);
    if (booking.status === "checked_in") {
      const { format } = await import("date-fns");
      const now = new Date();
      const todayStr = format(now, "yyyy-MM-dd");
      const checkOutDateStr = format(new Date(booking.checkOutDate), "yyyy-MM-dd");
      const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
      const lateGrace = settings.late_checkout_grace_cutoff || "13:00";
      const lateHalf = settings.late_checkout_half_cutoff || "18:00";
      const basePrice = Number(booking.room?.roomType?.basePrice || 0);
      
      if (todayStr >= checkOutDateStr) {
        if (todayStr > checkOutDateStr) {
          effectiveLateFee = basePrice * 1.0;
        } else if (currentTime > lateHalf) {
          effectiveLateFee = basePrice * 1.0;
        } else if (currentTime > lateGrace) {
          effectiveLateFee = basePrice * 0.5;
        }
      }
    }

    const doc = (
      <InvoiceDocument
        booking={{
          bookingRef: booking.bookingRef,
          checkInDate: booking.checkInDate,
          checkOutDate: booking.checkOutDate,
          totalPrice: booking.totalPrice,
          lateCheckoutFee: effectiveLateFee.toString(),
          guest: booking.guest,
          room: booking.room,
        }}
        invoice={{
          invoiceNumber: invoice.invoiceNumber,
          generatedAt: invoice.generatedAt,
        }}
        extraCharges={booking.extraCharges}
        paymentRecords={booking.paymentRecords}
        hotelName={settings.hotel_name}
        currencySymbol={settings.currency_symbol}
        currencyLocale={settings.currency_locale}
        taxEnabled={settings.tax_enabled}
        taxName={settings.tax_name}
        taxRate={settings.tax_rate}
      />
    );

    const { pdf } = await import("@react-pdf/renderer");
    const blob = await pdf(doc).toBlob();

    const safeFilename = invoice.invoiceNumber.replace(/\//g, "-");
    return new NextResponse(blob, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="invoice-${safeFilename}.pdf"`,
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return new NextResponse(message, { status: 500 });
  }
}
