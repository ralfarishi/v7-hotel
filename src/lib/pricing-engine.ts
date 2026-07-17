import { db } from "@/db";
import { pricingRules, roomTypes } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { resolveNightlyRates } from "./pricing-engine.pure";

export type { NightlyRateBreakdown, PricingResult } from "./pricing-engine.pure";

/**
 * Calculates the nightly rates for a room type over a specific date range.
 * Fetches the room base price and active pricing rules from the DB, then
 * delegates rate resolution to the pure resolveNightlyRates helper.
 *
 * Note: checkOutDate is exclusive — guests check out on this day and do not pay for it.
 */
export const calculatePricing = async (
  roomTypeId: string,
  checkInDate: Date,
  checkOutDate: Date
) => {
  const roomTypeRows = await db
    .select()
    .from(roomTypes)
    .where(eq(roomTypes.id, roomTypeId))
    .limit(1);

  if (roomTypeRows.length === 0) {
    throw new Error(`Room type with ID ${roomTypeId} not found`);
  }

  const basePrice = parseFloat(roomTypeRows[0].basePrice);

  const rules = await db
    .select()
    .from(pricingRules)
    .where(
      and(
        eq(pricingRules.roomTypeId, roomTypeId),
        eq(pricingRules.isActive, true)
      )
    );

  return resolveNightlyRates(basePrice, rules, checkInDate, checkOutDate);
};
