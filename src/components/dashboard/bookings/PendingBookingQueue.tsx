"use client";

import { useState } from "react";
import { Xmark } from "iconoir-react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { getHotelSettingsAction } from "@/actions/settings";
import { BookingWithDetails } from "@/hooks/useBookings";

interface PendingBookingQueueProps {
  bookings: BookingWithDetails[];
  onConfirm: (bookingId: string) => Promise<unknown>;
  onReject: (input: { bookingId: string; reason: string }) => Promise<unknown>;
  isProcessing: boolean;
}

export function PendingBookingQueue({
  bookings,
  onConfirm,
  onReject,
  isProcessing,
}: PendingBookingQueueProps) {
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [error, setError] = useState("");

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

  const pendingBookings = bookings.filter((b) => b.status === "pending");

  const handleConfirm = async (id: string) => {
    setError("");
    try {
      await onConfirm(id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to confirm reservation");
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!rejectingId || !rejectionReason.trim()) return;

    try {
      await onReject({ bookingId: rejectingId, reason: rejectionReason });
      setRejectingId(null);
      setRejectionReason("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to reject reservation");
    }
  };

  if (pendingBookings.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4 bg-foreground border border-warning/30 p-6 rounded-card shadow-card">
      <div className="flex items-center gap-2 border-b border-border/20 pb-3">
        <div className="size-2 rounded-full bg-warning animate-pulse" />
        <h3 className="text-xs uppercase tracking-widest text-warning font-bold">
          Pending Confirmation Queue ({pendingBookings.length})
        </h3>
      </div>

      {error && (
        <span className="text-xs text-danger font-semibold uppercase tracking-wider">
          {error}
        </span>
      )}

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-1">
        {pendingBookings.map((booking) => (
          <div
            key={booking.id}
            className="border border-border/50 rounded-card p-4 flex flex-col justify-between gap-4 bg-background hover:shadow-card transition-all"
          >
            {/* Header info */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center">
                <span className="font-mono text-xs font-bold text-secondary">
                  {booking.bookingRef}
                </span>
                <span className="text-[10px] text-muted font-bold uppercase tracking-wider">
                  {booking.source}
                </span>
              </div>
              <span className="text-sm font-semibold text-secondary">
                {booking.guests?.firstName} {booking.guests?.lastName}
              </span>
              {/* Guest contact info */}
              <div className="text-xs text-muted flex flex-col gap-0.5">
                <span>{booking.guests?.email}</span>
                <span>{booking.guests?.phone}</span>
              </div>
              <span className="text-xs text-muted">
                {booking.rooms?.room_types?.name} • Room {booking.rooms?.roomNumber} (Floor {booking.rooms?.floor})
              </span>
              <span className="text-[10px] font-semibold text-secondary mt-1">
                Stay: {format(new Date(booking.checkInDate), "do MMMM yyyy")} to{" "}
                {format(new Date(booking.checkOutDate), "do MMMM yyyy")}
              </span>
              {/* Price Breakdown */}
              <div className="flex flex-col gap-1 mt-1 pt-1.5 border-t border-border/20 text-[10px]">
                <div className="flex justify-between items-center text-muted font-semibold">
                  <span>Subtotal</span>
                  <span className="font-mono text-secondary">
                    {currencySymbol} {parseFloat(booking.totalPrice).toLocaleString(currencyLocale)}
                  </span>
                </div>
                {taxEnabled && (
                  <div className="flex justify-between items-center text-muted font-semibold">
                    <span>{taxName} ({taxRate}%)</span>
                    <span className="font-mono text-secondary">
                      {currencySymbol} {(parseFloat(booking.totalPrice) * (taxRate / 100)).toLocaleString(currencyLocale)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center border-t border-border/10 pt-1 font-bold">
                  <span className="text-secondary">Grand Total</span>
                  <span className="font-mono text-primary">
                    {currencySymbol} {(parseFloat(booking.totalPrice) * (taxEnabled ? 1 + taxRate / 100 : 1)).toLocaleString(currencyLocale)}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 border-t border-border/20 pt-3">
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={isProcessing}
                onClick={() => setRejectingId(booking.id)}
                className="h-8 border-danger/30 hover:bg-danger/5 hover:text-danger text-muted font-bold text-[10px] tracking-wider"
              >
                Reject
              </Button>
              <Button
                type="button"
                variant="default"
                size="xs"
                disabled={isProcessing}
                onClick={() => handleConfirm(booking.id)}
                className="h-8 font-bold text-[10px] tracking-wider"
              >
                Confirm
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Rejection Modal Dialog */}
      {rejectingId && (
        <>
          <button
            type="button"
            aria-label="Close rejection dialog"
            onClick={() => setRejectingId(null)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 transition-opacity cursor-default"
          />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-foreground border border-border/70 rounded-card shadow-modal p-6 flex flex-col gap-6">
            <div className="flex justify-between items-center border-b border-border/20 pb-3">
              <h4 className="font-display text-h3 text-secondary font-semibold">
                Reject Reservation
              </h4>
              <button type="button"
                onClick={() => setRejectingId(null)}
                className="p-1 rounded-full text-secondary hover:bg-surface/5 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <Xmark className="size-5" />
              </button>
            </div>

            <form onSubmit={handleRejectSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="field-4f8b8x" className="text-xs uppercase tracking-widest text-muted font-bold">
                  Reason for Rejection
                </label>
                <textarea id="field-4f8b8x"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full bg-background border border-border/70 rounded-input px-3 py-2.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary min-h-[80px]"
                  placeholder="Enter rejection reason to send to the guest..."
                  required
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-border/20 pt-4 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setRejectingId(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="default"
                  size="sm"
                  disabled={isProcessing || !rejectionReason.trim()}
                >
                  Confirm Reject
                </Button>
              </div>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
