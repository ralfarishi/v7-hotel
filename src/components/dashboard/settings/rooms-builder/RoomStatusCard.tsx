"use client";

import { Trash, Refresh, WarningTriangle } from "iconoir-react";
import type { RoomRow } from "./types";

type RoomStatusCardProps = {
  room: any;
  isDeleting: boolean;
  isSubmitting: boolean;
  onDeleteRequest: () => void;
  onDeleteConfirm: () => void;
  onDeleteCancel: () => void;
  onToggleExclude?: (roomNumber: string) => void;
  onCycleRoomType?: (roomNumber: string) => void;
  isConflict?: boolean;
};

export function RoomStatusCard({
  room,
  isDeleting,
  isSubmitting,
  onDeleteRequest,
  onDeleteConfirm,
  onDeleteCancel,
  onToggleExclude,
  onCycleRoomType,
  isConflict = false,
}: RoomStatusCardProps) {
  let statusStyles = "";
  
  if (room.isPreview) {
    if (room.isExcluded) {
      statusStyles = "bg-surface text-muted border-border/40";
    } else {
      const typeIdx = room.typeIdx ?? 0;
      if (typeIdx === 0) statusStyles = "bg-[#EBF3EE] text-success border-success/30";
      else if (typeIdx === 1) statusStyles = "bg-[#E8F0F9] text-info border-info/30";
      else if (typeIdx === 2) statusStyles = "bg-[#FDF3E3] text-warning border-warning/30";
      else if (typeIdx === 3) statusStyles = "bg-[#F9EBEB] text-danger border-danger/30";
      else statusStyles = "bg-surface text-secondary border-border/40";
    }
  } else {
    if (room.status === "available") {
      statusStyles = "bg-[#EBF3EE] text-success border-success/20";
    } else if (room.status === "reserved") {
      statusStyles = "bg-[#FDF3E3] text-warning border-warning/20";
    } else if (room.status === "occupied") {
      statusStyles = "bg-[#E8F0F9] text-info border-info/20";
    } else if (room.status === "dirty") {
      statusStyles = "bg-[#F9EBEB] text-danger border-danger/20";
    }
  }

  const isDeletable = !room.isPreview && room.status === "available";

  if (room.isPreview) {
    return (
      <div
        className={`relative border rounded-card p-3 flex flex-col justify-between h-20 transition-all select-none group ${
          room.isExcluded
            ? "border-dashed border-border/60 bg-surface/30 opacity-40"
            : "border-primary/30 ring-1 ring-primary/5 bg-background hover:border-primary/60"
        }`}
      >
        {/* Toggle exclude — covers whole card except cycle button */}
        <button
          type="button"
          onClick={() => onToggleExclude?.(room.roomNumber)}
          aria-label={`${room.isExcluded ? "Include" : "Exclude"} room ${room.roomNumber}`}
          className="absolute inset-0 cursor-pointer rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <div className="relative pointer-events-none flex items-start justify-between">
          <span className="font-mono text-xs font-bold text-secondary">
            {room.roomNumber}
          </span>
          <span
            className={`text-[8px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded-badge border ${statusStyles}`}
          >
            {room.isExcluded ? "EXCLUDED" : "PREVIEW"}
          </span>
        </div>

        <div className="relative pointer-events-none flex flex-col leading-none">
          <span className="text-[9px] font-bold text-muted line-clamp-1">
            {room.roomType?.name || "Unassigned"}
          </span>
        </div>

        {!room.isExcluded && onCycleRoomType && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCycleRoomType(room.roomNumber);
            }}
            aria-label={`Cycle room type for room ${room.roomNumber}`}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-foreground border border-border/30 rounded text-muted hover:text-primary shadow-sm cursor-pointer z-10"
          >
            <Refresh className="size-3" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      key={room.id}
      className={`relative border rounded-card p-3 bg-background flex flex-col justify-between h-20 transition-all group ${
        isDeleting ? "ring-2 ring-danger/40 border-danger/40" : ""
      } ${
        isConflict ? "ring-1 ring-warning border-warning/50 bg-warning/5" : "border-border/50"
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-1">
          <span className="font-mono text-xs font-bold text-secondary">
            {room.roomNumber}
          </span>
          {isConflict && (
            <span title="Skipped (Already exists)">
              <WarningTriangle className="size-3 text-warning" />
            </span>
          )}
        </div>
        <span
          className={`text-[8px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded-badge border ${statusStyles}`}
        >
          {isConflict ? "SKIPPED" : room.status}
        </span>
      </div>

      <div className="flex flex-col leading-none">
        <span className="text-[9px] font-bold text-muted line-clamp-1">
          {room.roomType?.name || "Unassigned"}
        </span>
      </div>

      {!isDeleting ? (
        isDeletable && (
          <button
            type="button"
            onClick={onDeleteRequest}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-foreground border border-border/30 rounded text-muted hover:text-danger shadow-sm cursor-pointer"
            title="Delete room"
          >
            <Trash className="size-3" />
          </button>
        )
      ) : (
        <div className="absolute inset-0 bg-background/95 flex flex-col items-center justify-center gap-1.5 rounded-card p-2 animate-fadeIn">
          <span className="text-[9px] text-danger font-bold uppercase tracking-wider">
            Delete Room?
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onDeleteConfirm}
              className="bg-danger text-foreground px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider hover:bg-opacity-95"
            >
              Yes
            </button>
            <button
              type="button"
              onClick={onDeleteCancel}
              className="bg-surface border border-border text-secondary px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider hover:bg-surface/80"
            >
              No
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
