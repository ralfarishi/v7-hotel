"use client";

import { useState } from "react";
import { format } from "date-fns";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { Xmark, Calendar, User, InfoCircle, WarningTriangle } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { BookingWithDetails } from "@/hooks/useBookings";
import { useQuery } from "@tanstack/react-query";
import { getHotelSettingsAction } from "@/actions/settings";

interface CheckInEngineProps {
  booking: BookingWithDetails | null;
  onClose: () => void;
  onCheckIn: (bookingId: string) => Promise<unknown>;
  isProcessing: boolean;
}

export function CheckInEngine({
  booking,
  onClose,
  onCheckIn,
  isProcessing,
}: CheckInEngineProps) {
  const [error, setError] = useState("");

  const { data: settings } = useQuery({
    queryKey: ["hotelSettingsRows"],
    queryFn: async () => {
      const res = await getHotelSettingsAction();
      if (res && "error" in res && res.error) throw new Error(res.error.message);
      return res.data || [];
    },
  });

  if (!booking) return null;

  const getValue = (key: string) => settings?.find((s) => s.key === key)?.value || "";
  const timeStandardCheckin = getValue("time_standard_checkin") || "14:00";
  const earlyCheckinFullCutoff = getValue("early_checkin_full_cutoff") || "08:00";
  const earlyCheckinHalfCutoff = getValue("early_checkin_half_cutoff") || "12:00";

  // Calculate if Early Check-In applies
  const now = new Date();
  const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
  
  let earlyCheckInWarning = "";
  if (currentTime < earlyCheckinFullCutoff) {
    earlyCheckInWarning = `Early Check-In: 100% night fee applies (Before ${earlyCheckinFullCutoff}).`;
  } else if (currentTime < earlyCheckinHalfCutoff) {
    earlyCheckInWarning = `Early Check-In: 50% half-day fee applies (Before ${earlyCheckinHalfCutoff}).`;
  } else if (currentTime < timeStandardCheckin) {
    earlyCheckInWarning = `Early Check-In: Subject to availability (Before standard ${timeStandardCheckin}). No extra fee.`;
  }

  const isRoomDirty = booking.rooms?.status === "dirty";

  const handleCheckInSubmit = async () => {
    setError("");
    try {
      await onCheckIn(booking.id);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred during check-in");
    }
  };

  const taxEnabled = getValue("tax_enabled") !== "false";
  const taxName = getValue("tax_name") || "Tax";
  const taxRate = parseFloat(getValue("tax_rate") || "0");
  
  const subtotal = parseFloat(booking.totalPrice) || 0;
  const totalTax = taxEnabled ? subtotal * (taxRate / 100) : 0;
  const grandTotal = subtotal + totalTax;
  const deposit = parseFloat(booking.depositAmount || "0");
  const balance = grandTotal - deposit;

  const fmtSubtotal = subtotal.toLocaleString("id-ID");
  const fmtTax = totalTax.toLocaleString("id-ID");
  const fmtGrandTotal = grandTotal.toLocaleString("id-ID");
  const fmtDeposit = deposit.toLocaleString("id-ID");
  const fmtBalance = balance.toLocaleString("id-ID");

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close check-in panel"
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
            <span className="text-xs uppercase tracking-widest text-primary font-bold">Check-Infolia</span>
            <h3 className="font-display text-h2 text-secondary font-semibold">
              Guest Check-In
            </h3>
          </div>
          <button type="button"
            onClick={onClose}
            className="p-1 rounded-full text-secondary hover:bg-surface/5 transition-colors cursor-pointer"
            aria-label="Close check-in panel"
          >
            <Xmark className="size-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          {/* Reservation Header */}
          <div className="bg-surface/25 border border-border/40 p-4 rounded-card flex flex-col gap-1.5">
            <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Booking Ref</span>
            <span className="font-mono text-lg font-bold text-secondary">{booking.bookingRef}</span>
          </div>

          {/* Guest Profile Section */}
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

          {/* Stay Parameters Section */}
          <div className="flex flex-col gap-3 border-t border-border/20 pt-6">
            <h4 className="text-xs uppercase tracking-widest text-muted font-bold border-b border-border/20 pb-2">
              Stay Details
            </h4>
            <div className="flex items-start gap-3">
              <Calendar className="size-5 text-primary shrink-0 mt-0.5" />
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-secondary">
                  Check-in: {format(new Date(booking.checkInDate), "do MMMM yyyy")}
                </span>
                <span className="text-xs font-semibold text-secondary">
                  Check-out: {format(new Date(booking.checkOutDate), "do MMMM yyyy")}
                </span>
                <span className="text-xs text-muted font-medium">
                  Room Assigned: Room {booking.rooms?.roomNumber} ({booking.rooms?.room_types?.name})
                </span>
              </div>
            </div>
          </div>

          {/* Billing & Settlement */}
          <div className="flex flex-col gap-3 border-t border-border/20 pt-6">
            <h4 className="text-xs uppercase tracking-widest text-muted font-bold border-b border-border/20 pb-2">
              Settlement Status
            </h4>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted">Subtotal (Room Rate)</span>
              <span className="font-semibold text-secondary">Rp {fmtSubtotal}</span>
            </div>
            {taxEnabled && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted">{taxName} ({taxRate}%)</span>
                <span className="font-semibold text-secondary">Rp {fmtTax}</span>
              </div>
            )}
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted font-bold text-secondary">Total Folio Cost</span>
              <span className="font-bold text-secondary">Rp {fmtGrandTotal}</span>
            </div>
            <div className="flex justify-between items-center text-sm border-t border-border/10 pt-2">
              <span className="text-muted">Deposit Paid</span>
              <span className="font-semibold text-secondary">Rp {fmtDeposit}</span>
            </div>
            <div className="flex justify-between items-center text-sm border-b border-border/10 pb-2">
              <span className="text-muted font-bold text-secondary">Outstanding Balance</span>
              <span className="font-bold text-secondary">Rp {fmtBalance}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted">Payment status</span>
              <span className="text-xs uppercase font-bold text-accent tracking-wider">
                {booking.paymentStatus}
              </span>
            </div>
          </div>

          {isRoomDirty && (
            <div className="bg-danger/10 border border-danger/30 text-danger p-3 rounded-card text-xs font-semibold flex items-start gap-2 mt-2">
              <WarningTriangle className="size-4 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <span>Room is currently Dirty.</span>
                <span className="font-normal opacity-90">Please wait for housekeeping to clean and mark the room as available before checking in the guest.</span>
              </div>
            </div>
          )}

          {!isRoomDirty && earlyCheckInWarning && (
            <div className="bg-warning/10 border border-warning/30 text-warning p-3 rounded-card text-xs font-semibold flex items-center gap-2 mt-2">
              <WarningTriangle className="size-4 shrink-0" />
              {earlyCheckInWarning}
            </div>
          )}

          {error && (
            <div className="bg-danger/10 border border-danger/30 text-danger p-3 rounded-card text-xs font-semibold flex items-center gap-2 mt-2">
              <InfoCircle className="size-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="p-6 border-t border-border/30 bg-surface/10 flex flex-col gap-3">
          <Button
            type="button"
            variant="default"
            disabled={isProcessing || isRoomDirty}
            onClick={handleCheckInSubmit}
            className="w-full"
          >
            {isProcessing ? "Processing..." : "Confirm Guest Check-In"}
          </Button>
          <Button type="button" variant="outline" onClick={onClose} className="w-full">
            Cancel
          </Button>
        </div>
      </m.div>
      </LazyMotion>
    </>
  );
}
