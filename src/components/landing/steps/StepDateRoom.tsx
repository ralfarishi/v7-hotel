"use client";

import React from "react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { ArrowRight } from "iconoir-react";
import { Button } from "@/components/ui/button";

interface RoomType {
  id: string;
  name: string;
  basePrice: number;
  calculatedPrice: number;
  totalPrice?: number;
  baseTotalPrice?: number;
  nightsCount?: number;
  hasOverride: boolean;
  appliedRuleType: "weekend" | "seasonal" | "mixed" | null;
  description: string | null;
  capacity: number;
  availableCount: number;
}

interface StepDateRoomProps {
  checkIn: string;
  setCheckIn: (val: string) => void;
  checkOut: string;
  setCheckOut: (val: string) => void;
  capacity: string;
  setCapacity: (val: string) => void;
  selectedRoomType: { id: string; name: string; basePrice: number } | null;
  setSelectedRoomType: (val: { id: string; name: string; basePrice: number } | null) => void;
  availableRooms: RoomType[] | undefined;
  isAvailabilityLoading: boolean;
  todayString: string;
  isDateRangeInvalid: boolean;
  submitError: string | null;
  nextStep: () => void;
}

export function StepDateRoom({
  checkIn,
  setCheckIn,
  checkOut,
  setCheckOut,
  capacity,
  setCapacity,
  selectedRoomType,
  setSelectedRoomType,
  availableRooms,
  isAvailabilityLoading,
  todayString,
  isDateRangeInvalid,
  submitError,
  nextStep,
}: StepDateRoomProps) {
  return (
    <LazyMotion features={domAnimation}>
    <m.div
      key="step1"
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 16 }}
      className="flex flex-col gap-6"
    >
      <h2 className="font-display text-h2 text-secondary font-semibold">
        Select Dates & Room Type
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-surface/30 p-4 rounded-xl border border-border/30 items-end">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-om2xx5" className="text-xs uppercase tracking-widest text-muted font-bold">Check-In</label>
          <input id="field-om2xx5"
            type="date"
            data-testid="input-check-in"
            value={checkIn}
            onChange={(e) => {
              setCheckIn(e.target.value);
              setSelectedRoomType(null);
            }}
            className={`w-full bg-background border rounded-input px-3 py-2 text-sm text-secondary font-medium transition-colors ${
              checkIn && checkIn < todayString ? "border-danger" : "border-border/60"
            }`}
          />
          {checkIn && checkIn < todayString && (
            <span data-testid="error-check-in" className="text-xs text-danger font-semibold mt-1">
              Check-in date cannot be in the past
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-u2anbz" className="text-xs uppercase tracking-widest text-muted font-bold">Check-Out</label>
          <input id="field-u2anbz"
            type="date"
            data-testid="input-check-out"
            value={checkOut}
            onChange={(e) => {
              setCheckOut(e.target.value);
              setSelectedRoomType(null);
            }}
            className={`w-full bg-background border rounded-input px-3 py-2 text-sm text-secondary font-medium transition-colors ${
              checkIn && checkOut && checkOut <= checkIn ? "border-danger" : "border-border/60"
            }`}
          />
          {checkIn && checkOut && checkOut <= checkIn && (
            <span data-testid="error-check-out" className="text-xs text-danger font-semibold mt-1">
              Check-out date must be after check-in date
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-yn1qjo" className="text-xs uppercase tracking-widest text-muted font-bold">Capacity</label>
          <select id="field-yn1qjo"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="w-full bg-background border border-border/60 rounded-input px-3 py-2 text-sm text-secondary font-medium"
          >
            <option value="1">1 Guest</option>
            <option value="2">2 Guests</option>
            <option value="3">3 Guests</option>
            <option value="4">4 Guests</option>
          </select>
        </div>

        <Button
          type="button"
          data-testid="btn-search-rooms"
          disabled={isDateRangeInvalid}
          className="w-full h-10 font-bold uppercase tracking-wider text-xs"
        >
          Search Rooms
        </Button>
      </div>

      {/* Room Vacancy Results */}
      {checkIn && checkOut ? (
        <div className="flex flex-col gap-4 mt-2">
          <h3 className="text-xs uppercase tracking-widest text-muted font-bold">Available Accommodations</h3>
          
          {isAvailabilityLoading ? (
            <div className="flex flex-col gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="h-24 bg-surface/30 animate-pulse rounded-card border border-border/30" />
              ))}
            </div>
          ) : availableRooms && availableRooms.length > 0 ? (
            <div className="flex flex-col gap-4">
              {availableRooms.reduce<React.JSX.Element[]>((acc, room) => {
                if (room.capacity < Number(capacity)) return acc;
                acc.push(
                  <div
                    key={room.id}
                    onClick={() =>
                      room.availableCount > 0 &&
                      setSelectedRoomType({ id: room.id, name: room.name, basePrice: room.calculatedPrice })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (room.availableCount > 0) {
                          setSelectedRoomType({ id: room.id, name: room.name, basePrice: room.calculatedPrice });
                        }
                      }
                    }}
                    tabIndex={room.availableCount > 0 ? 0 : -1}
                    role="button"
                    aria-pressed={selectedRoomType?.id === room.id}
                    className={`w-full text-left border p-5 rounded-card flex flex-col sm:flex-row items-stretch justify-between gap-4 cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      selectedRoomType?.id === room.id
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : room.availableCount === 0
                        ? "opacity-50 border-border/40 bg-surface/20 cursor-not-allowed"
                        : "border-border/60 bg-foreground hover:border-border hover:shadow-card"
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <h4 className="font-display text-h3 text-secondary font-semibold">
                        {room.name}
                      </h4>
                      <p className="text-xs text-muted line-clamp-1 max-w-xl">{room.description}</p>
                      <div className="flex gap-4 text-xs text-muted mt-1 font-medium">
                        <span>Max Capacity: {room.capacity} guests</span>
                        <span>•</span>
                        <span>Available Rooms: {room.availableCount} left</span>
                      </div>
                    </div>
                    
                    <div className="flex sm:flex-col items-end justify-between sm:justify-center gap-2 border-t sm:border-t-0 sm:border-l border-border/30 pt-3 sm:pt-0 sm:pl-6 min-w-[150px]">
                      <div className="text-right flex flex-col items-end gap-1">
                        <span className="text-xs text-muted block uppercase tracking-wider font-semibold">
                          {room.nightsCount && room.nightsCount > 0
                            ? `Total (${room.nightsCount} night${room.nightsCount > 1 ? "s" : ""})`
                            : "Nightly Rate"}
                        </span>
                        {room.hasOverride ? (
                          <div className="flex flex-col items-end gap-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap justify-end">
                              <span className="line-through text-muted/80 text-xs">
                                Rp {(room.baseTotalPrice || room.basePrice).toLocaleString("id-ID")}
                              </span>
                              <span className="font-semibold text-primary">
                                Rp {(room.totalPrice || room.calculatedPrice).toLocaleString("id-ID")}
                              </span>
                            </div>
                            <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold uppercase tracking-wider block mt-0.5 whitespace-nowrap">
                              {room.appliedRuleType === "weekend" && "Weekend Rate"}
                              {room.appliedRuleType === "seasonal" && "Seasonal Rate"}
                              {room.appliedRuleType === "mixed" && "Special Rates"}
                            </span>
                          </div>
                        ) : (
                          <span className="font-semibold text-secondary">
                            Rp {(room.totalPrice || room.basePrice).toLocaleString("id-ID")}
                          </span>
                        )}
                      </div>
                      <Button
                        type="button"
                        data-testid="btn-select-room"
                        size="xs"
                        disabled={room.availableCount === 0}
                        variant={selectedRoomType?.id === room.id ? "default" : "outline"}
                      >
                        {selectedRoomType?.id === room.id ? "Selected" : "Select Room"}
                      </Button>
                    </div>
                  </div>
                );
                return acc;
              }, [])}
            </div>
          ) : (
            <div className="text-center p-8 bg-surface/10 border border-border/40 rounded-card text-muted text-sm font-medium">
              No vacant rooms match your search parameters. Please try other dates.
            </div>
          )}
        </div>
      ) : (
        <div className="text-center p-12 bg-surface/10 border border-border/40 rounded-card text-muted text-sm font-medium">
          Please enter check-in and check-out dates to browse room vacancies.
        </div>
      )}

      {submitError && <span className="text-xs text-danger font-semibold uppercase tracking-wider">{submitError}</span>}

      <div className="flex justify-end border-t border-border/30 pt-6 mt-4">
        <Button onClick={nextStep} disabled={!selectedRoomType || isDateRangeInvalid} data-testid="btn-next-step">
          Next Step <ArrowRight className="size-4 ml-1" />
        </Button>
      </div>
    </m.div>
    </LazyMotion>
  );
}
