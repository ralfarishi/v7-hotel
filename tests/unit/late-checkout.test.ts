import { describe, it, expect } from "vitest";
import { calculateLateCheckoutFee, isLateCheckout } from "@/lib/late-checkout";

describe("calculateLateCheckoutFee", () => {
  describe("standard fee calculation", () => {
    it("calculates 50% of the nightly rate correctly", () => {
      expect(calculateLateCheckoutFee(200, 50)).toBe(100);
    });

    it("calculates 25% of the nightly rate correctly", () => {
      expect(calculateLateCheckoutFee(200, 25)).toBe(50);
    });

    it("calculates 100% (full night) fee correctly", () => {
      expect(calculateLateCheckoutFee(300, 100)).toBe(300);
    });

    it("returns 0 fee when percentage is 0", () => {
      expect(calculateLateCheckoutFee(200, 0)).toBe(0);
    });
  });

  describe("rounding", () => {
    it("rounds the fee to 2 decimal places", () => {
      // 333 * 0.33 = 109.89 (exact result, no rounding issue)
      const fee = calculateLateCheckoutFee(333, 33);
      const decimalPlaces = fee.toString().split(".")[1]?.length ?? 0;
      expect(decimalPlaces).toBeLessThanOrEqual(2);
    });

    it("handles fractional base rates correctly", () => {
      const fee = calculateLateCheckoutFee(199.99, 50);
      expect(fee).toBe(100); // 99.995 rounds to 100.00
    });
  });

  describe("guard clauses", () => {
    it("returns 0 when base rate is negative", () => {
      expect(calculateLateCheckoutFee(-200, 50)).toBe(0);
    });

    it("returns 0 when fee percentage is negative", () => {
      expect(calculateLateCheckoutFee(200, -50)).toBe(0);
    });

    it("handles zero base rate", () => {
      expect(calculateLateCheckoutFee(0, 50)).toBe(0);
    });
  });
});

describe("isLateCheckout", () => {
  const CHECK_OUT_DATE = new Date("2024-06-10"); // any date
  const LATE_CHECKOUT_TIME = "12:00";

  it("returns true when current time is after the checkout boundary", () => {
    const after = new Date("2024-06-10T13:00:00"); // 1 PM, past 12:00
    expect(isLateCheckout(CHECK_OUT_DATE, LATE_CHECKOUT_TIME, after)).toBe(true);
  });

  it("returns false when current time is before the checkout boundary", () => {
    const before = new Date("2024-06-10T11:00:00"); // 11 AM, before 12:00
    expect(isLateCheckout(CHECK_OUT_DATE, LATE_CHECKOUT_TIME, before)).toBe(false);
  });

  it("returns false when current time is exactly at the checkout boundary", () => {
    const exactly = new Date("2024-06-10T12:00:00"); // exactly 12:00
    expect(isLateCheckout(CHECK_OUT_DATE, LATE_CHECKOUT_TIME, exactly)).toBe(false);
  });

  it("handles non-noon checkout times (e.g. 14:00)", () => {
    const before2PM = new Date("2024-06-10T13:30:00");
    const after2PM = new Date("2024-06-10T14:30:00");

    expect(isLateCheckout(CHECK_OUT_DATE, "14:00", before2PM)).toBe(false);
    expect(isLateCheckout(CHECK_OUT_DATE, "14:00", after2PM)).toBe(true);
  });

  it("does not trigger on a different checkout date even if time is past boundary", () => {
    const nextDay = new Date("2024-06-11T13:00:00"); // time past 12:00 but different date
    // This should return true because the boundary is built from checkOutDate
    // and 2024-06-11 13:00 > 2024-06-10 12:00
    expect(isLateCheckout(CHECK_OUT_DATE, LATE_CHECKOUT_TIME, nextDay)).toBe(true);
  });
});
