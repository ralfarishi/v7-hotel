"use client";

import { useState } from "react";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { Xmark, InfoCircle, Printer, Calendar, User } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { BookingWithDetails } from "@/hooks/useBookings";
import { getHotelSettingsAction } from "@/actions/settings";
import { getExtraCharges } from "@/actions/charges";
import { recordPayment } from "@/actions/payments";

interface CheckOutProcessorProps {
  booking: BookingWithDetails | null;
  onClose: () => void;
  onCheckOut: (bookingId: string) => Promise<unknown>;
  isProcessing: boolean;
}

export function CheckOutProcessor({
  booking,
  onClose,
  onCheckOut,
  isProcessing,
}: CheckOutProcessorProps) {
  const [error, setError] = useState("");
  const [paymentAmount, setPaymentAmount] = useState<string | undefined>(undefined);
  const [paymentReference, setPaymentReference] = useState("");

  // Fetch extra incidental charges for the booking folio
  const { data: charges, isLoading: isLoadingCharges } = useQuery({
    queryKey: ["extraCharges", booking?.id],
    queryFn: async () => {
      if (!booking) return [];
      const res = await getExtraCharges(booking.id);
      if (res && "error" in res && res.error) {
        throw new Error(res.error.message);
      }
      return res.data || [];
    },
    enabled: !!booking,
  });

  // Fetch hotel settings
  const { data: settings } = useQuery({
    queryKey: ["hotelSettings"],
    queryFn: async () => {
      const res = await getHotelSettingsAction();
      if (res && "error" in res && res.error) {
        throw new Error(res.error.message);
      }

      const settingsMap: Record<string, string> = {};
      for (const row of res.data || []) {
        settingsMap[row.key] = row.value;
      }
      return settingsMap;
    },
  });

  const currencySymbol = settings?.currency_symbol || "Rp";
  const currencyLocale = settings?.currency_locale || "id-ID";
  const taxEnabled = settings?.tax_enabled !== "false";
  const taxName = settings?.tax_name || "PPN";
  const taxRate = settings?.tax_rate ? parseFloat(settings.tax_rate) : 11;

  // Early Departure and Late Checkout logic
  const now = new Date();
  const todayStr = format(now, "yyyy-MM-dd");
  const checkOutDateStr = booking ? format(new Date(booking.checkOutDate), "yyyy-MM-dd") : "";
  const isEarlyDeparture = todayStr < checkOutDateStr;

  const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
  const lateGrace = settings?.late_checkout_grace_cutoff || "13:00";
  const lateHalf = settings?.late_checkout_half_cutoff || "18:00";
  const basePrice = booking?.rooms?.room_types?.basePrice ? parseFloat(booking.rooms.room_types.basePrice) : 0;

  let pendingLateFeeMultiplier = 0;
  let pendingLateFeeMessage = "";
  if (booking && todayStr >= checkOutDateStr) {
    if (todayStr > checkOutDateStr) {
      pendingLateFeeMultiplier = 1.0;
      pendingLateFeeMessage = `Late Check-Out Fee (100% - Past Checkout Date)`;
    } else if (currentTime > lateHalf) {
      pendingLateFeeMultiplier = 1.0;
      pendingLateFeeMessage = `Late Check-Out Fee (100% - Past ${lateHalf})`;
    } else if (currentTime > lateGrace) {
      pendingLateFeeMultiplier = 0.5;
      pendingLateFeeMessage = `Late Check-Out Fee (50% - Past ${lateGrace})`;
    }
  }

  const pendingLateFeeAmount = basePrice * pendingLateFeeMultiplier;

  // Pricing calculations
  const roomPrice = booking ? parseFloat(booking.totalPrice) : 0;
  let incidentalsPrice = charges
    ? charges.reduce((acc, charge) => acc + parseFloat(charge.amount), 0)
    : 0;

  incidentalsPrice += pendingLateFeeAmount;

  const subtotal = roomPrice + incidentalsPrice;
  const tax = taxEnabled ? subtotal * (taxRate / 100) : 0;
  const grandTotal = subtotal + tax;

  const totalPaid = (booking?.paymentRecords || []).reduce(
    (sum, p) => (p.paymentType === "refund" ? sum - parseFloat(p.amount) : sum + parseFloat(p.amount)),
    0
  );
  const balanceDue = Math.max(0, grandTotal - totalPaid);

  if (!booking) return null;

  const handleCheckOutSubmit = async () => {
    setError("");
    try {
      // Only collect payment if balance is strictly greater than 0
      const finalPaymentAmount = paymentAmount ?? (balanceDue > 0 ? balanceDue.toString() : "0");
      const amountNum = parseFloat(finalPaymentAmount);

      if (balanceDue > 0) {
        if (!finalPaymentAmount || isNaN(amountNum) || amountNum <= 0) {
          setError("Please enter a valid payment amount to settle the balance.");
          return;
        }
        if (amountNum < balanceDue) {
          setError("Full balance must be paid before check-out.");
          return;
        }
        const res = await recordPayment({
          bookingId: booking.id,
          paymentType: "final_payment",
          amount: amountNum,
          referenceId: paymentReference.trim() || undefined,
        });
        if (res.error) {
          setError(res.error.message);
          return;
        }
      }

      await onCheckOut(booking.id);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred during check-out");
    }
  };





  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close check-out panel"
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-xs z-45 transition-opacity cursor-default"
      />

      {/* Slide-out Drawer */}
      <LazyMotion features={domAnimation}>
      <m.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
        className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-foreground border-l border-border/60 shadow-modal flex flex-col justify-between"
      >
        {/* Header */}
        <div className="p-6 border-b border-border/30 flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs uppercase tracking-widest text-primary font-bold">Folio checkout</span>
            <h3 className="font-display text-h2 text-secondary font-semibold">
              Guest Check-Out
            </h3>
          </div>
          <button type="button"
            onClick={onClose}
            className="p-1 rounded-full text-secondary hover:bg-surface/5 transition-colors cursor-pointer"
            aria-label="Close check-out panel"
          >
            <Xmark className="size-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          {/* Reservation Reference */}
          <div className="bg-surface/25 border border-border/40 p-4 rounded-card flex flex-col gap-1.5">
            <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Booking Ref</span>
            <span className="font-mono text-lg font-bold text-secondary">{booking.bookingRef}</span>
          </div>

          <GuestProfileSection booking={booking} />

          <StaySummarySection booking={booking} />

          <FolioChargeBreakdown
            isLoadingCharges={isLoadingCharges}
            roomPrice={roomPrice}
            charges={charges}
            incidentalsPrice={incidentalsPrice}
            pendingLateFeeAmount={pendingLateFeeAmount}
            pendingLateFeeMessage={pendingLateFeeMessage}
            subtotal={subtotal}
            taxEnabled={taxEnabled}
            taxName={taxName}
            taxRate={taxRate}
            tax={tax}
            grandTotal={grandTotal}
            totalPaid={totalPaid}
            balanceDue={balanceDue}
            currencySymbol={currencySymbol}
            currencyLocale={currencyLocale}
          />

          {/* Warnings (Early Departure / Late Checkout) */}
          <div className="px-6 mb-4">
            {isEarlyDeparture && (
              <div className="bg-warning/10 border border-warning/30 text-warning p-3 rounded-card text-xs font-semibold flex items-start gap-2">
                <InfoCircle className="size-4 shrink-0 mt-0.5" />
                <span>Early Departure: Guest will forfeit the remaining nights of their stay. No refund applies for unused nights.</span>
              </div>
            )}
            {!isEarlyDeparture && pendingLateFeeAmount > 0 && (
              <div className="bg-danger/10 border border-danger/30 text-danger p-3 rounded-card text-xs font-semibold flex items-center gap-2">
                <InfoCircle className="size-4 shrink-0" />
                {pendingLateFeeMessage} will be automatically added to the final invoice.
              </div>
            )}
          </div>

          {/* Inline Payment Form if Balance Due > 0 */}
          {!isLoadingCharges && balanceDue > 0 && (
            <div className="flex flex-col gap-3 border-t border-border/20 pt-6">
              <h4 className="text-xs uppercase tracking-widest text-muted font-bold border-b border-border/20 pb-2">
                Settle Balance
              </h4>
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="checkout-payment-amount" className="text-xs uppercase tracking-widest text-muted font-bold">Payment Amount ({currencySymbol})</label>
                  <input
                    id="checkout-payment-amount"
                    type="number"
                    value={paymentAmount ?? (balanceDue > 0 ? balanceDue.toString() : "")}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="checkout-payment-ref" className="text-xs uppercase tracking-widest text-muted font-bold">Reference ID</label>
                  <input
                    id="checkout-payment-ref"
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="e.g. TX-12345"
                    className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary"
                  />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-danger/10 border border-danger/30 text-danger p-3 rounded-card text-xs font-semibold flex items-center gap-2">
              <InfoCircle className="size-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="p-6 border-t border-border/30 bg-surface/10 flex flex-col gap-3">
          {/* Download Invoice Link */}
          <a
            href={`/api/invoices/${booking.bookingRef}?t=${Date.now()}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full"
            suppressHydrationWarning
          >
            <Button type="button" variant="outline" className="w-full flex items-center justify-center gap-2">
              <Printer className="size-4" /> Download PDF Invoice
            </Button>
          </a>

          <Button
            type="button"
            variant="default"
            disabled={isProcessing || isLoadingCharges}
            onClick={handleCheckOutSubmit}
            className="w-full"
          >
            {isProcessing ? "Processing..." : balanceDue > 0 ? "Pay & Confirm Check-Out" : "Confirm Guest Check-Out"}
          </Button>

          <Button type="button" variant="outline" onClick={onClose} className="w-full">
            Dismiss Folio
          </Button>
        </div>
      </m.div>
      </LazyMotion>
    </>
  );
}


function GuestProfileSection({ booking }: any) {
  return (
    <>
      {/* Guest details */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs uppercase tracking-widest text-muted font-bold border-b border-border/20 pb-2">
              Guest Profile
            </h4>
            <div className="flex items-start gap-3">
              <User className="size-5 text-primary shrink-0 mt-0.5" />
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-secondary">
                  {booking.guests?.firstName} {booking.guests?.lastName}
                </span>
                <span className="text-xs text-muted">Email: {booking.guests?.email}</span>
                <span className="text-xs text-muted">Phone: {booking.guests?.phone}</span>
              </div>
            </div>
          </div>
    </>
  );
}

function StaySummarySection({ booking }: any) {
  return (
    <>
      {/* Stay summary */}
          <div className="flex flex-col gap-3 border-t border-border/20 pt-6">
            <h4 className="text-xs uppercase tracking-widest text-muted font-bold border-b border-border/20 pb-2">
              Stay Summary
            </h4>
            <div className="flex items-start gap-3">
              <Calendar className="size-5 text-primary shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1.5 text-xs text-secondary font-medium">
                <span>Check-in: {format(new Date(booking.checkInDate), "do MMMM yyyy")}</span>
                <span>Check-out: {format(new Date(booking.checkOutDate), "do MMMM yyyy")}</span>
                <span className="text-muted">
                  Room Assigned: Room {booking.rooms?.roomNumber} ({booking.rooms?.room_types?.name})
                </span>
              </div>
            </div>
          </div>
    </>
  );
}

function FolioChargeBreakdown({
  isLoadingCharges,
  roomPrice,
  charges,
  incidentalsPrice,
  pendingLateFeeAmount,
  pendingLateFeeMessage,
  subtotal,
  taxEnabled,
  taxName,
  taxRate,
  tax,
  grandTotal,
  totalPaid,
  balanceDue,
  currencySymbol,
  currencyLocale,
}: any) {
  return (
    <div className="flex flex-col gap-3 border-t border-border/20 pt-6">
      <h4 className="text-xs uppercase tracking-widest text-muted font-bold border-b border-border/20 pb-2">
        Folio Charge Breakdown
      </h4>

      {isLoadingCharges ? (
        <div className="h-20 bg-surface/20 animate-pulse rounded-card" />
      ) : (
        <div className="flex flex-col gap-2.5 text-sm">
          {/* Stay charges */}
          <div className="flex justify-between">
            <span className="text-muted">Room Stay Charge</span>
            <span className="font-semibold text-secondary">
              {currencySymbol} {roomPrice.toLocaleString(currencyLocale)}
            </span>
          </div>

          {/* Incidental charges */}
          {charges && charges.length > 0 ? (
            <div className="flex flex-col gap-1.5 border-t border-border/10 pt-2.5 mt-1">
              <span className="text-[10px] uppercase font-bold text-muted tracking-wider">
                Incidentals & Services
              </span>
              {charges.map((charge: any) => (
                <div key={charge.id} className="flex justify-between text-xs pl-2">
                  <span className="text-muted truncate max-w-[200px]">
                    {charge.chargeType} ({charge.description || "No description"})
                  </span>
                  <span className="font-medium text-secondary">
                    {currencySymbol} {parseFloat(charge.amount).toLocaleString(currencyLocale)}
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex justify-between items-center text-sm font-medium pt-2 border-t border-border/10 mt-2">
            <span className="text-muted">Incidentals & Extras Total</span>
            <span className="text-secondary">
              {currencySymbol} {incidentalsPrice.toLocaleString(currencyLocale)}
            </span>
          </div>
          
          {pendingLateFeeAmount > 0 && (
            <div className="flex justify-between items-center text-xs text-danger/90 pl-2">
              <span>↳ {pendingLateFeeMessage}</span>
              <span>{currencySymbol} {pendingLateFeeAmount.toLocaleString(currencyLocale)}</span>
            </div>
          )}

          {/* Totals */}
          <div className="flex justify-between border-t border-border/20 pt-2.5 mt-2">
            <span className="text-muted">Subtotal</span>
            <span className="font-semibold text-secondary">
              {currencySymbol} {subtotal.toLocaleString(currencyLocale)}
            </span>
          </div>

          {taxEnabled && (
            <div className="flex justify-between text-xs text-muted">
              <span>{taxName} ({taxRate}% Tax)</span>
              <span className="font-medium text-secondary">
                {currencySymbol} {tax.toLocaleString(currencyLocale)}
              </span>
            </div>
          )}

          <div className="flex justify-between text-base font-bold text-secondary border-t border-border/40 pt-3 mt-1">
            <span>Grand Total</span>
            <span className="text-primary font-display text-h3">
              {currencySymbol} {grandTotal.toLocaleString(currencyLocale)}
            </span>
          </div>

          <div className="flex justify-between text-sm mt-2">
            <span className="text-muted">Total Paid</span>
            <span className="font-semibold text-success">
              {currencySymbol} {totalPaid.toLocaleString(currencyLocale)}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold text-danger border-t border-border/40 pt-2 mt-1">
            <span>Balance Due</span>
            <span>
              {currencySymbol} {balanceDue.toLocaleString(currencyLocale)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}