import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { updateRoomStatus, getRooms, getActiveRoomTypes } from "@/actions/rooms";

export type RoomWithRoomType = {
  id: string;
  roomNumber: string;
  roomTypeId: string;
  floor: number;
  status: "available" | "reserved" | "occupied" | "dirty";
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  room_types: {
    id: string;
    name: string;
    description: string | null;
    basePrice: string;
    capacity: number;
    imageUrls: string[];
    amenities: string[] | null;
  } | null;
};

export type RoomType = {
  id: string;
  name: string;
  description: string | null;
  basePrice: string;
  capacity: number;
  imageUrls: string[];
  amenities: string[] | null;
  isActive: boolean;
  createdAt: string;
};

/**
 * Hook to fetch all rooms and room types for the dashboard.
 */
export function useRooms() {
  const queryClient = useQueryClient();

  // Query to fetch all rooms, including room type relations using Drizzle Server Action
  const { data: rooms, isLoading: isLoadingRooms, error: roomsError, refetch: refetchRooms } = useQuery<RoomWithRoomType[]>({
    queryKey: ["rooms"],
    queryFn: async () => {
      const res = await getRooms();
      if ("error" in res && res.error) {
        throw new Error(res.error.message);
      }
      const data = res.data || [];

      return data.map((room) => ({
        id: room.id,
        roomNumber: room.roomNumber,
        roomTypeId: room.roomTypeId,
        floor: room.floor,
        status: room.status,
        notes: room.notes,
        createdAt: room.createdAt,
        updatedAt: room.updatedAt,
        room_types: room.roomType
          ? {
              id: room.roomType.id,
              name: room.roomType.name,
              description: room.roomType.description,
              basePrice: room.roomType.basePrice,
              capacity: room.roomType.capacity,
              imageUrls: room.roomType.imageUrls,
              amenities: room.roomType.amenities,
            }
          : null,
      })) as RoomWithRoomType[];
    },
  });

  // Query to fetch all active room types using Drizzle Server Action
  const { data: roomTypes, isLoading: isLoadingRoomTypes, error: roomTypesError } = useQuery<RoomType[]>({
    queryKey: ["roomTypes"],
    queryFn: async () => {
      const res = await getActiveRoomTypes();
      if ("error" in res && res.error) {
        throw new Error(res.error.message);
      }
      const data = res.data || [];

      return data.map((type) => ({
        id: type.id,
        name: type.name,
        description: type.description,
        basePrice: type.basePrice,
        capacity: type.capacity,
        imageUrls: type.imageUrls,
        amenities: type.amenities,
        isActive: type.isActive,
        createdAt: type.createdAt,
      })) as RoomType[];
    },
  });

  // Mutation to update room status via Server Action
  const updateStatusMutation = useMutation({
    mutationFn: async ({
      roomId,
      status,
    }: {
      roomId: string;
      status: "available" | "reserved" | "occupied" | "dirty";
    }) => {
      const res = await updateRoomStatus({ roomId, status });
      if (res.error) {
        throw new Error(res.error.message);
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });

  return {
    rooms: rooms || [],
    isLoadingRooms,
    roomsError,
    refetchRooms,

    roomTypes: roomTypes || [],
    isLoadingRoomTypes,
    roomTypesError,

    updateRoomStatus: updateStatusMutation.mutateAsync,
    isUpdatingStatus: updateStatusMutation.isPending,
    updateStatusError: updateStatusMutation.error,
  };
}
