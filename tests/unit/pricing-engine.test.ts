import { describe, it, expect } from "vitest";
import { resolveNightlyRates, PricingRuleInput } from "@/lib/pricing-engine.pure";

// Convenience factory: creates a Monday (2024-06-03) → Wednesday (2024-06-05) stay (2 nights)
const MON = new Date("2024-06-03T00:00:00.000Z"); // Monday
const WED = new Date("2024-06-05T00:00:00.000Z"); // checkout (exclusive)
const BASE_PRICE = 200;

const makeWeekendRule = (overrides: Partial<PricingRuleInput> = {}): PricingRuleInput => ({
  id: "rule-weekend-1",
  ruleType: "weekend",
  rateAmount: "300",
  daysOfWeek: [0, 6], // Sunday, Saturday
  startDate: null,
  endDate: null,
  priority: 1,
  isActive: true,
  ...overrides,
});

const makeSeasonalRule = (overrides: Partial<PricingRuleInput> = {}): PricingRuleInput => ({
  id: "rule-seasonal-1",
  ruleType: "seasonal",
  rateAmount: "350",
  daysOfWeek: null,
  startDate: new Date("2024-06-01"),
  endDate: new Date("2024-06-30"),
  priority: 2,
  isActive: true,
  ...overrides,
});

describe("resolveNightlyRates", () => {
  describe("base price fallback", () => {
    it("returns base price for every night when no rules match", () => {
      const result = resolveNightlyRates(BASE_PRICE, [], MON, WED);

      expect(result.totalPrice).toBe(400); // 2 nights × $200
      expect(result.breakdown).toHaveLength(2);
      result.breakdown.forEach((night) => {
        expect(night.price).toBe(BASE_PRICE);
        expect(night.ruleType).toBe("base");
        expect(night.appliedRuleId).toBeNull();
      });
    });

    it("ignores inactive rules and falls back to base price", () => {
      const inactiveRule = makeWeekendRule({
        daysOfWeek: [1], // Monday
        isActive: false,
      });

      const result = resolveNightlyRates(BASE_PRICE, [inactiveRule], MON, WED);

      expect(result.totalPrice).toBe(400);
      result.breakdown.forEach((night) => expect(night.ruleType).toBe("base"));
    });

    it("returns empty breakdown and zero total when checkIn >= checkOut", () => {
      const result = resolveNightlyRates(BASE_PRICE, [], WED, MON);
      expect(result.totalPrice).toBe(0);
      expect(result.breakdown).toHaveLength(0);
    });

    it("returns single night when checkIn and checkOut are 1 day apart", () => {
      const checkOut = new Date("2024-06-04T00:00:00.000Z"); // Tuesday
      const result = resolveNightlyRates(BASE_PRICE, [], MON, checkOut);
      expect(result.breakdown).toHaveLength(1);
    });
  });

  describe("weekend rule", () => {
    it("applies weekend rate only on matching days", () => {
      // Friday June 7 → Monday June 10 (3 nights: Fri, Sat, Sun)
      const fri = new Date("2024-06-07T00:00:00.000Z");
      const mon = new Date("2024-06-10T00:00:00.000Z");
      const weekendRule = makeWeekendRule({ daysOfWeek: [0, 5, 6] }); // Fri, Sat, Sun

      const result = resolveNightlyRates(BASE_PRICE, [weekendRule], fri, mon);

      expect(result.breakdown).toHaveLength(3);
      result.breakdown.forEach((night) => {
        expect(night.price).toBe(300);
        expect(night.ruleType).toBe("weekend");
      });
    });

    it("does not apply weekend rate on non-matching weekdays", () => {
      const monRule = makeWeekendRule({ daysOfWeek: [0, 6] }); // Sun, Sat only

      const result = resolveNightlyRates(BASE_PRICE, [monRule], MON, WED);

      // Mon and Tue don't match Sun/Sat → base price
      result.breakdown.forEach((night) => {
        expect(night.ruleType).toBe("base");
        expect(night.price).toBe(BASE_PRICE);
      });
    });
  });

  describe("seasonal rule", () => {
    it("applies seasonal rate for nights within date range", () => {
      const rule = makeSeasonalRule(); // covers all of June

      const result = resolveNightlyRates(BASE_PRICE, [rule], MON, WED);

      expect(result.totalPrice).toBe(700); // 2 × $350
      result.breakdown.forEach((night) => {
        expect(night.price).toBe(350);
        expect(night.ruleType).toBe("seasonal");
      });
    });

    it("does not apply seasonal rate outside the date range", () => {
      const julyStay = new Date("2024-07-01T00:00:00.000Z");
      const julyOut = new Date("2024-07-03T00:00:00.000Z");
      const rule = makeSeasonalRule(); // covers June only

      const result = resolveNightlyRates(BASE_PRICE, [rule], julyStay, julyOut);

      result.breakdown.forEach((night) => expect(night.ruleType).toBe("base"));
    });
  });

  describe("priority and tie-breaking", () => {
    it("selects the higher-priority rule when two rules match the same night", () => {
      // Both seasonal rules cover June; priority 2 should win over priority 1
      const lowPriority = makeSeasonalRule({ id: "rule-a", priority: 1, rateAmount: "250" });
      const highPriority = makeSeasonalRule({ id: "rule-b", priority: 2, rateAmount: "400" });

      const result = resolveNightlyRates(BASE_PRICE, [lowPriority, highPriority], MON, WED);

      result.breakdown.forEach((night) => {
        expect(night.price).toBe(400);
        expect(night.appliedRuleId).toBe("rule-b");
      });
    });

    it("breaks ties by larger rule ID when priorities are equal", () => {
      const ruleA = makeSeasonalRule({ id: "rule-aaa", priority: 1, rateAmount: "250" });
      const ruleB = makeSeasonalRule({ id: "rule-zzz", priority: 1, rateAmount: "400" });

      const result = resolveNightlyRates(BASE_PRICE, [ruleA, ruleB], MON, WED);

      result.breakdown.forEach((night) => {
        expect(night.price).toBe(400);
        expect(night.appliedRuleId).toBe("rule-zzz");
      });
    });

    it("prefers weekend rule over seasonal rule when weekend has higher priority", () => {
      const monTue = new Date("2024-06-03T00:00:00.000Z");
      const thu = new Date("2024-06-06T00:00:00.000Z");

      // Cover Mon-Wed with seasonal; Mon with weekend (high priority)
      const weekendRule = makeWeekendRule({
        id: "rule-weekend",
        daysOfWeek: [1], // Monday
        rateAmount: "500",
        priority: 10,
      });
      const seasonalRule = makeSeasonalRule({ id: "rule-seasonal", priority: 1, rateAmount: "350" });

      const result = resolveNightlyRates(BASE_PRICE, [weekendRule, seasonalRule], monTue, thu);

      // Monday: weekend rule (priority 10) wins → $500
      // Tuesday, Wednesday: seasonal rule → $350
      expect(result.breakdown[0].price).toBe(500);
      expect(result.breakdown[0].ruleType).toBe("weekend");
      expect(result.breakdown[1].price).toBe(350);
      expect(result.breakdown[2].price).toBe(350);
    });
  });

  describe("totalPrice precision", () => {
    it("rounds totalPrice to 2 decimal places", () => {
      // $200.001 per night × 3 nights would be 600.003 without rounding
      const result = resolveNightlyRates(
        200.001,
        [],
        new Date("2024-06-03"),
        new Date("2024-06-06")
      );

      const decimalPlaces = result.totalPrice.toString().split(".")[1]?.length ?? 0;
      expect(decimalPlaces).toBeLessThanOrEqual(2);
    });
  });
});
