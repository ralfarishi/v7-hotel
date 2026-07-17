import { test, expect, type Page } from "@playwright/test";
import { db } from "../../src/db";
import { rooms } from "../../src/db/schema";
import { eq } from "drizzle-orm";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const HK_EMAIL = process.env.E2E_HK_EMAIL || "housekeeper@v7hotel.com";
const HK_PASSWORD = process.env.E2E_HK_PASSWORD || "password123";

const loginAs = async (page: Page, email: string, password: string) => {
	await page.goto(`${BASE_URL}/login`);
	await page.fill('[data-testid="input-email"]', email);
	await page.fill('[data-testid="input-password"]', password);
	await page.getByTestId("btn-login").click();
	await page.waitForURL(/\/dashboard/, { timeout: 10000 });
};

test.describe("Housekeeping Flow", () => {
	test.use({ viewport: { width: 390, height: 844 } }); // iPhone 14 viewport

	test.beforeAll(async () => {
		// Ensure Room 103 is dirty before starting the project run, respecting the database lifecycle trigger
		const roomRows = await db.select().from(rooms).where(eq(rooms.roomNumber, "103")).limit(1);
		if (roomRows.length > 0) {
			const room = roomRows[0];
			if (room.status !== "dirty") {
				if (room.status === "available" || room.status === "reserved") {
					await db.update(rooms).set({ status: "occupied" }).where(eq(rooms.id, room.id));
					await db.update(rooms).set({ status: "dirty" }).where(eq(rooms.id, room.id));
				} else if (room.status === "occupied") {
					await db.update(rooms).set({ status: "dirty" }).where(eq(rooms.id, room.id));
				}
			}
		}
	});

	test.beforeEach(async ({ page }) => {
		page.on("console", (msg) => console.log(`[browser] ${msg.type()}: ${msg.text()}`));
		page.on("response", async (response) => {
			if (response.status() >= 400) {
				console.log(`[HTTP ERROR] ${response.status()} ${response.url()}`);
				try {
					const text = await response.text();
					console.log(`[HTTP ERROR BODY] ${text.slice(0, 1000)}`);
				} catch {
					console.log(`[HTTP ERROR BODY] (failed to read body)`);
				}
			}
		});
		await loginAs(page, HK_EMAIL, HK_PASSWORD);
	});

	test("housekeeping dashboard only shows dirty rooms", async ({ page }) => {
		await page.goto(`${BASE_URL}/dashboard/housekeeping`);

		const roomCards = page.getByTestId("room-card");
		const count = await roomCards.count();

		for (let i = 0; i < count; i++) {
			const statusBadge = roomCards.nth(i).getByTestId("room-status-badge");
			await expect(statusBadge).toContainText(/dirty/i);
		}
	});

	test("housekeeping can mark a dirty room as available", async ({ page }) => {
		await page.goto(`${BASE_URL}/dashboard/housekeeping`);

		const firstRoom = page.getByTestId("room-card").first();
		await expect(firstRoom).toBeVisible();

		const roomNumberText = await firstRoom.locator("span.font-mono").innerText(); // e.g. "Room 103"

		const markCleanBtn = firstRoom.getByTestId("btn-mark-clean");
		await expect(markCleanBtn).toBeVisible();
		await markCleanBtn.click();

		// Room card should disappear from the list after marking clean
		await expect(
			page.locator(`[data-testid="room-card"]:has-text("${roomNumberText}")`),
		).toBeHidden({ timeout: 15000 });
	});

	test("housekeeping cannot access other dashboard sections", async ({ page }) => {
		await page.goto(`${BASE_URL}/dashboard/bookings`);
		// Should be redirected away or show access denied
		await expect(page).not.toHaveURL(/\/dashboard\/bookings/);
	});

	test("touch targets meet minimum 44px height requirement", async ({ page }) => {
		await page.goto(`${BASE_URL}/dashboard/housekeeping`);

		const markCleanBtns = page.getByTestId("btn-mark-clean");
		const count = await markCleanBtns.count();

		if (count > 0) {
			const box = await markCleanBtns.first().boundingBox();
			expect(box?.height).toBeGreaterThanOrEqual(44);
		}
	});
});

