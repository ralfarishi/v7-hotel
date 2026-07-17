import { db } from "@/db";
import { pricingRules, rooms, roomTypes, hotelSettings } from "@/db/schema";
import { seedSettings } from "./settings";
import { seedRooms } from "./rooms";
import { seedPricing } from "./pricing";

const main = async () => {
	console.log("Starting database data seed...");

	// Clean up existing data in reverse order of foreign keys
	console.log("Cleaning up existing data...");
	await db.delete(pricingRules);
	await db.delete(rooms);
	await db.delete(roomTypes);
	await db.delete(hotelSettings);
	console.log("Cleanup complete.");

	// Seed settings
	await seedSettings(db);

	// Seed room types & rooms
	await seedRooms(db);

	// Seed pricing rules
	await seedPricing(db);

	console.log("Database data seed complete.");
};

main()
	.then(() => process.exit(0))
	.catch((err) => {
		console.error("Seeding failed:", err);
		process.exit(1);
	});

