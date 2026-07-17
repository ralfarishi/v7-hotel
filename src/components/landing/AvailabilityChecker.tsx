"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { Calendar, User } from "iconoir-react";
import { Button } from "@/components/ui/button";

/** Returns a date string (YYYY-MM-DD) offset by `offset` days from today. */
const getTomorrowString = (offset = 1) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().split("T")[0];
};

/**
 * A search widget on the landing page for check-in/out dates and guest count.
 * Redirects the user to the booking page with query params on submit.
 */
export function AvailabilityChecker() {
  const router = useRouter();

  const [checkIn, setCheckIn] = useState(() => getTomorrowString(1));
  const [checkOut, setCheckOut] = useState(() => getTomorrowString(2));
  const [todayString] = useState(() => new Date().toISOString().split("T")[0]);
  const [capacity, setCapacity] = useState("2");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const start = new Date(checkIn);
    const end = new Date(checkOut);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      setError("Please select valid dates");
      return;
    }

    if (start >= end) {
      setError("Check-out date must be after check-in date");
      return;
    }

    // Redirect to booking flow with prefilled search parameters
    router.push(
      `/booking?checkIn=${checkIn}&checkOut=${checkOut}&capacity=${capacity}`
    );
  };

  return (
    <LazyMotion features={domAnimation}>
    <m.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-5xl mx-auto px-6 relative z-25 -mt-16 md:-mt-24"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-foreground border border-border/80 rounded-card shadow-modal p-6 md:p-8 flex flex-col gap-4"
      >
        <div className="flex flex-col md:flex-row items-stretch gap-6">
          {/* Check In Date */}
          <div className="flex-1 flex flex-col gap-1.5">
            <label htmlFor="field-8ie4dk" className="text-xs uppercase tracking-widest text-muted font-bold flex items-center gap-1.5">
              <Calendar className="size-3.5 text-primary" /> Check-In
            </label>
            <input id="field-8ie4dk"
              type="date"
              value={checkIn}
              min={todayString}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full bg-background border border-border/70 rounded-input px-4 py-2.5 text-sm text-secondary font-medium focus-visible:outline-none focus-visible:border-primary"
              required
            />
          </div>

          {/* Check Out Date */}
          <div className="flex-1 flex flex-col gap-1.5">
            <label htmlFor="field-pt628y" className="text-xs uppercase tracking-widest text-muted font-bold flex items-center gap-1.5">
              <Calendar className="size-3.5 text-primary" /> Check-Out
            </label>
            <input id="field-pt628y"
              type="date"
              value={checkOut}
              min={checkIn || todayString}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full bg-background border border-border/70 rounded-input px-4 py-2.5 text-sm text-secondary font-medium focus-visible:outline-none focus-visible:border-primary"
              required
            />
          </div>

          {/* Guests Capacity */}
          <div className="w-full md:w-44 flex flex-col gap-1.5">
            <label htmlFor="field-3k0n9n" className="text-xs uppercase tracking-widest text-muted font-bold flex items-center gap-1.5">
              <User className="size-3.5 text-primary" /> Guests
            </label>
            <select id="field-3k0n9n"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full bg-background border border-border/70 rounded-input px-4 py-2.5 text-sm text-secondary font-medium focus-visible:outline-none focus-visible:border-primary"
            >
              <option value="1">1 Guest</option>
              <option value="2">2 Guests</option>
              <option value="3">3 Guests</option>
              <option value="4">4 Guests</option>
              <option value="5">5+ Guests</option>
            </select>
          </div>

          {/* Submit Button */}
          <div className="flex items-end">
            <Button type="submit" className="w-full md:w-auto h-[42px] px-8">
              Search Stay
            </Button>
          </div>
        </div>

        {error && (
          <span className="text-xs text-danger font-semibold uppercase tracking-wider mt-1">
            * {error}
          </span>
        )}
      </form>
    </m.div>
    </LazyMotion>
  );
}
