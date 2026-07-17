import { describe, it, expect } from "vitest";
import { generateBookingRef } from "@/lib/booking-ref";

describe("generateBookingRef", () => {
  const VALID_CHARS = new Set("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789");

  describe("format", () => {
    it("returns a string with the HTL- prefix", () => {
      const ref = generateBookingRef();
      expect(ref.startsWith("HTL-")).toBe(true);
    });

    it("has total length of 12 characters (HTL- + 8 alphanumeric)", () => {
      const ref = generateBookingRef();
      expect(ref).toHaveLength(12);
    });

    it("matches the pattern HTL-[A-Z0-9]{8}", () => {
      const ref = generateBookingRef();
      expect(ref).toMatch(/^HTL-[A-Z0-9]{8}$/);
    });

    it("contains only valid characters in the suffix", () => {
      for (let i = 0; i < 100; i++) {
        const ref = generateBookingRef();
        const suffix = ref.slice(4); // remove "HTL-"
        for (const char of suffix) {
          expect(VALID_CHARS.has(char)).toBe(true);
        }
      }
    });
  });

  describe("uniqueness", () => {
    it("generates unique references across 1000 calls", () => {
      const refs = new Set<string>();
      for (let i = 0; i < 1000; i++) {
        refs.add(generateBookingRef());
      }
      // Allowing for an astronomically-unlikely collision (36^8 ≈ 2.8 trillion)
      expect(refs.size).toBe(1000);
    });
  });
});
