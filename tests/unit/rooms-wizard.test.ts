import { describe, it, expect, vi, beforeEach } from "vitest";
import { bulkGenerateRoomsAction } from "@/actions/rooms";
import { db } from "@/db";
import { createClient } from "@/lib/supabase/server";

// Mock dependencies
vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    transaction: vi.fn(),
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

describe("Rooms Builder Custom Wizard Action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should generate rooms correctly using custom allocations and skip existing room numbers", async () => {
    // 1. Mock supabase auth
    const mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "00000000-0000-0000-0000-000000000000" } },
          error: null,
        }),
      },
    };
    (createClient as any).mockResolvedValue(mockSupabase);

    // 2. Mock db select calls
    // First select is for the profile check, second is for checking existing rooms
    const selectChain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockImplementation(() => {
        // Return admin profile
        return Promise.resolve([{ id: "00000000-0000-0000-0000-000000000000", role: "admin" }]);
      }),
    };

    // For checking existing rooms: db.select({ roomNumber: rooms.roomNumber }).from(rooms)
    // We want it to return room "102" as existing
    const existingRoomsChain = {
      from: vi.fn().mockResolvedValue([{ roomNumber: "102" }]),
    };

    let selectCallCount = 0;
    (db.select as any).mockImplementation(() => {
      selectCallCount++;
      if (selectCallCount === 1) {
        return selectChain;
      }
      return existingRoomsChain;
    });

    // 3. Mock transaction execution
    const mockInsert = vi.fn().mockReturnValue({
      values: vi.fn().mockResolvedValue([]),
    });

    (db.transaction as any).mockImplementation(async (callback: any) => {
      const tx = {
        insert: mockInsert,
      };
      return await callback(tx);
    });

    // 4. Run action with custom wizard allocations
    const customAllocations = [
      { roomNumber: "101", floor: 1, roomTypeId: "12345678-1234-4234-8234-123456789012" },
      { roomNumber: "102", floor: 1, roomTypeId: "12345678-1234-4234-8234-123456789013" }, // Duplicate, will be skipped
      { roomNumber: "103", floor: 1, roomTypeId: "12345678-1234-4234-8234-123456789012" },
    ];

    const result = await bulkGenerateRoomsAction({
      parity: "all",
      customAllocations,
      generationType: "range",
    });

    // 5. Assertions
    expect(result).toHaveProperty("data");
    const data = (result as any).data;
    expect(data.success).toBe(true);
    expect(data.createdCount).toBe(2);
    expect(data.createdRooms).toEqual(["101", "103"]);
    expect(data.skipped).toEqual(["102"]);

    // Verify transaction inserted correct rooms
    expect(mockInsert).toHaveBeenCalledTimes(2); // One for rooms, one for activityLogs
  });
});
