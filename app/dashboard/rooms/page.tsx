"use client";

import { useReducer } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, LazyMotion, domAnimation } from "framer-motion";
import { List, RefreshDouble, ViewGrid } from "iconoir-react";

import { Button } from "@/components/ui/button";
import { useRooms, RoomWithRoomType } from "@/hooks/useRooms";
import { useBookings } from "@/hooks/useBookings";
import { RoomDetailPanel } from "@/components/dashboard/rooms/RoomDetailPanel";
import { getCurrentProfile } from "@/actions/employees";

import { State, Action } from "./types";
import { getRoomTypeStyle } from "./room-utils";
import { RoomFilters } from "./RoomFilters";
import { RoomGrid } from "./RoomGrid";
import { RoomList } from "./RoomList";

const initialState: State = {
  selectedFloor: "all",
  selectedStatus: "all",
  selectedType: "all",
  viewMode: "grid",
  selectedRoomId: null,
  collapsedFloors: {},
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "SET_FLOOR":
      return { ...state, selectedFloor: action.payload };
    case "SET_STATUS":
      return { ...state, selectedStatus: action.payload };
    case "SET_TYPE":
      return { ...state, selectedType: action.payload };
    case "SET_VIEW_MODE":
      return { ...state, viewMode: action.payload };
    case "SET_SELECTED_ROOM_ID":
      return { ...state, selectedRoomId: action.payload };
    case "TOGGLE_FLOOR":
      return {
        ...state,
        collapsedFloors: {
          ...state.collapsedFloors,
          [action.payload]: !state.collapsedFloors[action.payload],
        },
      };
    default:
      return state;
  }
}

export default function RoomsPage() {
  const {
    rooms,
    roomTypes,
    isLoadingRooms,
    refetchRooms,
    updateRoomStatus,
    isUpdatingStatus,
  } = useRooms();

  const { bookings, isLoadingBookings } = useBookings();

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

  const [state, dispatch] = useReducer(reducer, initialState);

  const selectedRoom = rooms.find((r) => r.id === state.selectedRoomId) || null;

  const activeBooking = selectedRoom
    ? bookings.find(
        (b) =>
          b.roomId === selectedRoom.id &&
          ((selectedRoom.status === "reserved" && b.status === "confirmed") ||
            (selectedRoom.status === "occupied" && b.status === "checked_in"))
      ) || null
    : null;

  const filteredRooms = rooms.filter((room) => {
    const floorMatch =
      state.selectedFloor === "all" || room.floor.toString() === state.selectedFloor;
    const statusMatch = state.selectedStatus === "all" || room.status === state.selectedStatus;
    const typeMatch = state.selectedType === "all" || room.roomTypeId === state.selectedType;
    return floorMatch && statusMatch && typeMatch;
  });

  const roomsByFloor = filteredRooms.reduce((acc, room) => {
    if (!acc[room.floor]) {
      acc[room.floor] = [];
    }
    acc[room.floor].push(room);
    return acc;
  }, {} as Record<number, RoomWithRoomType[]>);

  const floors = Object.keys(roomsByFloor)
    .map(Number)
    .sort((a, b) => a - b);

  const isPageLoading = isLoadingRooms || isLoadingBookings || isLoadingProfile;

  return (
    <LazyMotion features={domAnimation}>
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/20 pb-6">
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-widest text-muted font-bold">Operations</span>
          <h1 className="font-display text-h1 text-secondary font-semibold">
            Room Matrix
          </h1>
        </div>

        <div className="flex items-center gap-3 self-stretch sm:self-auto">
          <Button
            variant="outline"
            size="xs"
            onClick={() => refetchRooms()}
            className="flex items-center gap-1.5 h-9"
          >
            <RefreshDouble className="size-4" /> Refresh
          </Button>

          <div className="border border-border/60 p-0.5 rounded-input flex items-center bg-surface/20">
            <button type="button"
              onClick={() => dispatch({ type: "SET_VIEW_MODE", payload: "grid" })}
              className={`p-1.5 rounded-[4px] transition-colors cursor-pointer ${
                state.viewMode === "grid"
                  ? "bg-primary text-foreground"
                  : "text-muted hover:text-secondary"
              }`}
              aria-label="Grid view"
            >
              <ViewGrid className="size-4" />
            </button>
            <button type="button"
              onClick={() => dispatch({ type: "SET_VIEW_MODE", payload: "list" })}
              className={`p-1.5 rounded-[4px] transition-colors cursor-pointer ${
                state.viewMode === "list"
                  ? "bg-primary text-foreground"
                  : "text-muted hover:text-secondary"
              }`}
              aria-label="List view"
            >
              <List className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <RoomFilters
        rooms={rooms}
        roomTypes={roomTypes}
        selectedFloor={state.selectedFloor}
        selectedStatus={state.selectedStatus}
        selectedType={state.selectedType}
        dispatch={dispatch}
      />

      <div className="bg-foreground border border-border/60 p-4 rounded-card flex flex-col md:flex-row gap-6 md:gap-12 text-xs shadow-card">
        <div className="flex flex-col gap-2">
          <span className="text-[10px] uppercase font-bold text-muted tracking-wider">
            Room Status Colors
          </span>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-success" />
              <span className="font-semibold text-secondary">Available</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-warning" />
              <span className="font-semibold text-secondary">Reserved</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-info" />
              <span className="font-semibold text-secondary">Occupied</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-danger" />
              <span className="font-semibold text-secondary">Dirty</span>
            </div>
          </div>
        </div>

        <div className="hidden md:block w-px bg-border/40" />

        <div className="flex flex-col gap-2">
          <span className="text-[10px] uppercase font-bold text-muted tracking-wider">
            Room Type Colors
          </span>
          <div className="flex flex-wrap gap-4">
            {roomTypes.map((type) => {
              const style = getRoomTypeStyle(type.name, roomTypes);
              return (
                <div key={type.id} className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded-badge border text-[9px] uppercase tracking-wider font-bold ${style.bg} ${style.text} ${style.border}`}>
                    {type.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {isPageLoading ? (
        <div className="flex flex-col gap-6">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-44 bg-foreground border border-border/30 rounded-card animate-pulse"
            />
          ))}
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="text-center p-16 bg-foreground border border-border/40 rounded-card text-muted text-sm font-medium">
          No rooms match the selected filters.
        </div>
      ) : state.viewMode === "grid" ? (
        <RoomGrid
          floors={floors}
          roomsByFloor={roomsByFloor}
          collapsedFloors={state.collapsedFloors}
          roomTypes={roomTypes}
          selectedRoomId={state.selectedRoomId}
          dispatch={dispatch}
        />
      ) : (
        <RoomList
          filteredRooms={filteredRooms}
          roomTypes={roomTypes}
          dispatch={dispatch}
        />
      )}

      <AnimatePresence>
        {state.selectedRoomId && selectedRoom && profile && (
          <RoomDetailPanel
            room={selectedRoom}
            activeBooking={activeBooking}
            onClose={() => dispatch({ type: "SET_SELECTED_ROOM_ID", payload: null })}
            onUpdateStatus={async (status) => {
              const res = await updateRoomStatus({ roomId: selectedRoom.id, status });
              return res;
            }}
            isUpdating={isUpdatingStatus}
            userRole={profile.role}
          />
        )}
      </AnimatePresence>
    </div>
    </LazyMotion>
  );
}
