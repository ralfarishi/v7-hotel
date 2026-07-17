import { Button } from "@/components/ui/button";
import { RoomWithRoomType } from "@/hooks/useRooms";
import { Action } from "./types";
import { ROOM_STATUS_STYLES, getRoomTypeStyle } from "./room-utils";

interface RoomListProps {
  filteredRooms: RoomWithRoomType[];
  roomTypes: Array<{ id: string; name: string }>;
  dispatch: React.Dispatch<Action>;
}

export function RoomList({ filteredRooms, roomTypes, dispatch }: RoomListProps) {
  return (
    <div className="border border-border/65 rounded-card overflow-hidden bg-foreground shadow-card">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-border/30 bg-surface/25 text-[10px] uppercase font-bold tracking-widest text-muted">
            <th className="px-6 py-4">Room</th>
            <th className="px-6 py-4">Floor</th>
            <th className="px-6 py-4">Type</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredRooms.map((room) => {
            const styles = ROOM_STATUS_STYLES[room.status];
            return (
              <tr
                key={room.id}
                className="border-b border-border/10 hover:bg-surface/5 transition-colors text-sm"
              >
                <td className="px-6 py-4 font-mono font-bold text-secondary">
                  {room.roomNumber}
                </td>
                <td className="px-6 py-4 text-muted font-medium">Floor {room.floor}</td>
                <td className="px-6 py-4 font-medium text-secondary">
                  {room.room_types ? (
                    (() => {
                      const typeStyle = getRoomTypeStyle(room.room_types.name, roomTypes);
                      return (
                        <span className={`text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-badge border ${typeStyle.bg} ${typeStyle.text} ${typeStyle.border}`}>
                          {room.room_types.name}
                        </span>
                      );
                    })()
                  ) : (
                    "N/A"
                  )}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border ${
                      styles?.text || ""
                    }`}
                  >
                    {room.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => dispatch({ type: "SET_SELECTED_ROOM_ID", payload: room.id })}
                  >
                    View Details
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
