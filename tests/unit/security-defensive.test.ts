import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateInvoice } from "@/actions/invoices";
import { getAvailableRoomTypes } from "@/actions/rooms";

vi.mock("@/env", () => ({
  env: {
    NODE_ENV: "test",
    DATABASE_URL: "postgres://mock:mock@localhost:5432/mock",
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  }
}));

// Mock dependencies
vi.mock("@/db", () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: vi.fn(() => []), // Default to returning no profiles (simulating unauthorized/no-profile)
        })),
      })),
    })),
    query: {
      rooms: { findFirst: vi.fn() },
    },
    transaction: vi.fn(),
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(() => ({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "test-user-id" } },
      }),
    },
  })),
}));

describe("OWASP Defensive Security Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("A01: Broken Access Control - Server Actions", () => {
    it("should block invoice generation if user profile is not found or not staff", async () => {
      // Act
      const result = await generateInvoice({ bookingId: "00000000-0000-0000-0000-000000000000" });

      // Assert: Vulnerability blocked
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe("FORBIDDEN");
      expect(result.error?.message).toContain("Profile not found");
    });
  });

  describe("A06: Insecure Design - Rate Limiting", () => {
    it("should acknowledge that public endpoints lack strict action-level rate limits", async () => {
      // The getAvailableRoomTypes is public and fetches from DB.
      // In a serverless environment, in-memory rate limiting is bypassed.
      // This test acts as a defensive guard to remind developers to implement Redis rate limiting.
      const result = await getAvailableRoomTypes(
        new Date().toISOString(),
        new Date(Date.now() + 86400000).toISOString()
      );

      // It should reach the internal logic (returning internal error due to mocks)
      // instead of returning a 429 rate limit error because the action lacks rate limiting.
      if ("error" in result) {
        expect(result.error?.code).not.toBe("TOO_MANY_REQUESTS");
      }
    });
  });
});
