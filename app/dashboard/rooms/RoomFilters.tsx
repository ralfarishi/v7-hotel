import { Filter, Pin, ViewGrid } from "iconoir-react";
import { RoomWithRoomType } from "@/hooks/useRooms";
import { Action } from "./types";

interface RoomFiltersProps {
  rooms: RoomWithRoomType[];
  roomTypes: Array<{ id: string; name: string }>;
  selectedFloor: string;
  selectedStatus: string;
  selectedType: string;
  dispatch: React.Dispatch<Action>;
}

export function RoomFilters({
  rooms,
  roomTypes,
  selectedFloor,
  selectedStatus,
  selectedType,
  dispatch,
}: RoomFiltersProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-foreground border border-border/60 p-4 rounded-card">
      <div className="flex flex-col gap-1">
        <span className="text-[10px] uppercase font-bold text-muted tracking-wider flex items-center gap-1">
          <Pin className="size-3 text-primary" /> Floor
        </span>
        <select
          aria-label="Filter by floor"
          value={selectedFloor}
          onChange={(e) => dispatch({ type: "SET_FLOOR", payload: e.target.value })}
          className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
        >
          <option value="all">All Floors</option>
          {Array.from(new Set(rooms.map((r) => r.floor)))
            .sort((a, b) => a - b)
            .map((floor) => (
              <option key={floor} value={floor.toString()}>
                Floor {floor}
              </option>
            ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[10px] uppercase font-bold text-muted tracking-wider flex items-center gap-1">
          <Filter className="size-3 text-primary" /> Room Status
        </span>
        <select
          aria-label="Filter by room status"
          value={selectedStatus}
          onChange={(e) => dispatch({ type: "SET_STATUS", payload: e.target.value })}
          className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
        >
          <option value="all">All Statuses</option>
          <option value="available">Available</option>
          <option value="reserved">Reserved</option>
          <option value="occupied">Occupied</option>
          <option value="dirty">Dirty</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[10px] uppercase font-bold text-muted tracking-wider flex items-center gap-1">
          <ViewGrid className="size-3 text-primary" /> Room Type
        </span>
        <select
          aria-label="Filter by room type"
          value={selectedType}
          onChange={(e) => dispatch({ type: "SET_TYPE", payload: e.target.value })}
          className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
        >
          <option value="all">All Room Types</option>
          {roomTypes.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
