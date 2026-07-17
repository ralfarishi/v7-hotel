"use client";

import React from "react";
import { InfoCircle } from "iconoir-react";

const getTomorrowString = (): string => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split("T")[0];
};
import { WalkInState, WalkInAction } from "./walkInReducer";
import { RoomWithRoomType, RoomType } from "@/hooks/useRooms";

interface WalkInStayConfigProps {
  state: WalkInState;
  dispatch: React.Dispatch<WalkInAction>;
  rooms: RoomWithRoomType[];
  roomTypes: RoomType[];
  selectedRoomIdRef: React.MutableRefObject<string>;
}

export function WalkInStayConfig({ state, dispatch, rooms, roomTypes, selectedRoomIdRef }: WalkInStayConfigProps) {
  // Filter available rooms
  const availableRooms = rooms.filter((r) => r.status === "available");

  // Group physical available rooms by roomTypeId
  const roomsByType = availableRooms.reduce((acc, room) => {
    const typeId = room.roomTypeId;
    if (!typeId) return acc;
    if (!acc[typeId]) {
      acc[typeId] = [];
    }
    acc[typeId].push(room);
    return acc;
  }, {} as Record<string, RoomWithRoomType[]>);

  // Derive unique room types (including ones with 0 available rooms)
  const allRoomTypes = roomTypes.map((type) => {
    const typeRooms = roomsByType[type.id] || [];
    return {
      id: type.id,
      name: type.name,
      count: typeRooms.length,
      rooms: typeRooms,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));

  // Determine assigned room details when type is selected
  const selectedTypeRooms = state.selectedRoomTypeId ? roomsByType[state.selectedRoomTypeId] || [] : [];
  const sortedTypeRooms = selectedTypeRooms.toSorted((a, b) => {
    if (a.floor !== b.floor) return a.floor - b.floor;
    return a.roomNumber.localeCompare(b.roomNumber);
  });
  const assignedRoom = sortedTypeRooms[0] || null;

  // Calculate range of available room numbers
  const roomNums = selectedTypeRooms.reduce<number[]>((acc, r) => {
    const num = parseInt(r.roomNumber);
    if (!isNaN(num)) acc.push(num);
    return acc;
  }, []);
  const minRoom = roomNums.length > 0 ? Math.min(...roomNums) : null;
  const maxRoom = roomNums.length > 0 ? Math.max(...roomNums) : null;
  const availableRangeText = minRoom && maxRoom ? (minRoom === maxRoom ? `${minRoom}` : `${minRoom} - ${maxRoom}`) : "";

  // Handle Room Type Change
  const handleRoomTypeChange = (typeId: string) => {
    dispatch({ type: "SET_SELECTED_ROOM_TYPE_ID", payload: typeId });
    if (!typeId) {
      selectedRoomIdRef.current = "";
      return;
    }
    const typeRooms = roomsByType[typeId] || [];
    const sorted = typeRooms.toSorted((a, b) => {
      if (a.floor !== b.floor) return a.floor - b.floor;
      return a.roomNumber.localeCompare(b.roomNumber);
    });
    if (sorted.length > 0) {
      selectedRoomIdRef.current = sorted[0].id;
    } else {
      selectedRoomIdRef.current = "";
    }
  };

  return (
    <div className="flex flex-col gap-4 border-t border-border/20 pt-4">
      <h5 className="text-[10px] uppercase font-bold text-muted tracking-widest border-b border-border/10 pb-1">
        Room & Stay
      </h5>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-168cd6" className="text-xs uppercase tracking-widest text-muted font-bold">Room Type</label>
          <select id="field-168cd6"
            value={state.selectedRoomTypeId}
            onChange={(e) => handleRoomTypeChange(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
            required
          >
            <option value="">Select Room Type...</option>
            {allRoomTypes.map((type) => {
              const hasAvailable = type.count > 0;
              return (
                <option key={type.id} value={type.id} disabled={!hasAvailable}>
                  {type.name} {hasAvailable ? `(${type.count} available)` : "(0 available - occupied/dirty)"}
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-f2d9b6" className="text-xs uppercase tracking-widest text-muted font-bold">Check-Out Date</label>
          <input id="field-f2d9b6"
            type="date"
            value={state.checkOutDate}
            min={getTomorrowString()}
            onChange={(e) => dispatch({ type: "SET_CHECK_OUT_DATE", payload: e.target.value })}
            className="w-full bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>

        {assignedRoom && (
          <div className="col-span-2 bg-[#EBF3EE] border border-success/30 text-success p-3 rounded-card text-xs flex flex-col gap-1 shadow-sm mt-1">
            <div className="flex items-center gap-1.5 font-bold">
              <InfoCircle className="size-4 shrink-0 text-success" />
              <span>Room Assigned Automatically</span>
            </div>
            <p className="font-semibold text-secondary">
              Room {assignedRoom.roomNumber} on Floor {assignedRoom.floor} will be assigned.
            </p>
            {availableRangeText && (
              <p className="text-[10px] text-muted">
                Available Room Range: Rooms {availableRangeText}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
