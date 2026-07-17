import { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";

export const seedSettings = async (db: PostgresJsDatabase<typeof schema>) => {
  console.log("Seeding hotel settings...");
  await db.insert(schema.hotelSettings).values([
    { key: "hotel_name", value: "v7 Hotel", description: "Display name of the hotel" },
    { key: "currency", value: "IDR", description: "Currency code (e.g. IDR, USD)" },
    { key: "currency_symbol", value: "Rp", description: "Currency symbol (e.g. Rp, $)" },
    { key: "currency_locale", value: "id-ID", description: "Locale for currency formatting (e.g. id-ID, en-US)" },
    { key: "tax_enabled", value: "true", description: "Whether tax is applied to bookings and charges" },
    { key: "tax_name", value: "PPN", description: "Name of the tax (e.g. PPN, VAT, GST)" },
    { key: "tax_rate", value: "11.00", description: "Tax rate percentage (e.g. 11.00 for 11%)" },
    { key: "tax_inclusive", value: "false", description: "Whether room prices are tax-inclusive" },
    { key: "time_standard_checkin", value: "14:00", description: "Standard check-in time" },
    { key: "time_standard_checkout", value: "12:00", description: "Standard check-out time" },
    { key: "early_checkin_full_cutoff", value: "08:00", description: "Before this time: 100% early check-in fee" },
    { key: "early_checkin_half_cutoff", value: "12:00", description: "Before this time: 50% early check-in fee" },
    { key: "unsecured_release_time", value: "18:00", description: "Time to auto-release unpaid check-ins (e.g., 18:00 on check-in day)" },
    { key: "guaranteed_release_time", value: "02:00", description: "Time to auto-release paid no-shows (e.g., 02:00 the day after check-in)" },
    { key: "late_checkout_grace_cutoff", value: "13:00", description: "Free grace period ends at this time" },
    { key: "late_checkout_half_cutoff", value: "18:00", description: "50% late checkout fee applies between grace and this time. After this time, 100% applies." },
    { key: "timezone", value: "Asia/Jakarta", description: "Timezone of the hotel operations" },
    { key: "booking_expiry_hours", value: "24", description: "Hours before a pending booking is auto-cancelled if not confirmed" },
    { key: "hotel_terms_conditions", value: "# Terms & Conditions\n\n1. **Check-in/Check-out**\nStandard check-in is at 2:00 PM and check-out is at 12:00 PM.\n\n2. **Early Check-in**\nSubject to availability. Arrivals before 8:00 AM incur a 100% night charge. Arrivals between 8:00 AM and 12:00 PM incur a 50% half-day charge.\n\n3. **Late Check-out**\nGrace period until 1:00 PM. Check-outs between 1:00 PM and 6:00 PM incur a 50% charge. Past 6:00 PM incurs a full night charge.\n\n4. **Early Departure**\nFor flexible rates, departing before the scheduled check-out date incurs a 1-night early departure penalty. Non-refundable rates forfeit the remaining balance.\n\n5. **Cancellation & No-Show**\nUnsecured bookings are held until 6:00 PM. Guaranteed bookings are held until 2:00 AM the following morning before being marked as No-Show and cancelled.", description: "Markdown text for public Terms and Conditions" }
  ]);
  console.log("  Hotel settings seeded.");
};
