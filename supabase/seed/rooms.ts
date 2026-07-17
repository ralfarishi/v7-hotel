import { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";

export const typeStandardId = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";
export const typeDeluxeId   = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12";
export const typeSuiteId    = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13";
const typePresidentialId = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14";

export const seedRooms = async (db: PostgresJsDatabase<typeof schema>) => {
  console.log("Seeding room types...");
  await db.insert(schema.roomTypes).values([
    {
      id: typeStandardId,
      name: "Standard Room",
      description: "Comfortable and essential. Perfect for solo travelers or couples.",
      basePrice: "350000.00",
      capacity: 2,
      amenities: ["Free Wi-Fi", "Air Conditioning", "Flat-screen TV", "Shower Amenities"],
      imageUrls: [],
      isActive: true,
    },
    {
      id: typeDeluxeId,
      name: "Deluxe Room",
      description: "Spacious with premium comfort and city view.",
      basePrice: "600000.00",
      capacity: 2,
      amenities: ["Free Wi-Fi", "Air Conditioning", "Minibar", "Bathtub", "Coffee Maker"],
      imageUrls: [],
      isActive: true,
    },
    {
      id: typeSuiteId,
      name: "Executive Suite",
      description: "The ultimate luxury stay with separate living area and kitchen corner.",
      basePrice: "1200000.00",
      capacity: 4,
      amenities: [
        "Free Wi-Fi",
        "Air Conditioning",
        "Separate Living Space",
        "Kitchenette",
        "Jacuzzi",
        "Room Service 24/7",
      ],
      imageUrls: [],
      isActive: true,
    },
    {
      id: typePresidentialId,
      name: "Presidential Suite",
      description: "The ultimate single-unit luxury experience. Only one available.",
      basePrice: "5000000.00",
      capacity: 6,
      amenities: ["All amenities", "Private pool", "Personal butler", "Panoramic Ocean View"],
      imageUrls: [],
      isActive: true,
    },
  ]);
  console.log("  Room types created.");

  console.log("Seeding 150 rooms...");
  const roomsToInsert: typeof schema.rooms.$inferInsert[] = [];

  for (let floor = 1; floor <= 5; floor++) {
    for (let num = 1; num <= 30; num++) {
      const padded = num < 10 ? `0${num}` : `${num}`;
      const roomNumber = `${floor}${padded}`;

      // Distribution: rooms 1-18 Standard (60%), 19-27 Deluxe (30%), 28-30 Suite (10%)
      // Floor 5 Room 30 is designated as Presidential Suite (exactly 1 room)
      let roomTypeId = typeStandardId;
      if (num >= 19 && num <= 27) roomTypeId = typeDeluxeId;
      else if (num >= 28) {
        if (floor === 5 && num === 30) {
          roomTypeId = typePresidentialId;
        } else {
          roomTypeId = typeSuiteId;
        }
      }

      // Seed a few non-available statuses for visual test variety
      let status: "available" | "reserved" | "occupied" | "dirty" = "available";
      if (roomNumber === "103") status = "dirty";
      if (roomNumber === "104") status = "occupied";
      if (roomNumber === "205") status = "reserved";

      roomsToInsert.push({
        roomNumber,
        roomTypeId,
        floor,
        status,
        notes: num === 13 ? "Near elevator — potential noise" : null,
      });
    }
  }

  await db.insert(schema.rooms).values(roomsToInsert);
  console.log("  150 rooms created.");
};
