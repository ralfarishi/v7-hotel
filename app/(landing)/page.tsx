import { db } from "@/db";
import { roomTypes, rooms } from "@/db/schema";
import { eq } from "drizzle-orm";
import { Hero } from "@/components/landing/Hero";
import { AvailabilityCheckerWrapper } from "@/components/landing/AvailabilityCheckerWrapper";
import { AmenitiesSection } from "@/components/landing/AmenitiesSection";
import { ExperienceSection } from "@/components/landing/ExperienceSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import { RoomsSection } from "@/components/landing/RoomsSection";
import { DestinationSection } from "@/components/landing/DestinationSection";
import { ContactSection } from "@/components/landing/ContactSection";
import { getSettings } from "@/lib/settings";

// Enable dynamic rendering to ensure fresh database queries
export const revalidate = 0;

export default async function LandingPage() {
  const settingsPromise = getSettings();
  
  const activeRoomTypesPromise = db
    .select()
    .from(roomTypes)
    .where(eq(roomTypes.isActive, true))
    .orderBy(roomTypes.createdAt);

  // Fetch all physical rooms to calculate availability status dynamically
  const allRoomsPromise = db.select().from(rooms);

  const [settings, activeRoomTypes, allRooms] = await Promise.all([
    settingsPromise,
    activeRoomTypesPromise,
    allRoomsPromise,
  ]);

  const roomTypesWithAvailability = activeRoomTypes.map((rt) => {
    const typeRooms = allRooms.filter((r) => r.roomTypeId === rt.id);
    const availableCount = typeRooms.filter((r) => r.status === "available").length;

    let availabilityStatus: "Available" | "Limited" | "Fully Booked" = "Available";
    if (availableCount === 0) {
      availabilityStatus = "Fully Booked";
    } else if (availableCount === 1) {
      availabilityStatus = "Limited";
    }

    return {
      ...rt,
      availabilityStatus,
    };
  });

  return (
    <div className="flex flex-col flex-grow">
      {/* 1. Full-bleed parallax hero */}
      <Hero settings={settings} />

      {/* 2. Availability checker — overlaps hero bottom */}
      <AvailabilityCheckerWrapper />

      {/* 3. Signature amenities bento grid */}
      <AmenitiesSection />

      {/* 4. Room types showcase */}
      <RoomsSection roomTypes={roomTypesWithAvailability} />

      {/* 4.5. Neighborhood / Destination */}
      <DestinationSection settings={settings} />

      {/* 5. Experience / Philosophy editorial section */}
      <ExperienceSection settings={settings} />

      {/* 6. Guest testimonials */}
      <TestimonialsSection settings={settings} />

      {/* 7. Contact & Maps section */}
      <ContactSection settings={settings} />
    </div>
  );
}
