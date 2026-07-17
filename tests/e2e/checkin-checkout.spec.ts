import { test, expect, type Page } from "@playwright/test";

/**
 * E2E: Dashboard check-in / check-out lifecycle with extra charges.
 * Covers: receptionist logs in → finds pending booking → confirms → checks in →
 *         adds extra charge → checks out → invoice is generated.
 */

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const RECEPTIONIST_EMAIL = process.env.E2E_RECEPTIONIST_EMAIL || "receptionist@v7hotel.com";
const RECEPTIONIST_PASSWORD = process.env.E2E_RECEPTIONIST_PASSWORD || "password123";

const loginAs = async (page: Page, email: string, password: string) => {
	await page.goto(`${BASE_URL}/login`);
	await page.fill('[data-testid="input-email"]', email);
	await page.fill('[data-testid="input-password"]', password);
	await page.getByTestId("btn-login").click();
	await page.waitForURL(/\/dashboard/, { timeout: 10000 });
};

test.describe("Dashboard Check-in / Check-out Lifecycle", () => {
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
		await loginAs(page, RECEPTIONIST_EMAIL, RECEPTIONIST_PASSWORD);
	});

	test("dashboard loads and shows bookings table", async ({ page }) => {
		await page.goto(`${BASE_URL}/dashboard/bookings`);
		await expect(page.getByTestId("bookings-table")).toBeVisible();
	});

	test("receptionist can confirm a pending booking", async ({ page }) => {
		await page.goto(`${BASE_URL}/dashboard/bookings`);

		// Find first pending booking row
		const pendingRow = page.getByTestId("booking-row-pending").first();
		await pendingRow.getByTestId("btn-view-booking").click();

		await page.getByTestId("btn-confirm-booking").click();
		const statusBadge = page.getByTestId("booking-status-badge");
		await expect(statusBadge).toContainText(/confirmed/i);
	});

	test("receptionist can check in a confirmed booking", async ({ page }) => {
		await page.goto(`${BASE_URL}/dashboard/bookings`);

		const confirmedRow = page.getByTestId("booking-row-confirmed").first();
		await confirmedRow.getByTestId("btn-view-booking").click();

		await page.getByTestId("btn-check-in").click();
		const statusBadge = page.getByTestId("booking-status-badge");
		await expect(statusBadge).toContainText(/checked\s*in/i);
	});

	test("receptionist can add an extra charge to a checked-in booking", async ({ page }) => {
		await page.goto(`${BASE_URL}/dashboard/bookings`);

		const checkedInRow = page.getByTestId("booking-row-checked_in").first();
		await checkedInRow.getByTestId("btn-view-booking").click();

		await page.getByTestId("btn-add-charge").click();

		await page.selectOption('[data-testid="select-charge-type"]', "room_service");
		await page.fill('[data-testid="input-charge-description"]', "Late night room service");
		await page.fill('[data-testid="input-charge-amount"]', "45.00");
		await page.getByTestId("btn-save-charge").click();

		await expect(page.getByTestId("extra-charges-list")).toContainText(/room\s*service/i);
	});

	test("receptionist can check out and trigger invoice generation", async ({ page }) => {
		await page.goto(`${BASE_URL}/dashboard/bookings`);

		const checkedInRow = page.getByTestId("booking-row-checked_in").first();
		await checkedInRow.getByTestId("btn-view-booking").click();

		await page.getByTestId("btn-check-out").click();

		// Confirmation modal
		await page.getByTestId("btn-confirm-check-out").click();

		const statusBadge = page.getByTestId("booking-status-badge");
		await expect(statusBadge).toContainText(/checked\s*out/i);

		// Invoice download link should appear
		await expect(page.getByTestId("btn-download-invoice")).toBeVisible({ timeout: 15000 });
	});
});

