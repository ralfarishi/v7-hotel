"use client";

import { useRouter } from "next/navigation";
import { Activity, RefreshDouble } from "iconoir-react";

import { Button } from "@/components/ui/button";
import { HousekeepingRoomCard } from "./HousekeepingRoomCard";
import { updateRoomStatus } from "@/actions/rooms";

type HousekeepingClientProps = {
  rooms: Array<{
    id: string;
    roomNumber: string;
    floor: number;
    notes: string | null;
    roomType: {
      name: string;
    } | null;
  }>;
  incomingRoomIds: string[];
};

export function HousekeepingClient({ rooms, incomingRoomIds }: HousekeepingClientProps) {
  const router = useRouter();
  const incomingSet = new Set(incomingRoomIds);

  const handleMarkAvailable = async (roomId: string) => {
    const res = await updateRoomStatus({ roomId, status: "available" });
    if (!res.error) {
      // Refresh RSC page data
      router.refresh();
    }
    return res;
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/20 pb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 border border-border/50 rounded-full text-secondary">
            <Activity className="size-5 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-widest text-muted font-bold">Housekeeping</span>
            <h1 className="font-display text-h2 text-secondary font-semibold">
              Cleaning Queue
            </h1>
          </div>
        </div>

        <Button
          variant="outline"
          size="xs"
          onClick={() => router.refresh()}
          className="flex items-center gap-1 h-9"
        >
          <RefreshDouble className="size-4" /> Refresh
        </Button>
      </div>

      {/* Queue Info */}
      <div className="bg-surface/20 border border-border/40 p-4 rounded-card text-xs text-secondary font-semibold">
        Active Queue size: {rooms.length} dirty {rooms.length === 1 ? "room" : "rooms"} currently requiring cleaning.
      </div>

      {/* Room list */}
      {rooms.length === 0 ? (
        <div className="text-center p-16 bg-foreground border border-border/40 rounded-card text-muted text-sm font-medium">
          All rooms clean and active. Cleaning queue is empty!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {rooms.map((room) => (
            <HousekeepingRoomCard
              key={room.id}
              room={room}
              hasIncomingToday={incomingSet.has(room.id)}
              onMarkAvailable={handleMarkAvailable}
            />
          ))}
        </div>
      )}
    </div>
  );
}
