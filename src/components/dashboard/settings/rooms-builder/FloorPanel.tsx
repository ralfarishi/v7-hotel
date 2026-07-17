"use client";

import { Trash } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { RoomStatusCard } from "./RoomStatusCard";
import type { RoomRow } from "./types";

type FloorPanelProps = {
  floorNum: number;
  rooms: any[];
  clearingFloor: number | null;
  isSubmitting: boolean;
  deletingRoomId: string | null;
  onClearRequest: (f: number) => void;
  onClearConfirm: (f: number) => void;
  onClearCancel: () => void;
  onDeleteRequest: (id: string) => void;
  onDeleteConfirm: (id: string) => void;
  onDeleteCancel: () => void;
  onToggleExclude?: (roomNumber: string) => void;
  onCycleRoomType?: (roomNumber: string) => void;
};

export function FloorPanel({
  floorNum,
  rooms,
  clearingFloor,
  isSubmitting,
  deletingRoomId,
  onClearRequest,
  onClearConfirm,
  onClearCancel,
  onDeleteRequest,
  onDeleteConfirm,
  onDeleteCancel,
  onToggleExclude,
  onCycleRoomType,
}: FloorPanelProps) {
  const sortedRooms = rooms.toSorted((a, b) =>
    a.roomNumber.localeCompare(b.roomNumber)
  );
  const isClearing = clearingFloor === floorNum;

  return (
    <div className="bg-foreground border border-border/60 rounded-card shadow-card p-5 flex flex-col gap-4">
      {/* Floor heading & Clear Floor control */}
      <div className="flex items-center justify-between border-b border-border/10 pb-3">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-h3 text-secondary font-bold">
            Floor {floorNum}
          </span>
          <span className="text-xs text-muted">
            ({sortedRooms.length} room{sortedRooms.length === 1 ? "" : "s"})
          </span>
        </div>

        {!isClearing ? (
          <Button
            variant="outline"
            size="xs"
            onClick={() => onClearRequest(floorNum)}
            className="h-7 text-[10px] text-danger border-danger/25 hover:bg-[#F9EBEB] hover:text-danger flex items-center gap-1"
          >
            <Trash className="size-3.5" /> Clear Floor
          </Button>
        ) : (
          <div className="flex items-center gap-2 bg-[#F9EBEB] border border-danger/20 rounded px-2.5 py-1 text-xs">
            <span className="text-[10px] text-danger font-bold uppercase tracking-wider mr-1">
              Clear entire Floor {floorNum}?
            </span>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onClearConfirm(floorNum)}
              className="bg-danger text-foreground text-[10px] font-bold px-2 py-0.5 rounded uppercase hover:bg-opacity-90 transition-all"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onClearCancel}
              className="bg-surface border border-border text-secondary text-[10px] font-bold px-2 py-0.5 rounded uppercase hover:bg-surface/80 transition-all"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Room Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
        {sortedRooms.map((room) => (
          <RoomStatusCard
            key={room.id || room.roomNumber}
            room={room}
            isDeleting={deletingRoomId === room.id}
            isSubmitting={isSubmitting}
            onDeleteRequest={() => onDeleteRequest(room.id)}
            onDeleteConfirm={() => onDeleteConfirm(room.id)}
            onDeleteCancel={onDeleteCancel}
            onToggleExclude={onToggleExclude}
            onCycleRoomType={onCycleRoomType}
            isConflict={room.isConflict}
          />
        ))}
      </div>
    </div>
  );
}
