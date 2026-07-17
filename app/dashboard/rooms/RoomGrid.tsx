import { AnimatePresence, LazyMotion, domAnimation, m } from "framer-motion";
import { RoomWithRoomType } from "@/hooks/useRooms";
import { Action } from "./types";
import { ROOM_STATUS_STYLES, getRoomTypeStyle } from "./room-utils";

interface RoomGridProps {
  floors: number[];
  roomsByFloor: Record<number, RoomWithRoomType[]>;
  collapsedFloors: Record<number, boolean>;
  roomTypes: Array<{ id: string; name: string }>;
  selectedRoomId: string | null;
  dispatch: React.Dispatch<Action>;
}

export function RoomGrid({
  floors,
  roomsByFloor,
  collapsedFloors,
  roomTypes,
  selectedRoomId,
  dispatch,
}: RoomGridProps) {
  return (
    <div className="flex flex-col gap-8">
      {floors.map((floor) => {
        const isCollapsed = collapsedFloors[floor] || false;
        const floorRooms = roomsByFloor[floor] || [];

        return (
          <div key={floor} className="border border-border/50 rounded-card overflow-hidden bg-foreground shadow-card">
          <button
              type="button"
              onClick={() => dispatch({ type: "TOGGLE_FLOOR", payload: floor })}
              className="w-full px-6 py-4 border-b border-border/30 flex items-center justify-between cursor-pointer hover:bg-surface/5 transition-colors text-left"
            >
              <div className="flex items-center gap-4">
                <h2 className="font-display text-h3 text-secondary font-bold">
                  Floor {floor}
                </h2>
                <span className="bg-surface text-[10px] text-secondary font-bold uppercase tracking-wider px-2 py-0.5 rounded-badge border border-border/10">
                  {floorRooms.length} {floorRooms.length === 1 ? "room" : "rooms"}
                </span>
              </div>
              <span className="text-xs uppercase tracking-widest text-muted font-bold">
                {isCollapsed ? "Expand" : "Collapse"}
              </span>
            </button>

            <div 
              className={`grid transition-[grid-template-rows] duration-250 ease-in-out ${
                isCollapsed ? "grid-rows-[0fr]" : "grid-rows-[1fr]"
              }`}
            >
              <div className="overflow-hidden">
                <div className="p-6 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                  {floorRooms.map((room) => {
                      const styles = ROOM_STATUS_STYLES[room.status] || { dot: "bg-muted" };
                      const typeStyle = getRoomTypeStyle(room.room_types?.name || "", roomTypes);
                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => dispatch({ type: "SET_SELECTED_ROOM_ID", payload: room.id })}
                          className={`border p-4 rounded-card flex flex-col items-center justify-center gap-2 cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-card active:translate-y-0 ${
                            selectedRoomId === room.id
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "border-border/60 bg-background"
                          }`}
                        >
                          <span className="font-mono text-base font-bold text-secondary">
                            {room.roomNumber}
                          </span>
                          {room.room_types && (
                            <span className={`text-[8px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded-badge border ${typeStyle.bg} ${typeStyle.text} ${typeStyle.border} truncate max-w-full`}>
                              {room.room_types.name}
                            </span>
                          )}
                          <div className="flex items-center gap-1.5">
                            <span className={`size-2 rounded-full ${styles.dot}`} />
                            <span className="text-[10px] uppercase font-bold text-muted tracking-wider truncate max-w-[70px]">
                              {room.status}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
          </div>
        );
      })}
    </div>
  );
}
