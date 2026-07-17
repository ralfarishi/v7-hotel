"use client";

import { LazyMotion, domAnimation, m } from "framer-motion";
import Link from "next/link";
import { RoomCard } from "@/components/landing/RoomCard";

interface RoomType {
  id: string;
  name: string;
  description: string | null;
  basePrice: string;
  capacity: number;
  imageUrls: string[];
  amenities: string[] | null;
  isActive: boolean;
  createdAt: Date;
  availabilityStatus?: "Available" | "Limited" | "Fully Booked";
}

interface RoomsSectionProps {
  roomTypes: RoomType[];
}

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12, delayChildren: 0.05 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 36 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

const headingVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

/**
 * Rooms section — scroll-triggered stagger reveal for the room cards grid.
 * Extracted from page.tsx so it can be a "use client" component with framer-motion,
 * while page.tsx remains a server component for data fetching.
 */
export function RoomsSection({ roomTypes }: RoomsSectionProps) {
  return (
    <LazyMotion features={domAnimation}>
    <section className="py-24 px-6 max-w-7xl mx-auto w-full flex flex-col gap-14">
      {/* Section heading */}
      <m.div
        className="text-center flex flex-col gap-3"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={headingVariants}
      >
        <span className="text-xs uppercase tracking-[0.3em] font-semibold text-muted">
          Accommodations
        </span>
        <h2 className="font-display text-h1 text-secondary font-semibold">
          Our Rooms &amp; Suites
        </h2>
        <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
          Choose from our carefully curated selection of rooms, each designed to offer a tranquil sanctuary of comfort and refined Indonesian charm.
        </p>
      </m.div>

      {/* Room cards grid */}
      {roomTypes.length > 0 ? (
        <m.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          variants={containerVariants}
        >
          {roomTypes.slice(0, 3).map((room) => (
            <m.div key={room.id} variants={cardVariants}>
              <RoomCard roomType={room} />
            </m.div>
          ))}
        </m.div>
      ) : (
        <div className="text-center p-12 border border-border/40 rounded-card bg-foreground text-muted text-sm font-medium">
          No rooms are currently available for online booking. Please contact our reception.
        </div>
      )}

      {/* View all rooms CTA */}
      {roomTypes.length > 3 && (
        <m.div
          className="text-center"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <Link href="/rooms">
            <button type="button" className="border border-border text-secondary hover:border-primary hover:text-primary text-sm font-semibold uppercase tracking-wider px-8 py-3 rounded-input transition-all duration-150 cursor-pointer">
              View All Rooms
            </button>
          </Link>
        </m.div>
      )}
    </section>
    </LazyMotion>
  );
}
