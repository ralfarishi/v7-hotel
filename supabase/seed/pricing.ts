import { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { typeStandardId, typeDeluxeId, typeSuiteId } from "./rooms";

export const seedPricing = async (db: PostgresJsDatabase<typeof schema>) => {
  console.log("Seeding pricing rules...");
  await db.insert(schema.pricingRules).values([
    {
      roomTypeId: typeStandardId,
      ruleType: "weekend",
      rateAmount: "400000.00",
      daysOfWeek: [5, 6], // Friday, Saturday
      priority: 1,
      isActive: true,
    },
    {
      roomTypeId: typeDeluxeId,
      ruleType: "weekend",
      rateAmount: "700000.00",
      daysOfWeek: [5, 6],
      priority: 1,
      isActive: true,
    },
    {
      roomTypeId: typeSuiteId,
      ruleType: "seasonal",
      rateAmount: "1500000.00",
      startDate: new Date("2026-12-20T00:00:00Z"),
      endDate: new Date("2027-01-05T00:00:00Z"),
      priority: 2,
      isActive: true,
    },
  ]);
  console.log("  Pricing rules created.");
};
