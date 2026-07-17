"use client";

import { useState } from "react";
import { InfoCircle, CheckCircle } from "iconoir-react";
import { Button } from "@/components/ui/button";

interface HousekeepingRoomCardProps {
  room: {
    id: string;
    roomNumber: string;
    floor: number;
    notes: string | null;
    roomType: {
      name: string;
    } | null;
  };
  hasIncomingToday: boolean;
  onMarkAvailable: (roomId: string) => Promise<{ error?: { message?: string } | null } | void>;
}

export function HousekeepingRoomCard({
  room,
  hasIncomingToday,
  onMarkAvailable,
}: HousekeepingRoomCardProps) {
  const [error, setError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleClean = async () => {
    setError("");
    setSuccess(false);
    setIsProcessing(true);

    try {
      const res = await onMarkAvailable(room.id);
      if (res && res.error) {
        setError(res.error.message || "Failed to update room status");
      } else {
        setSuccess(true);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div data-testid="room-card" className="bg-foreground border border-border/60 p-5 rounded-card flex flex-col justify-between gap-4 shadow-card min-h-[160px]">
      <div className="flex flex-col gap-1.5">
        {/* Room Header */}
        <div className="flex items-center justify-between">
          <span className="font-mono text-lg font-bold text-secondary">
            Room {room.roomNumber}
          </span>
          <div className="flex items-center gap-2">
            <span
              data-testid="room-status-badge"
              className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border text-danger border-danger/20 bg-[#F9EBEB]"
            >
              Dirty
            </span>
            <span className="text-[10px] text-muted uppercase font-bold tracking-wider">
              Floor {room.floor}
            </span>
          </div>
        </div>

        {/* Room Type */}
        <span className="text-xs text-primary font-bold uppercase tracking-wide">
          {room.roomType?.name || "N/A"}
        </span>

        {/* Priority Indicator for today's check-in */}
        {hasIncomingToday && (
          <div className="inline-flex items-center gap-1.5 self-start text-[10px] uppercase font-bold text-warning bg-warning/10 border border-warning/20 px-2 py-0.5 rounded-badge tracking-wider mt-1">
            <InfoCircle className="size-3" /> Priority Clean (Incoming Guest Today)
          </div>
        )}

        {/* Notes */}
        {room.notes && (
          <p className="text-xs text-muted mt-1 italic border-l-2 border-border/40 pl-2">
            Notes: {room.notes}
          </p>
        )}
      </div>

      {/* Action CTA */}
      <div className="flex flex-col gap-2">
        {error && (
          <div className="bg-danger/10 border border-danger/30 text-danger p-2.5 rounded-card text-[11px] font-semibold flex items-center gap-1.5">
            <InfoCircle className="size-3.5 shrink-0" />
            {error}
          </div>
        )}

        {success ? (
          <div className="bg-success/10 border border-success/30 text-success p-2.5 rounded-card text-[11px] font-semibold flex items-center justify-center gap-1.5">
            <CheckCircle className="size-3.5 shrink-0" /> Ready for Check-in!
          </div>
        ) : (
          <Button
            type="button"
            data-testid="btn-mark-clean"
            variant="default"
            disabled={isProcessing}
            onClick={handleClean}
            className="w-full h-11 text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            {isProcessing ? "Updating Status..." : "Mark Room Clean & Ready"}
          </Button>
        )}
      </div>
    </div>
  );
}
