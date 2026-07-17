"use client";

import { Calendar } from "iconoir-react";
import { format } from "date-fns";

type StayDetailsCardProps = {
  roomNumber?: string;
  roomTypeName?: string;
  checkInDate: Date | string;
  checkOutDate: Date | string;
  actualCheckIn: Date | string | null;
  actualCheckOut: Date | string | null;
};

export function StayDetailsCard({
  roomNumber,
  roomTypeName,
  checkInDate,
  checkOutDate,
  actualCheckIn,
  actualCheckOut,
}: StayDetailsCardProps) {
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);

  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b border-border/20 pb-2">
        <Calendar className="size-5 text-primary" />
        <h3 className="text-xs uppercase tracking-widest text-primary font-bold">
          Stay Details
        </h3>
      </div>
      <div className="flex flex-col gap-3 text-xs text-secondary font-medium">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Room Assigned</span>
          <span className="text-sm font-bold font-mono">
            Room {roomNumber || "N/A"} ({roomTypeName || "N/A"})
          </span>
        </div>
        <div className="flex justify-between">
          <span>Check-In:</span>
          <span className="font-semibold">{format(checkIn, "do MMMM yyyy")}</span>
        </div>
        <div className="flex justify-between">
          <span>Check-Out:</span>
          <span className="font-semibold">{format(checkOut, "do MMMM yyyy")}</span>
        </div>
        <div className="flex justify-between border-t border-border/10 pt-2.5">
          <span>Actual Check-In:</span>
          <span className="font-semibold text-muted">
            {actualCheckIn ? format(new Date(actualCheckIn), "MMM d, yyyy HH:mm") : "-"}
          </span>
        </div>
        <div className="flex justify-between">
          <span>Actual Check-Out:</span>
          <span className="font-semibold text-muted">
            {actualCheckOut ? format(new Date(actualCheckOut), "MMM d, yyyy HH:mm") : "-"}
          </span>
        </div>
      </div>
    </div>
  );
}
