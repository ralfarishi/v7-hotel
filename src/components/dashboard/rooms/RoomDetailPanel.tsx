"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Xmark, User, Calendar, InfoCircle } from "iconoir-react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { Button } from "@/components/ui/button";
import { RoomWithRoomType } from "@/hooks/useRooms";
import { BookingWithDetails } from "@/hooks/useBookings";

const STATUS_COLORS: Record<string, string> = {
  available: "text-success bg-[#EBF3EE] border-[#4A7C59]/20",
  reserved: "text-warning bg-[#FDF3E3] border-[#C9882A]/20",
  occupied: "text-info bg-[#E8F0F9] border-[#3A6EA5]/20",
  dirty: "text-danger bg-[#F9EBEB] border-[#B94040]/20",
};

interface RoomDetailPanelProps {
  room: RoomWithRoomType | null;
  activeBooking: BookingWithDetails | null;
  onClose: () => void;
  onUpdateStatus: (status: "available" | "reserved" | "occupied" | "dirty") => Promise<unknown>;
  isUpdating: boolean;
  userRole: "admin" | "receptionist" | "housekeeping";
}

export function RoomDetailPanel({
  room,
  activeBooking,
  onClose,
  onUpdateStatus,
  isUpdating,
  userRole,
}: RoomDetailPanelProps) {
  const [statusError, setStatusError] = useState("");

  if (!room) return null;

  const handleStatusChange = async (newStatus: "available" | "reserved" | "occupied" | "dirty") => {
    setStatusError("");
    try {
      await onUpdateStatus(newStatus);
    } catch (err: unknown) {
      setStatusError(err instanceof Error ? err.message : "Failed to update room status");
    }
  };

  // statusColors is defined at module scope above (STATUS_COLORS) to avoid per-render allocation

  // Determine which status transitions are allowed based on roles
  const canUpdateTo = (targetStatus: typeof room.status) => {
    if (room.status === targetStatus) return false;
    if (userRole === "admin" || userRole === "receptionist") return true;
    if (userRole === "housekeeping") {
      // Housekeeping can only do dirty -> available
      return room.status === "dirty" && targetStatus === "available";
    }
    return false;
  };

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close room details"
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 transition-opacity cursor-default"
      />

      {/* Drawer Panel */}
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
            <span className="text-xs uppercase tracking-widest text-muted font-bold">Room Detail</span>
            <h3 className="font-display text-h2 text-secondary font-semibold">
              Room {room.roomNumber}
            </h3>
          </div>
          <button type="button"
            onClick={onClose}
            className="p-1 rounded-full text-secondary hover:bg-surface/5 transition-colors cursor-pointer"
            aria-label="Close panel"
          >
            <Xmark className="size-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="border border-border/40 p-4 rounded-card bg-surface/10 flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-muted tracking-wider">Floor</span>
              <span className="text-sm font-semibold text-secondary">{room.floor}</span>
            </div>
            <div className="border border-border/40 p-4 rounded-card bg-surface/10 flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-muted tracking-wider">Type</span>
              <span className="text-sm font-semibold text-secondary truncate">
                {room.room_types?.name || "N/A"}
              </span>
            </div>
          </div>

          {/* Current Status */}
          <div className="flex flex-col gap-2.5">
            <span className="text-xs uppercase tracking-widest text-muted font-bold">Current Status</span>
            <div className="flex items-center gap-3">
              <span
                className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-badge border ${
                  STATUS_COLORS[room.status]
                }`}
              >
                {room.status}
              </span>
              {room.notes && (
                <span className="text-xs text-muted font-medium truncate max-w-[200px]">
                  ({room.notes})
                </span>
              )}
            </div>
          </div>

          {/* Status Actions */}
          <div className="flex flex-col gap-2.5 border-t border-border/20 pt-6">
            <span className="text-xs uppercase tracking-widest text-muted font-bold">Update Status</span>
            <div className="grid grid-cols-2 gap-3">
              {(["available", "reserved", "occupied", "dirty"] as const).map((status) => {
                const allowed = canUpdateTo(status);
                return (
                  <Button
                    key={status}
                    type="button"
                    variant={room.status === status ? "default" : "outline"}
                    size="xs"
                    disabled={!allowed || isUpdating}
                    onClick={() => handleStatusChange(status)}
                    className="h-9 font-bold tracking-widest text-[10px]"
                  >
                    {status}
                  </Button>
                );
              })}
            </div>
            {statusError && (
              <span className="text-xs text-danger font-semibold uppercase tracking-wider mt-1">
                {statusError}
              </span>
            )}
          </div>

          {/* Active Booking Segment */}
          <div className="flex flex-col gap-4 border-t border-border/20 pt-6">
            <h4 className="text-xs uppercase tracking-widest text-muted font-bold">Active Stay Details</h4>
            
            {activeBooking ? (
              <div className="border border-border/50 rounded-card p-4 flex flex-col gap-4 bg-surface/10">
                <div className="flex items-start gap-3">
                  <User className="size-5 text-primary shrink-0 mt-0.5" />
                  <div className="flex flex-col">
                    <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Primary Guest</span>
                    <span className="text-sm font-semibold text-secondary">
                      {activeBooking.guests?.firstName} {activeBooking.guests?.lastName}
                    </span>
                    <span className="text-xs text-muted">{activeBooking.guests?.email}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="size-5 text-primary shrink-0 mt-0.5" />
                  <div className="flex flex-col">
                    <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Duration of Stay</span>
                    <span className="text-xs font-semibold text-secondary">
                      {format(new Date(activeBooking.checkInDate), "MMM d, yyyy")} to{" "}
                      {format(new Date(activeBooking.checkOutDate), "MMM d, yyyy")}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-border/20 pt-3">
                  <InfoCircle className="size-5 text-primary shrink-0 mt-0.5" />
                  <div className="flex flex-col">
                    <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Booking Ref</span>
                    <span className="text-xs font-mono font-bold text-secondary">
                      {activeBooking.bookingRef}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end border-t border-border/20 pt-3">
                  <Link href={`/dashboard/bookings/${activeBooking.bookingRef}`} className="w-full">
                    <Button variant="outline" size="sm" className="w-full">
                      View Folio & Billing
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted font-medium italic">
                No active guest stay or confirmed reservation assigned to this room currently.
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-border/30 bg-surface/10">
          <Button type="button" variant="outline" onClick={onClose} className="w-full">
            Dismiss Details
          </Button>
        </div>
      </m.div>
      </LazyMotion>
    </>
  );
}
