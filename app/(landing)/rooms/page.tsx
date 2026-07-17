import { db } from "@/db";
import { roomTypes } from "@/db/schema";
import { eq } from "drizzle-orm";
import { RoomCard } from "@/components/landing/RoomCard";
import { getSettings } from "@/lib/settings";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rooms & Suites",
  description: "Explore our beautifully designed selection of rooms and suites.",
};

export const revalidate = 0;

export default async function RoomsPage() {
  // Query all active room types from the database
  const [activeRoomTypes, settings] = await Promise.all([
    db
      .select()
      .from(roomTypes)
      .where(eq(roomTypes.isActive, true))
      .orderBy(roomTypes.createdAt),
    getSettings(),
  ]);

  return (
    <div className="flex flex-col flex-grow pt-44 md:pt-48 pb-16 px-6 max-w-7xl mx-auto w-full gap-12">
      {/* Title & Description */}
      <div className="text-center flex flex-col gap-3">
        <span className="text-xs uppercase tracking-[0.25em] font-semibold text-muted">
          Our Collection
        </span>
        <h1 className="font-display text-h1 text-secondary font-semibold">
          Rooms & Suites
        </h1>
        <p className="text-sm text-muted max-w-md mx-auto">
          Explore our beautifully designed selection of rooms and suites. Discover the perfect space for your stay at {settings.hotel_name}.
        </p>
      </div>

      {/* Grid listing */}
      {activeRoomTypes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {activeRoomTypes.map((room) => (
            <RoomCard 
              key={room.id} 
              roomType={room} 
              currency={settings.currency}
              currencySymbol={settings.currency_symbol}
              currencyLocale={settings.currency_locale}
            />
          ))}
        </div>
      ) : (
        <div className="text-center p-16 border border-border/40 rounded-card bg-foreground text-muted text-sm font-medium">
          No rooms are currently available for online booking. Please contact our reception.
        </div>
      )}
    </div>
  );
}
