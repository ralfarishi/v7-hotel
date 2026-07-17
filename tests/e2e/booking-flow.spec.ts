import { test, expect, type Page } from "@playwright/test";

/**
 * E2E: Public guest booking flow.
 * Covers: Landing page → room selection → booking form → submission → confirmation.
 *
 * Note: Turnstile CAPTCHA is bypassed in test environment via NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA
 */

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";

const fillGuestForm = async (page: Page) => {
  await page.fill('[data-testid="input-first-name"]', "Emma");
  await page.fill('[data-testid="input-last-name"]', "Wilson");
  await page.fill('[data-testid="input-email"]', "emma.wilson@example.com");
  await page.fill('[data-testid="input-phone"]', "+44 20 7946 0958");
};

test.describe("Public Booking Flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
  });

  test("landing page renders the hotel name and booking CTA", async ({ page }) => {
    await expect(page).toHaveTitle(/v7 Hotel/i);
    const bookingCta = page.getByTestId("cta-book-now").first();
    await expect(bookingCta).toBeVisible();
  });

  test("booking form is accessible from the landing page CTA", async ({ page }) => {
    await page.getByTestId("cta-book-now").first().click();
    await expect(page).toHaveURL(/\/booking/);
    await expect(page.getByTestId("booking-form")).toBeVisible();
  });

  test("date picker rejects check-in in the past", async ({ page }) => {
    await page.goto(`${BASE_URL}/booking`);

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateStr = yesterday.toISOString().split("T")[0];

    await page.fill('[data-testid="input-check-in"]', dateStr);
    await page.fill('[data-testid="input-check-out"]', new Date().toISOString().split("T")[0]);

    const errorMsg = page.getByTestId("error-check-in");
    await expect(errorMsg).toBeVisible();
  });

  test("submitting valid form shows confirmation with booking reference", async ({ page }) => {
    await page.goto(`${BASE_URL}/booking`);

    const checkIn = new Date();
    checkIn.setDate(checkIn.getDate() + 25);
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkOut.getDate() + 3);

    await page.fill('[data-testid="input-check-in"]', checkIn.toISOString().split("T")[0]);
    await page.fill('[data-testid="input-check-out"]', checkOut.toISOString().split("T")[0]);
    await page.getByTestId("btn-search-rooms").click();

    // Select first available room type
    await page.getByTestId("btn-select-room").first().click();

    // Go to Step 2
    await page.getByTestId("btn-next-step").click();

    await fillGuestForm(page);

    // Go to Step 3
    await page.getByTestId("btn-continue-step").click();

    // Simulated check of development Turnstile bypass checkbox if visible
    const devCaptcha = page.locator("#dev-captcha");
    await devCaptcha.waitFor({ state: "visible", timeout: 2000 }).catch(() => {});
    if (await devCaptcha.isVisible()) {
      await devCaptcha.check();
    }

    await page.getByTestId("btn-submit-booking").click();

    // Should show success screen with booking reference
    const confirmation = page.getByTestId("booking-confirmation");
    await expect(confirmation).toBeVisible({ timeout: 15000 });
    await expect(confirmation).toContainText("HTL-");
  });
});
