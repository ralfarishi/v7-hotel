"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { CheckCircle, Calendar, User, Mail, Home, Printer, Copy } from "iconoir-react";
import { Button } from "@/components/ui/button";

interface BookingConfirmationProps {
  booking: {
    bookingRef: string;
    roomTypeName: string;
    checkInDate: string;
    checkOutDate: string;
    totalPrice: number;
    guestName: string;
    guestEmail: string;
  };
  taxRate: number;
  taxName: string;
  hotelName: string;
  currencySymbol: string;
  currencyLocale: string;
}

/** Triggers browser print dialog — hoisted to module scope (no local state). */
const handlePrint = () => {
  if (typeof window !== "undefined") {
    window.print();
  }
};

export function BookingConfirmation({ booking, taxRate, taxName, hotelName, currencySymbol, currencyLocale }: BookingConfirmationProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(booking.bookingRef);
      setCopied(true);
    } catch {
      // Ignore errors
    }
  };

  const subtotal = booking.totalPrice;
  const tax = subtotal * (taxRate / 100);
  const grandTotal = subtotal + tax;

  return (
    <div
      data-testid="booking-confirmation"
      className="w-full max-w-2xl mx-auto bg-foreground border border-border/80 rounded-card shadow-modal overflow-hidden p-6 md:p-10 flex flex-col gap-8 print:border-none print:shadow-none print:p-0"
    >
      {/* Success Banner */}
      <div className="flex flex-col items-center text-center gap-3 pb-6 border-b border-border/30">
        <div className="size-16 rounded-full bg-success/10 flex items-center justify-center text-success mb-2">
          <CheckCircle className="size-10" />
        </div>
        <h2 className="font-display text-h1 text-secondary font-semibold">
          Reservation Confirmed
        </h2>
        <p className="text-sm text-muted max-w-md">
          Thank you for choosing {hotelName}. Your booking is currently pending confirmation, and a summary has been sent to your email address.
        </p>
      </div>

      {/* Booking Reference Block */}
      <div className="bg-surface/30 border border-border/40 rounded-card p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-col gap-1 text-center sm:text-left">
          <span className="text-xs uppercase tracking-widest text-muted font-bold">Booking Reference</span>
          <span className="font-mono text-xl font-bold tracking-wider text-secondary">
            {booking.bookingRef}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="flex items-center gap-1.5 min-w-[120px]"
        >
          <Copy className="size-4" />
          {copied ? "Copied" : "Copy Code"}
        </Button>
      </div>

      {/* Booking Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Stay Details */}
        <div className="flex flex-col gap-4">
          <h3 className="text-xs uppercase tracking-widest text-muted font-bold border-b border-border/20 pb-2">
            Stay Details
          </h3>
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <Calendar className="size-5 text-primary mt-0.5 shrink-0" />
              <div className="flex flex-col">
                <span className="text-xs text-muted font-medium">Dates of Stay</span>
                <span className="text-sm font-semibold text-secondary">
                  {format(new Date(booking.checkInDate), "do MMMM yyyy")} to {format(new Date(booking.checkOutDate), "do MMMM yyyy")}
                </span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="size-5 flex items-center justify-center border border-primary text-primary text-[10px] font-bold rounded-sm shrink-0">
                RM
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted font-medium">Room Type</span>
                <span className="text-sm font-semibold text-secondary">
                  {booking.roomTypeName}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Guest Details */}
        <div className="flex flex-col gap-4">
          <h3 className="text-xs uppercase tracking-widest text-muted font-bold border-b border-border/20 pb-2">
            Guest Information
          </h3>
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <User className="size-5 text-primary mt-0.5 shrink-0" />
              <div className="flex flex-col">
                <span className="text-xs text-muted font-medium">Primary Guest</span>
                <span className="text-sm font-semibold text-secondary">
                  {booking.guestName}
                </span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="size-5 text-primary mt-0.5 shrink-0" />
              <div className="flex flex-col">
                <span className="text-xs text-muted font-medium">Email Address</span>
                <span className="text-sm font-semibold text-secondary break-all">
                  {booking.guestEmail}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pricing Folio Breakdown */}
      <div className="flex flex-col gap-4 border-t border-border/30 pt-6">
        <h3 className="text-xs uppercase tracking-widest text-muted font-bold border-b border-border/20 pb-2">
          Folio Charge Breakdown
        </h3>
        <div className="flex flex-col gap-2.5">
          <div className="flex justify-between text-sm">
            <span className="text-muted">Room Subtotal</span>
            <span className="font-medium text-secondary">
              {currencySymbol} {subtotal.toLocaleString(currencyLocale)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">{taxName} ({taxRate}% Tax)</span>
            <span className="font-medium text-secondary">
              {currencySymbol} {tax.toLocaleString(currencyLocale)}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold text-secondary border-t border-border/40 pt-3 mt-1">
            <span>Total Amount</span>
            <span className="text-primary font-display text-h3">
              {currencySymbol} {grandTotal.toLocaleString(currencyLocale)}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-center border-t border-border/30 pt-6 mt-4 gap-4 print:hidden">
        <Button
          type="button"
          variant="outline"
          onClick={handlePrint}
          className="w-full sm:w-auto flex items-center justify-center gap-2"
        >
          <Printer className="size-4" /> Print Confirmation
        </Button>
        <Link href="/" className="w-full sm:w-auto">
          <Button className="w-full flex items-center justify-center gap-2">
            <Home className="size-4" /> Return to Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
