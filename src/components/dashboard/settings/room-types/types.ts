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

export type ImageItem =
  | { type: "existing"; url: string }
  | { type: "new"; file: File; id: string; previewUrl: string };
