"use client";

import Image from "next/image";
import { Edit, Trash, User } from "iconoir-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { RoomTypeRow } from "./types";

type RoomTypeCardProps = {
  type: RoomTypeRow;
  onEdit: (type: RoomTypeRow) => void;
  onToggleActive: (type: RoomTypeRow) => void;
  onDeactivate: (id: string) => void;
  isSubmitting: boolean;
  deactivateConfirmId: string | null;
  setDeactivateConfirmId: (id: string | null) => void;
};

export function RoomTypeCard({
  type,
  onEdit,
  onToggleActive,
  onDeactivate,
  isSubmitting,
  deactivateConfirmId,
  setDeactivateConfirmId,
}: RoomTypeCardProps) {
  const isConfirmingDeactivate = deactivateConfirmId === type.id;
  const thumbnail = type.imageUrls?.[0] || "https://placehold.co/600x400/E4DDD2/3B2314?text=No+Room+Image+Yet";

  return (
    <div
      className={`group border border-border/50 rounded-card overflow-hidden bg-foreground shadow-card flex flex-col justify-between transition-all duration-300 hover:shadow-md hover:border-primary/30 ${
        type.isActive ? "" : "opacity-65"
      }`}
    >
      <div>
        {/* Photo Aspect Ratio 16:9 */}
        <div className="relative aspect-video w-full bg-surface/50 overflow-hidden">
          <Image
            src={thumbnail}
            alt={type.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
          
          {/* Floating Top Badges */}
          <div className="absolute top-3 left-3 right-3 flex justify-between pointer-events-none">
            <span
              className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border shadow-sm ${
                type.isActive
                  ? "bg-[#EBF3EE] text-success border-success/30"
                  : "bg-[#F9EBEB] text-danger border-danger/30"
              }`}
            >
              {type.isActive ? "Active" : "Inactive"}
            </span>
            
            <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border bg-foreground/90 text-secondary border-border/30 shadow-sm flex items-center gap-1">
              <User className="size-3 text-muted" /> Max {type.capacity} Pax
            </span>
          </div>
        </div>

        {/* Details Section */}
        <div className="p-5 flex flex-col gap-2.5">
          <div className="flex flex-col gap-0.5 border-b border-border/10 pb-2">
            <h3 className="font-display text-xl text-secondary font-bold tracking-tight">
              {type.name}
            </h3>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-mono text-sm font-bold text-primary">
                Rp {parseFloat(type.basePrice).toLocaleString("id-ID")}
              </span>
              <span className="text-[10px] text-muted">/ night</span>
            </div>
          </div>

          {type.description && (
            <p className="text-xs text-muted leading-relaxed line-clamp-3">
              {type.description}
            </p>
          )}

          {/* Amenities List */}
          {type.amenities && type.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {type.amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="text-[9px] uppercase font-bold text-muted border border-border/40 px-2 py-0.5 rounded-badge bg-background/50 flex items-center gap-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                  {amenity}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Actions section */}
      <div className="border-t border-border/15 bg-surface/5 px-5 py-3 flex flex-wrap items-center justify-between gap-3 min-h-[52px]">
        <span className="text-[10px] text-muted font-mono whitespace-nowrap">
          Created: {format(new Date(type.createdAt), "MMM d, yyyy")}
        </span>

        <div className="flex items-center gap-1.5 flex-wrap ml-auto">
          {!isConfirmingDeactivate ? (
            <>
              <Button
                variant="outline"
                size="xs"
                onClick={() => onEdit(type)}
                className="h-8 font-bold text-[10px] flex items-center gap-1"
              >
                <Edit className="size-3.5" /> Edit
              </Button>
              
              {type.isActive ? (
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setDeactivateConfirmId(type.id)}
                  className="h-8 font-bold text-[10px] text-danger border-danger/25 hover:bg-[#F9EBEB] hover:text-danger flex items-center gap-1"
                >
                  <Trash className="size-3.5" /> Deactivate
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => onToggleActive(type)}
                  className="h-8 font-bold text-[10px] text-success border-success/25 hover:bg-[#EBF3EE] hover:text-success flex items-center gap-1"
                >
                  Activate
                </Button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-1.5 bg-[#F9EBEB] border border-danger/10 rounded px-2 py-0.5 text-xs flex-wrap">
              <span className="text-[9px] text-danger font-bold uppercase tracking-wider mr-1">
                Deactivate?
              </span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onDeactivate(type.id)}
                className="bg-danger text-foreground text-[9px] font-bold px-2 py-0.5 rounded uppercase hover:bg-opacity-90 transition-all cursor-pointer"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setDeactivateConfirmId(null)}
                className="bg-surface border border-border text-secondary text-[9px] font-bold px-2 py-0.5 rounded uppercase hover:bg-surface/80 transition-all cursor-pointer"
              >
                No
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
