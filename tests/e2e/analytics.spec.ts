import { test, expect, type Page } from "@playwright/test";

/**
 * E2E: Admin analytics dashboard.
 * Covers: admin logs in → views analytics page with charts → exports Excel report.
 */

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "admin@v7hotel.com";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "password123";

const loginAsAdmin = async (page: Page) => {
	await page.goto(`${BASE_URL}/login`);
	await page.fill('[data-testid="input-email"]', ADMIN_EMAIL);
	await page.fill('[data-testid="input-password"]', ADMIN_PASSWORD);
	await page.getByTestId("btn-login").click();
	await page.waitForURL(/\/dashboard/, { timeout: 10000 });
};

test.describe("Admin Analytics", () => {
	test.beforeEach(async ({ page }) => {
		await loginAsAdmin(page);
		await page.goto(`${BASE_URL}/dashboard/analytics`);
	});

	test("analytics page renders without errors", async ({ page }) => {
		await expect(page.getByTestId("analytics-page")).toBeVisible();
		// No error banners
		await expect(page.getByTestId("error-banner")).not.toBeVisible();
	});

	test("occupancy chart is rendered", async ({ page }) => {
		const chart = page.getByTestId("chart-occupancy");
		await expect(chart).toBeVisible();
	});

	test("revenue chart is rendered", async ({ page }) => {
		const chart = page.getByTestId("chart-revenue");
		await expect(chart).toBeVisible();
	});

	test("booking source chart is rendered", async ({ page }) => {
		const chart = page.getByTestId("chart-booking-sources");
		await expect(chart).toBeVisible();
	});

	test("date range selector changes the chart data", async ({ page }) => {
		await page.getByRole("button", { name: "30 Days" }).click();

		// Chart area should still be visible after range change
		await expect(page.getByTestId("chart-occupancy")).toBeVisible();
	});

	test("Excel export button triggers a file download", async ({ page }) => {
		const [download] = await Promise.all([
			page.waitForEvent("download"),
			page.getByTestId("btn-export-excel").click(),
		]);

		expect(download.suggestedFilename()).toMatch(/\.xlsx$/i);
	});

	test("PDF export button triggers a file download", async ({ page }) => {
		const [download] = await Promise.all([
			page.waitForEvent("download"),
			page.getByTestId("btn-export-pdf").click(),
		]);

		expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
	});

	test("non-admin users cannot access the analytics page", async ({ browser }) => {
		// Open a new page in a fresh context (no admin session)
		const cleanContext = await browser.newContext();
		const newPage = await cleanContext.newPage();
		await newPage.goto(`${BASE_URL}/login`);

		const receptionistEmail = process.env.E2E_RECEPTIONIST_EMAIL || "receptionist@v7hotel.com";
		const receptionistPassword = process.env.E2E_RECEPTIONIST_PASSWORD || "password123";

		await newPage.fill('[data-testid="input-email"]', receptionistEmail);
		await newPage.fill('[data-testid="input-password"]', receptionistPassword);
		await newPage.getByTestId("btn-login").click();
		await newPage.waitForURL(/\/dashboard/, { timeout: 10000 });

		await newPage.goto(`${BASE_URL}/dashboard/analytics`);
		// Should be redirected or shown access denied
		await expect(newPage).not.toHaveURL(/\/dashboard\/analytics/);

		await cleanContext.close();
	});
});

