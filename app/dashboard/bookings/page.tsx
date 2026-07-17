"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence } from "framer-motion";
import { UserPlus, RefreshDouble } from "iconoir-react";

import { Button } from "@/components/ui/button";
import { useBookings, BookingWithDetails } from "@/hooks/useBookings";
import { useRooms } from "@/hooks/useRooms";
import { BookingsTable } from "@/components/dashboard/bookings/BookingsTable";
import { PendingBookingQueue } from "@/components/dashboard/bookings/PendingBookingQueue";
import { CheckInEngine } from "@/components/dashboard/check-in/CheckInEngine";
import { CheckOutProcessor } from "@/components/dashboard/check-out/CheckOutProcessor";
import { WalkInFlow } from "@/components/dashboard/walk-in/WalkInFlow";
import { getCurrentProfile } from "@/actions/employees";

export default function BookingsPage() {
  const router = useRouter();

  // 1. Fetch current user role on client side to gate housekeeping using Server Action
  const { data: profile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await getCurrentProfile();
      if ("error" in res && res.error) {
        throw new Error(res.error.message);
      }
      return res.data;
    },
  });

  const {
    bookings,
    isLoadingBookings,
    refetchBookings,
    confirmBooking,
    rejectBooking,
    checkInBooking,
    checkOutBooking,
    createWalkInBooking,
    isConfirming,
    isRejecting,
    isCheckingIn,
    isCheckingOut,
    isCreatingWalkIn,
  } = useBookings();

  const { rooms, roomTypes } = useRooms();

  const [activeCheckIn, setActiveCheckIn] = useState<BookingWithDetails | null>(null);
  const [activeCheckOut, setActiveCheckOut] = useState<BookingWithDetails | null>(null);
  const [isWalkInOpen, setIsWalkInOpen] = useState(false);
  const [viewTab, setViewTab] = useState<"active" | "history">("active");

  if (profile?.role === "housekeeping") {
    router.replace("/dashboard/housekeeping");
    return null;
  }

  if (isLoadingProfile) {
    return null;
  }

  const isMutating =
    isConfirming ||
    isRejecting ||
    isCheckingIn ||
    isCheckingOut ||
    isCreatingWalkIn;

  const isPageLoading = isLoadingBookings;

  const activeBookings = bookings.filter((b) => ["pending", "confirmed", "checked_in"].includes(b.status));
  const historyBookings = bookings.filter((b) => ["checked_out", "cancelled"].includes(b.status));
  const displayedBookings = viewTab === "active" ? activeBookings : historyBookings;
  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/20 pb-6">
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-widest text-muted font-bold">Reservations</span>
          <h1 className="font-display text-h1 text-secondary font-semibold">
            Bookings Queue
          </h1>
        </div>

        {/* Action Toggles */}
        <div className="flex items-center gap-3 self-stretch sm:self-auto">
          <Button
            variant="outline"
            size="xs"
            onClick={() => refetchBookings()}
            className="flex items-center gap-1.5 h-9"
          >
            <RefreshDouble className="size-4" /> Refresh
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={() => setIsWalkInOpen(true)}
            className="flex items-center gap-1.5 h-9"
          >
            <UserPlus className="size-4" /> New Walk-In
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-border/20">
        <button
          type="button"
          className={`pb-3 text-sm font-semibold transition-colors border-b-2 ${
            viewTab === "active" ? "border-primary text-primary" : "border-transparent text-muted hover:text-secondary"
          }`}
          onClick={() => setViewTab("active")}
        >
          Active Bookings
        </button>
        <button
          type="button"
          className={`pb-3 text-sm font-semibold transition-colors border-b-2 ${
            viewTab === "history" ? "border-primary text-primary" : "border-transparent text-muted hover:text-secondary"
          }`}
          onClick={() => setViewTab("history")}
        >
          History
        </button>
      </div>

      {/* Pending Confirmation Queue (Zeigarnik/Hick's Law) */}
      {viewTab === "active" && (
        <PendingBookingQueue
          bookings={bookings}
          onConfirm={confirmBooking}
          onReject={rejectBooking}
          isProcessing={isMutating}
        />
      )}

      {/* Bookings List Table */}
      {isPageLoading ? (
        <div className="h-64 bg-foreground border border-border/30 rounded-card animate-pulse" />
      ) : displayedBookings.length === 0 ? (
        <div className="text-center p-16 bg-foreground border border-border/40 rounded-card text-muted text-sm font-medium">
          No booking records found for this view.
        </div>
      ) : (
        <BookingsTable
          bookings={displayedBookings}
          onOpenCheckIn={setActiveCheckIn}
          onOpenCheckOut={setActiveCheckOut}
        />
      )}

      {/* Check-In Engine Drawer Overlay */}
      <AnimatePresence>
        {activeCheckIn && (
          <CheckInEngine
            booking={activeCheckIn}
            onClose={() => setActiveCheckIn(null)}
            onCheckIn={checkInBooking}
            isProcessing={isCheckingIn}
          />
        )}
      </AnimatePresence>

      {/* Check-Out Processor Drawer Overlay */}
      <AnimatePresence>
        {activeCheckOut && (
          <CheckOutProcessor
            booking={activeCheckOut}
            onClose={() => setActiveCheckOut(null)}
            onCheckOut={checkOutBooking}
            isProcessing={isCheckingOut}
          />
        )}
      </AnimatePresence>

      {/* Walk-In Form Dialog Overlay */}
      <AnimatePresence>
        {isWalkInOpen && (
          <WalkInFlow
            rooms={rooms}
            roomTypes={roomTypes}
            onClose={() => setIsWalkInOpen(false)}
            onCreateWalkIn={createWalkInBooking}
            isProcessing={isCreatingWalkIn}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
