export type RoomTypeRow = {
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

export type RoomRow = {
  id: string;
  roomNumber: string;
  roomTypeId: string;
  floor: number;
  status: "available" | "reserved" | "occupied" | "dirty";
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  roomType: RoomTypeRow | null;
};
