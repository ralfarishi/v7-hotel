"use client";

import Image from "next/image";
import Link from "next/link";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { BedReady, User } from "iconoir-react";
import { Button } from "@/components/ui/button";

interface RoomCardProps {
  roomType: {
    id: string;
    name: string;
    description: string | null;
    basePrice: string;
    capacity: number;
    imageUrls: string[];
    amenities: string[] | null;
    availabilityStatus?: "Available" | "Limited" | "Fully Booked";
  };
  currencySymbol?: string;
  currencyLocale?: string;
  currency?: string;
}

/**
 * Renders a card displaying a room type, its capacity, amenities, price, and CTA.
 * Animates on hover using Framer Motion.
 */
const intlCache = new Map<string, Intl.NumberFormat>();
function getFormatter(locale: string, currency: string) {
  const key = `${locale}-${currency}`;
  if (!intlCache.has(key)) {
    intlCache.set(key, new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }));
  }
  return intlCache.get(key)!;
}

export function RoomCard({
  roomType,
  currencySymbol = "Rp",
  currencyLocale = "id-ID",
  currency = "IDR",
}: RoomCardProps) {
  const p = parseFloat(roomType.basePrice);
  const formattedPrice = isNaN(p) 
    ? `${currencySymbol}0`
    : getFormatter(currencyLocale, currency).format(p).replace(currency, currencySymbol);

  const displayImage = roomType.imageUrls?.[0] || "/images/rooms/placeholder.png";

  return (
    <LazyMotion features={domAnimation}>
    <m.div
      whileHover={{ y: -6, scale: 1.01 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="bg-foreground border border-border/65 rounded-card overflow-hidden shadow-card hover:shadow-modal flex flex-col h-full"
    >
      {/* Image Container */}
      <div className="relative aspect-[4/3] w-full bg-surface">
        {/* We use a standard unoptimized image for flexibility or standard Next.js Image */}
        <Image
          src={displayImage}
          alt={roomType.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          priority={false}
        />
        {roomType.availabilityStatus && (
          <div
            className={`absolute top-4 left-4 border px-2.5 py-1 rounded-badge text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm ${
              roomType.availabilityStatus === "Available"
                ? "bg-foreground/90 border-border/50 text-secondary"
                : roomType.availabilityStatus === "Limited"
                ? "bg-primary/90 border-primary/50 text-foreground"
                : "bg-surface/90 border-border/50 text-muted"
            }`}
          >
            {roomType.availabilityStatus}
          </div>
        )}
        <div className="absolute top-4 right-4 bg-background/90 backdrop-blur-sm border border-border/40 px-3 py-1 rounded-badge text-xs font-semibold uppercase tracking-widest text-secondary">
          {formattedPrice} / Night
        </div>
      </div>

      {/* Content */}
      <div className="p-6 flex flex-col flex-grow gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="font-display text-h3 text-secondary font-semibold">
            {roomType.name}
          </h3>
          <p className="text-sm text-muted line-clamp-2 min-h-10 leading-relaxed">
            {roomType.description}
          </p>
        </div>

        {/* Details Row */}
        <div className="flex items-center gap-4 text-xs text-muted font-medium border-y border-border/30 py-3">
          <div className="flex items-center gap-1.5">
            <User className="size-4 text-primary" />
            <span>Up to {roomType.capacity} Guests</span>
          </div>
          <div className="flex items-center gap-1.5">
            <BedReady className="size-4 text-primary" />
            <span>King / Double Bed</span>
          </div>
        </div>

        {/* Amenities Chips */}
        <div className="flex flex-wrap items-start content-start gap-1.5 min-h-[52px]">
          {roomType.amenities?.slice(0, 3).map((amenity) => (
            <span
              key={amenity}
              className="bg-surface text-secondary text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-badge border border-border/20 h-fit"
            >
              {amenity}
            </span>
          ))}
          {(roomType.amenities?.length ?? 0) > 3 && (
            <span className="text-[10px] text-muted font-semibold self-center">
              +{(roomType.amenities?.length ?? 0) - 3} more
            </span>
          )}
        </div>

        {/* Action Button */}
        <div className="mt-auto pt-2">
          {/* We import Link from next/link below */}
          <Link
            href={`/booking?roomType=${roomType.id}`}
            className="block w-full"
          >
            <Button className="w-full" variant="default">
              Book Stay
            </Button>
          </Link>
        </div>
      </div>
    </m.div>
    </LazyMotion>
  );
}
