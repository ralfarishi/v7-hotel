import { test, expect } from "@playwright/test";
import { db } from "../../src/db";
import { bookings, rooms, invoices } from "../../src/db/schema";
import { eq, inArray } from "drizzle-orm";

/**
 * E2E: Race condition — two simultaneous booking submissions for the same room type.
 * Verifies that SELECT FOR UPDATE prevents double-booking and the second request
 * receives a user-friendly 409 NO_VACANCY error.
 */

test.beforeAll(async () => {
  // Clean up any bookings for the Presidential Suite (Room 530) to ensure the room is vacant for the race condition test
  const roomRows = await db.select().from(rooms).where(eq(rooms.roomNumber, "530")).limit(1);
  if (roomRows.length > 0) {
    const bookingRows = await db.select({ id: bookings.id }).from(bookings).where(eq(bookings.roomId, roomRows[0].id));
    const bookingIds = bookingRows.map((b) => b.id);
    if (bookingIds.length > 0) {
      await db.delete(invoices).where(inArray(invoices.bookingId, bookingIds));
      await db.delete(bookings).where(inArray(bookings.id, bookingIds));
    }
  }
});


const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";

const buildBookingPayload = (roomTypeId: string) => ({
  turnstileToken: "1x00000000000000000000AA", // Cloudflare test token (always passes)
  guest: {
    firstName: "Test",
    lastName: "Racer",
    email: `racer-${Date.now()}@example.com`,
    phone: "+447700900000",
  },
  booking: {
    roomTypeId,
    checkInDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    checkOutDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
  },
});

test.describe("Race Condition Protection", () => {
  test("two simultaneous bookings for the same room type result in one success and one NO_VACANCY", async ({
    request,
  }) => {
    // Fetch a valid room type ID from the public room types endpoint
    const roomTypesRes = await request.get(`${BASE_URL}/api/room-types`);
    const roomTypesData = await roomTypesRes.json();

    // Skip test gracefully if no room types are configured
    test.skip(!roomTypesData?.data?.length, "No room types available in test DB");

    const presidentialSuite = roomTypesData.data.find((t: { name: string; id: string }) => t.name === "Presidential Suite");
    test.skip(!presidentialSuite, "Presidential Suite not available in test DB");

    const roomTypeId = presidentialSuite.id;
    const payload = buildBookingPayload(roomTypeId);

    // Fire both requests simultaneously
    const [res1, res2] = await Promise.all([
      request.post(`${BASE_URL}/api/bookings`, { data: payload }),
      request.post(`${BASE_URL}/api/bookings`, { data: { ...payload, guest: { ...payload.guest, email: `racer2-${Date.now()}@example.com` } } }),
    ]);

    console.log(`[RACE TEST] res1 status: ${res1.status()}, body: ${await res1.text()}`);
    console.log(`[RACE TEST] res2 status: ${res2.status()}, body: ${await res2.text()}`);

    const statuses = [res1.status(), res2.status()];
    const successCount = statuses.filter((s) => s === 200 || s === 201).length;
    const conflictCount = statuses.filter((s) => s === 409).length;

    // Exactly one should succeed and one should get a 409
    expect(successCount).toBe(1);
    expect(conflictCount).toBe(1);

    // The 409 response must contain a user-friendly error code
    const failedRes = res1.status() === 409 ? res1 : res2;
    const failedBody = await failedRes.json();
    expect(failedBody.error.code).toBe("NO_VACANCY");
  });
});
