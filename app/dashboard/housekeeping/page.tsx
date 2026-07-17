import { and, eq, gte, lt, inArray } from "drizzle-orm";
import { db } from "@/db";
import { rooms, bookings } from "@/db/schema";
import { HousekeepingClient } from "@/components/dashboard/housekeeping/HousekeepingClient";

// Force dynamic execution
export const revalidate = 0;

export default async function HousekeepingPage() {
  // 1. Fetch today's incoming bookings to compute clean priorities
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const incomingBookings = await db
    .select({ roomId: bookings.roomId })
    .from(bookings)
    .where(
      and(
        inArray(bookings.status, ["confirmed", "checked_in"]),
        gte(bookings.checkInDate, today),
        lt(bookings.checkInDate, tomorrow)
      )
    );

  const incomingRoomIds = incomingBookings.map((b) => b.roomId);
  const incomingSet = new Set(incomingRoomIds);

  // 2. Fetch all dirty rooms
  const dirtyRooms = await db.query.rooms.findMany({
    where: eq(rooms.status, "dirty"),
    with: {
      roomType: true,
    },
  });

  // 3. Sort dirty rooms: prioritizing rooms scheduled for incoming check-ins today
  const sortedRooms = dirtyRooms.toSorted((a, b) => {
    const aPriority = incomingSet.has(a.id) ? 1 : 0;
    const bPriority = incomingSet.has(b.id) ? 1 : 0;
    return bPriority - aPriority; // 1 (priority) comes before 0
  });

  const serializedRooms = sortedRooms.map((room) => ({
    id: room.id,
    roomNumber: room.roomNumber,
    floor: room.floor,
    notes: room.notes,
    roomType: room.roomType
      ? {
          name: room.roomType.name,
        }
      : null,
  }));

  return (
    <HousekeepingClient
      rooms={serializedRooms}
      incomingRoomIds={incomingRoomIds}
    />
  );
}
