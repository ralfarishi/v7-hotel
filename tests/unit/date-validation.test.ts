import { describe, it, expect } from "vitest";
import { validateBookingDates, countNights } from "@/lib/date-validation";

// Fixed "today" to make all tests deterministic
const TODAY = new Date("2024-06-10T09:00:00.000Z");

const daysFromToday = (n: number): Date => {
  const d = new Date(TODAY);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
};

describe("validateBookingDates", () => {
  describe("valid date ranges", () => {
    it("accepts check-in today with check-out tomorrow", () => {
      const result = validateBookingDates(daysFromToday(0), daysFromToday(1), { today: TODAY });
      expect(result.valid).toBe(true);
    });

    it("accepts check-in tomorrow with check-out in a week", () => {
      const result = validateBookingDates(daysFromToday(1), daysFromToday(7), { today: TODAY });
      expect(result.valid).toBe(true);
    });

    it("accepts a stay exactly at the maxNights boundary", () => {
      const result = validateBookingDates(daysFromToday(1), daysFromToday(31), {
        today: TODAY,
        maxNights: 30,
      });
      expect(result.valid).toBe(true);
    });
  });

  describe("past check-in date rejection", () => {
    it("rejects check-in yesterday", () => {
      const result = validateBookingDates(daysFromToday(-1), daysFromToday(1), { today: TODAY });
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.reason).toMatch(/past/i);
    });

    it("rejects check-in 30 days ago", () => {
      const result = validateBookingDates(daysFromToday(-30), daysFromToday(1), { today: TODAY });
      expect(result.valid).toBe(false);
    });
  });

  describe("minimum stay enforcement (1 night)", () => {
    it("rejects same-day check-in and check-out", () => {
      const sameDay = daysFromToday(1);
      const result = validateBookingDates(sameDay, sameDay, { today: TODAY });
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.reason).toMatch(/1 day/i);
    });

    it("rejects check-out before check-in", () => {
      const result = validateBookingDates(daysFromToday(5), daysFromToday(3), { today: TODAY });
      expect(result.valid).toBe(false);
    });
  });

  describe("maximum stay enforcement", () => {
    it("rejects a stay exceeding maxNights", () => {
      const result = validateBookingDates(daysFromToday(1), daysFromToday(32), {
        today: TODAY,
        maxNights: 30,
      });
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.reason).toMatch(/30 nights/i);
    });
  });
});

describe("countNights", () => {
  it("returns 1 for a one-night stay", () => {
    expect(countNights(daysFromToday(1), daysFromToday(2))).toBe(1);
  });

  it("returns correct count for multi-night stay", () => {
    expect(countNights(daysFromToday(1), daysFromToday(8))).toBe(7);
  });

  it("returns 0 when check-out equals check-in", () => {
    const same = daysFromToday(1);
    expect(countNights(same, same)).toBe(0);
  });

  it("returns 0 when check-out is before check-in", () => {
    expect(countNights(daysFromToday(5), daysFromToday(3))).toBe(0);
  });
});
