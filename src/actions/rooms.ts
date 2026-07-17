"use server";

import { db } from "@/db";
import { rooms, profiles, activityLogs, roomTypes, bookings } from "@/db/schema";
import { eq, and, inArray, sql, lt, gt } from "drizzle-orm";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { calculatePricing } from "@/lib/pricing-engine";

// Validation Schema
const updateRoomStatusSchema = z.object({
  roomId: z.uuid(),
  status: z.enum(["available", "reserved", "occupied", "dirty"]),
});

/**
 * Updates the status of a room, validating against role-based constraints:
 * - Admin/Receptionist can update any room to any status.
 * - Housekeeping can ONLY update a room from 'dirty' to 'available'.
 */
export async function updateRoomStatus(input: {
  roomId: string;
  status: "available" | "reserved" | "occupied" | "dirty";
}) {
  try {
    const parseResult = updateRoomStatusSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const { roomId, status: newStatus } = parseResult.data;

    // Authenticate user
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    // Fetch user profile
    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    if (profileRows.length === 0) {
      return { error: { code: "FORBIDDEN", message: "Profile not found" } };
    }

    const { role } = profileRows[0];

    // Fetch room current state
    const roomRows = await db
      .select()
      .from(rooms)
      .where(eq(rooms.id, roomId))
      .limit(1);

    if (roomRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Room not found" } };
    }

    const oldStatus = roomRows[0].status;

    // Enforce role gates
    if (role === "housekeeping") {
      // Housekeeping can only do dirty -> available
      if (oldStatus !== "dirty" || newStatus !== "available") {
        return {
          error: {
            code: "FORBIDDEN",
            message: "Housekeeping is only permitted to clean dirty rooms (transition dirty -> available)",
          },
        };
      }
    } else if (role !== "admin" && role !== "receptionist") {
      return { error: { code: "FORBIDDEN", message: "Unauthorized role" } };
    }

    // Update room status
    await db
      .update(rooms)
      .set({
        status: newStatus,
        updatedAt: new Date(),
      })
      .where(eq(rooms.id, roomId));

    // Manually log this action in activity_logs
    await db.insert(activityLogs).values({
      profileId: user.id,
      role: role,
      actionType: "room_status_updated",
      entityType: "rooms",
      entityId: roomId,
      actionDetails: { old_status: oldStatus, new_status: newStatus, room_number: roomRows[0].roomNumber },
      createdAt: new Date(),
    });

    logger.info(
      { roomId, roomNumber: roomRows[0].roomNumber, oldStatus, newStatus, staffId: user.id },
      "Room status updated successfully"
    );

    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to update room status");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

export type AvailableRoomType = {
  id: string;
  name: string;
  description: string | null;
  basePrice: number;
  calculatedPrice: number;
  hasOverride: boolean;
  appliedRuleType: "weekend" | "seasonal" | "mixed" | null;
  capacity: number;
  imageUrls: string[];
  amenities: string[];
  availableCount: number;
};

/**
 * Checks availability of room types for a check-in and check-out date range.
 * A room type is available if it has at least one room without overlapping bookings.
 */
export async function getAvailableRoomTypes(
  checkIn: string | Date,
  checkOut: string | Date
): Promise<{ data: AvailableRoomType[] } | { error: { code: string; message: string } }> {
  try {
    // Public action — we don't throw if user is null
    const supabase = await createClient();
    await supabase.auth.getUser();

    const start = new Date(checkIn);
    const end = new Date(checkOut);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start >= end) {
      return { error: { code: "BAD_REQUEST", message: "Invalid date range" } };
    }

    // Subquery: Find all rooms that have active (confirmed or checked_in) bookings overlapping the interval
    const bookedRoomsSubquery = db
      .select({ roomId: bookings.roomId })
      .from(bookings)
      .where(
        and(
          inArray(bookings.status, ["pending", "confirmed", "checked_in"]),
          lt(bookings.checkInDate, end),
          gt(bookings.checkOutDate, start)
        )
      );

    // Query active room types and count available rooms of each type
    const roomTypeCounts = await db
      .select({
        id: roomTypes.id,
        name: roomTypes.name,
        description: roomTypes.description,
        basePrice: roomTypes.basePrice,
        capacity: roomTypes.capacity,
        imageUrls: roomTypes.imageUrls,
        amenities: roomTypes.amenities,
        totalCount: sql<number>`count(${rooms.id})`,
        availableCount: sql<number>`sum(case when ${rooms.id} not in (${bookedRoomsSubquery}) then 1 else 0 end)`,
      })
      .from(roomTypes)
      .leftJoin(rooms, eq(rooms.roomTypeId, roomTypes.id))
      .where(eq(roomTypes.isActive, true))
      .groupBy(roomTypes.id);

    const availableRoomTypes = await Promise.all(
      roomTypeCounts.map(async (r) => {
        const basePrice = Number(r.basePrice || 0);
        let calculatedPrice = basePrice;
        let hasOverride = false;
        let appliedRuleType: "weekend" | "seasonal" | "mixed" | null = null;
        let totalPrice = 0;
        let baseTotalPrice = 0;
        let nightsCount = 0;

        try {
          const pricing = await calculatePricing(r.id, start, end);
          nightsCount = pricing.breakdown.length;
          if (nightsCount > 0) {
            calculatedPrice = pricing.totalPrice / nightsCount;
            totalPrice = pricing.totalPrice;
            baseTotalPrice = basePrice * nightsCount;
            
            const appliedRules = new Set(
              pricing.breakdown
                .filter((n) => n.appliedRuleId !== null)
                .map((n) => n.ruleType)
            );

            if (appliedRules.size === 1) {
              appliedRuleType = appliedRules.has("weekend") ? "weekend" : "seasonal";
            } else if (appliedRules.size > 1) {
              appliedRuleType = "mixed";
            }

            hasOverride = appliedRules.size > 0;
          }
        } catch (err) {
          // Fallback to basePrice if pricing calculation fails or check-in/out are invalid
          // (Though with a valid start/end, calculatePricing shouldn't usually fail)
        }

        return {
          id: r.id,
          name: r.name,
          description: r.description,
          basePrice,
          calculatedPrice,
          totalPrice,
          baseTotalPrice,
          nightsCount,
          hasOverride,
          appliedRuleType,
          capacity: r.capacity,
          imageUrls: r.imageUrls || [],
          amenities: r.amenities || [],
          availableCount: Number(r.availableCount || 0),
        };
      })
    );

    availableRoomTypes.sort((a, b) => a.calculatedPrice - b.calculatedPrice);

    return { data: availableRoomTypes };
  } catch (err) {
    logger.error(err, "Failed to get available room types");
    return { error: { code: "INTERNAL_ERROR", message: "Failed to fetch availability" } };
  }
}

/**
 * Server Action to calculate dynamic nightly rates and total stay price for a room type.
 */
export async function getBookingPrice(
  roomTypeId: string,
  checkIn: string | Date,
  checkOut: string | Date
) {
  try {
    // Public action — we don't throw if user is null
    const supabase = await createClient();
    const [, pricing] = await Promise.all([
      supabase.auth.getUser(),
      calculatePricing(roomTypeId, new Date(checkIn), new Date(checkOut))
    ]);
    const serializedBreakdown = pricing.breakdown.map((item) => ({
      ...item,
      date: item.date instanceof Date ? item.date.toISOString() : item.date,
    }));
    return {
      data: {
        totalPrice: pricing.totalPrice,
        breakdown: serializedBreakdown,
      },
    };
  } catch (err: unknown) {
    logger.error(err, "Failed to calculate booking price");
    const message = err instanceof Error ? err.message : "Invalid input parameters";
    return { error: { code: "BAD_REQUEST", message } };
  }
}

/**
 * Fetches all rooms with room type details using Drizzle ORM.
 */
export async function getRooms() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };

    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    if (profileRows.length === 0 || (profileRows[0].role !== "admin" && profileRows[0].role !== "receptionist")) {
      return { error: { code: "FORBIDDEN", message: "Unauthorized access" } };
    }

    const data = await db.query.rooms.findMany({
      orderBy: (rooms, { asc }) => [asc(rooms.roomNumber)],
      with: {
        roomType: true,
      },
    });

    const serializedData = data.map((room) => ({
      ...room,
      createdAt: room.createdAt.toISOString(),
      updatedAt: room.updatedAt.toISOString(),
      roomType: room.roomType ? {
        ...room.roomType,
        createdAt: room.roomType.createdAt.toISOString(),
      } : null,
    }));

    return { data: serializedData };
  } catch (err) {
    logger.error(err, "Failed to get rooms");
    return { error: { code: "INTERNAL_ERROR", message: "Failed to fetch rooms" } };
  }
}

/**
 * Fetches all active room types using Drizzle ORM.
 */
export async function getActiveRoomTypes() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };

    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    if (profileRows.length === 0 || (profileRows[0].role !== "admin" && profileRows[0].role !== "receptionist")) {
      return { error: { code: "FORBIDDEN", message: "Unauthorized access" } };
    }

    const data = await db.query.roomTypes.findMany({
      where: eq(roomTypes.isActive, true),
      orderBy: (roomTypes, { asc }) => [asc(roomTypes.name)],
    });

    const serializedData = data.map((type) => ({
      ...type,
      createdAt: type.createdAt.toISOString(),
    }));

    return { data: serializedData };
  } catch (err) {
    logger.error(err, "Failed to get active room types");
    return { error: { code: "INTERNAL_ERROR", message: "Failed to fetch room types" } };
  }
}

/**
 * Helper to authenticate user and verify they have Admin role.
 */
async function verifyAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
  }

  const profileRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (profileRows.length === 0) {
    return { error: { code: "FORBIDDEN", message: "Profile not found" } };
  }

  const { role } = profileRows[0];
  if (role !== "admin") {
    return { error: { code: "FORBIDDEN", message: "Admin privileges required" } };
  }

  return { adminId: user.id };
}

// Zod schemas for room types
const createRoomTypeSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional().nullable(),
  basePrice: z.number().positive("Base price must be positive"),
  capacity: z.number().int().positive("Capacity must be positive"),
  amenities: z.array(z.string()).default([]),
  imageUrls: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

const updateRoomTypeSchema = createRoomTypeSchema.partial().extend({
  id: z.uuid(),
});

// Zod schema for bulk room generation
const bulkGenerateRoomsSchema = z.object({
  // Simple / single floor fields (optional)
  floor: z.number().int().positive("Floor must be positive").optional().nullable(),
  generationType: z.enum(["range", "list"]).optional().nullable().default("range"),
  startRoom: z.number().int().positive().optional().nullable(),
  endRoom: z.number().int().positive().optional().nullable(),
  roomList: z.string().optional().nullable(),
  roomTypeId: z.uuid("Invalid room type selection").optional().nullable(),

  // Shared fields
  parity: z.enum(["all", "odd", "even", "auto_parity"]),

  // Custom manual allocations (Visual Preview Wizard)
  customAllocations: z
    .array(
      z.object({
        roomNumber: z.string().min(1, "Room number cannot be empty"),
        floor: z.number().int().positive(),
        roomTypeId: z.uuid(),
      })
    )
    .optional()
    .nullable(),
});

/**
 * Fetches all room types (both active and inactive) for management.
 */
export async function getAllRoomTypes() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };

    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1);

    if (profileRows.length === 0 || (profileRows[0].role !== "admin" && profileRows[0].role !== "receptionist")) {
      return { error: { code: "FORBIDDEN", message: "Unauthorized access" } };
    }

    const data = await db.query.roomTypes.findMany({
      orderBy: (roomTypes, { asc }) => [asc(roomTypes.name)],
    });

    const serializedData = data.map((type) => ({
      ...type,
      createdAt: type.createdAt.toISOString(),
    }));

    return { data: serializedData };
  } catch (err) {
    logger.error(err, "Failed to get all room types");
    return { error: { code: "INTERNAL_ERROR", message: "Failed to fetch room types" } };
  }
}

/**
 * Creates a new room type. Admin-only.
 */
export async function createRoomType(input: z.infer<typeof createRoomTypeSchema>) {
  try {
    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    const parseResult = createRoomTypeSchema.safeParse(input);
    if (!parseResult.success) {
      return { error: { code: "BAD_REQUEST", message: parseResult.error.issues[0].message } };
    }
    const data = parseResult.data;

    const [newType] = await db
      .insert(roomTypes)
      .values({
        name: data.name,
        description: data.description,
        basePrice: data.basePrice.toString(),
        capacity: data.capacity,
        amenities: data.amenities,
        imageUrls: data.imageUrls,
        isActive: data.isActive,
      })
      .returning();

    // Log action in audit logs
    await db.insert(activityLogs).values({
      profileId: authCheck.adminId,
      role: "admin",
      actionType: "pricing_rule_changed", // Maps to closest enum
      entityType: "room_types",
      entityId: newType.id,
      actionDetails: {
        action: "create_room_type",
        name: data.name,
      },
      createdAt: new Date(),
    });

    logger.info({ typeId: newType.id, adminId: authCheck.adminId }, "Room type created successfully");
    return { data: { ...newType, createdAt: newType.createdAt.toISOString() } };
  } catch (err) {
    logger.error(err, "Failed to create room type");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Updates an existing room type. Admin-only.
 */
export async function updateRoomType(input: z.infer<typeof updateRoomTypeSchema>) {
  try {
    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    const parseResult = updateRoomTypeSchema.safeParse(input);
    if (!parseResult.success) {
      return { error: { code: "BAD_REQUEST", message: parseResult.error.issues[0].message } };
    }
    const { id, ...data } = parseResult.data;

    const typeRows = await db.select().from(roomTypes).where(eq(roomTypes.id, id)).limit(1);
    if (typeRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Room type not found" } };
    }

    const updateFields: Partial<typeof roomTypes.$inferInsert> = {};
    if (data.name !== undefined) updateFields.name = data.name;
    if (data.description !== undefined) updateFields.description = data.description;
    if (data.basePrice !== undefined) updateFields.basePrice = data.basePrice.toString();
    if (data.capacity !== undefined) updateFields.capacity = data.capacity;
    if (data.amenities !== undefined) updateFields.amenities = data.amenities;
    if (data.imageUrls !== undefined) updateFields.imageUrls = data.imageUrls;
    if (data.isActive !== undefined) updateFields.isActive = data.isActive;

    const [updatedType] = await db
      .update(roomTypes)
      .set(updateFields)
      .where(eq(roomTypes.id, id))
      .returning();

    // Log action in audit logs
    await db.insert(activityLogs).values({
      profileId: authCheck.adminId,
      role: "admin",
      actionType: "pricing_rule_changed",
      entityType: "room_types",
      entityId: id,
      actionDetails: {
        action: "update_room_type",
        name: updatedType.name,
        isActive: updatedType.isActive,
      },
      createdAt: new Date(),
    });

    logger.info({ typeId: id, adminId: authCheck.adminId }, "Room type updated successfully");
    return { data: { ...updatedType, createdAt: updatedType.createdAt.toISOString() } };
  } catch (err) {
    logger.error(err, "Failed to update room type");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Deactivates/Soft deletes a room type. Admin-only.
 */
export async function deleteRoomType(id: string) {
  try {
    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    // Check if there are active rooms using this room type
    const activeRooms = await db
      .select()
      .from(rooms)
      .where(eq(rooms.roomTypeId, id))
      .limit(1);

    if (activeRooms.length > 0) {
      return {
        error: {
          code: "CONFLICT",
          message: "Cannot deactivate or delete room type because there are rooms associated with it.",
        },
      };
    }

    await db.update(roomTypes).set({ isActive: false }).where(eq(roomTypes.id, id));

    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to deactivate room type");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Bulk generates room numbers on a floor using Smart Parity rules. Admin-only.
 */
export async function bulkGenerateRoomsAction(input: z.infer<typeof bulkGenerateRoomsSchema>) {
  try {
    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    const parseResult = bulkGenerateRoomsSchema.safeParse(input);
    if (!parseResult.success) {
      return { error: { code: "BAD_REQUEST", message: parseResult.error.issues[0].message } };
    }
    const data = parseResult.data;

    let roomsToCreate: Array<{ roomNumber: string; floor: number; roomTypeId: string }> = [];

    // Check for existing room numbers
    const existingRooms = await db.select({ roomNumber: rooms.roomNumber }).from(rooms);
    const existingSet = new Set(existingRooms.map((r) => r.roomNumber));
    const skipped: string[] = [];

    if (data.customAllocations && data.customAllocations.length > 0) {
      // Case 1: Custom Allocations (generated and previewed in Wizard mode)
      for (const alloc of data.customAllocations) {
        if (existingSet.has(alloc.roomNumber)) {
          skipped.push(alloc.roomNumber);
        } else {
          roomsToCreate.push({
            roomNumber: alloc.roomNumber,
            floor: alloc.floor,
            roomTypeId: alloc.roomTypeId,
          });
        }
      }
    } else {
      // Case 2: Simple generator (range or list)
      if (!data.floor) {
        return { error: { code: "BAD_REQUEST", message: "Floor is required" } };
      }
      if (!data.roomTypeId) {
        return { error: { code: "BAD_REQUEST", message: "Room type selection is required" } };
      }

      const candidates: string[] = [];

      if (data.generationType === "range") {
        if (data.startRoom === undefined || data.startRoom === null || data.endRoom === undefined || data.endRoom === null) {
          return { error: { code: "BAD_REQUEST", message: "Start and End room numbers are required for range generation" } };
        }
        if (data.startRoom > data.endRoom) {
          return { error: { code: "BAD_REQUEST", message: "Start room number must be less than or equal to End room number" } };
        }

        for (let num = data.startRoom; num <= data.endRoom; num++) {
          const isOdd = num % 2 === 1;
          let meetsParity = false;

          if (data.parity === "all") {
            meetsParity = true;
          } else if (data.parity === "odd") {
            meetsParity = isOdd;
          } else if (data.parity === "even") {
            meetsParity = !isOdd;
          } else if (data.parity === "auto_parity") {
            const isFloorOdd = data.floor % 2 === 1;
            meetsParity = isFloorOdd ? isOdd : !isOdd;
          }

          if (meetsParity) {
            candidates.push(String(num));
          }
        }
      } else {
        if (!data.roomList) {
          return { error: { code: "BAD_REQUEST", message: "List of room numbers is required" } };
        }
        const rawList = data.roomList.split(",").map((r) => r.trim()).filter((r) => r.length > 0);
        for (const roomStr of rawList) {
          const num = parseInt(roomStr.replace(/\D/g, ""));
          let meetsParity = true;

          if (!isNaN(num)) {
            const isOdd = num % 2 === 1;
            if (data.parity === "odd") {
              meetsParity = isOdd;
            } else if (data.parity === "even") {
              meetsParity = !isOdd;
            } else if (data.parity === "auto_parity") {
              const isFloorOdd = data.floor % 2 === 1;
              meetsParity = isFloorOdd ? isOdd : !isOdd;
            }
          }

          if (meetsParity) {
            candidates.push(roomStr);
          }
        }
      }

      if (candidates.length === 0) {
        return { error: { code: "BAD_REQUEST", message: "No room numbers matched the selected generation bounds and parity criteria" } };
      }

      for (const rNum of candidates) {
        if (existingSet.has(rNum)) {
          skipped.push(rNum);
        } else {
          roomsToCreate.push({
            roomNumber: rNum,
            floor: data.floor,
            roomTypeId: data.roomTypeId,
          });
        }
      }
    }

    if (roomsToCreate.length === 0) {
      return {
        data: {
          success: true,
          createdCount: 0,
          createdRooms: [],
          skipped,
          message: "All candidate room numbers already exist in the database.",
        },
      };
    }

    // Determine the main floor for log purposes
    const logFloor = data.floor || (data.customAllocations ? data.customAllocations[0].floor : 0);

    await db.transaction(async (tx) => {
      await tx.insert(rooms).values(
        roomsToCreate.map((r) => ({
          roomNumber: r.roomNumber,
          roomTypeId: r.roomTypeId,
          floor: r.floor,
          status: "available" as const,
        }))
      );

      // Log in audit logs
      await tx.insert(activityLogs).values({
        profileId: authCheck.adminId,
        role: "admin",
        actionType: "room_bulk_generated",
        entityType: "rooms",
        entityId: null,
        actionDetails: {
          action: "bulk_generate_rooms",
          floor: logFloor,
          rooms_count: roomsToCreate.length,
          generated_rooms: roomsToCreate.map((r) => r.roomNumber),
        },
        createdAt: new Date(),
      });
    });

    const createdRooms = roomsToCreate.map((r) => r.roomNumber);

    logger.info({ floor: logFloor, count: createdRooms.length, adminId: authCheck.adminId }, "Rooms generated in bulk successfully");
    return {
      data: {
        success: true,
        createdCount: createdRooms.length,
        createdRooms,
        skipped,
      },
    };
  } catch (err) {
    logger.error(err, "Failed to bulk generate rooms");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Deletes a room. Admin-only.
 * A room can only be deleted if it is available and has no active bookings.
 */
export async function deleteRoomAction(roomId: string) {
  try {
    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    const roomRows = await db.select().from(rooms).where(eq(rooms.id, roomId)).limit(1);
    if (roomRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Room not found" } };
    }

    const room = roomRows[0];
    if (room.status !== "available") {
      return { error: { code: "CONFLICT", message: `Cannot delete room ${room.roomNumber} because it is currently ${room.status}` } };
    }

    // Check bookings
    const activeBookings = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.roomId, roomId), inArray(bookings.status, ["pending", "confirmed", "checked_in"])))
      .limit(1);

    if (activeBookings.length > 0) {
      return { error: { code: "CONFLICT", message: `Cannot delete room ${room.roomNumber} because it has active bookings associated with it.` } };
    }

    await db.delete(rooms).where(eq(rooms.id, roomId));

    // Log action
    await db.insert(activityLogs).values({
      profileId: authCheck.adminId,
      role: "admin",
      actionType: "pricing_rule_changed",
      entityType: "rooms",
      entityId: roomId,
      actionDetails: {
        action: "delete_room",
        room_number: room.roomNumber,
      },
      createdAt: new Date(),
    });

    logger.warn({ roomId, roomNumber: room.roomNumber, adminId: authCheck.adminId }, "Room deleted successfully");
    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to delete room");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Clears all rooms on a specific floor. Admin-only.
 * Only deletes rooms that are available and have no active bookings.
 */
export async function clearFloorAction(floor: number) {
  try {
    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    // Fetch all rooms on this floor
    const floorRooms = await db.select().from(rooms).where(eq(rooms.floor, floor));
    if (floorRooms.length === 0) {
      return { data: { success: true, deletedCount: 0, message: "No rooms found on this floor" } };
    }

    const roomIds = floorRooms.map((r) => r.id);

    // Check for any occupied or dirty status
    const cannotDeleteRooms = floorRooms.filter((r) => r.status !== "available");
    if (cannotDeleteRooms.length > 0) {
      const numbers = cannotDeleteRooms.map((r) => r.roomNumber).join(", ");
      return { error: { code: "CONFLICT", message: `Cannot clear floor because the following rooms are not available: ${numbers}` } };
    }

    // Check for active bookings on any room on this floor
    const activeBookings = await db
      .select()
      .from(bookings)
      .where(and(inArray(bookings.roomId, roomIds), inArray(bookings.status, ["pending", "confirmed", "checked_in"])))
      .limit(1);

    if (activeBookings.length > 0) {
      return { error: { code: "CONFLICT", message: "Cannot clear floor because one or more rooms have active bookings." } };
    }

    // Delete all rooms on this floor
    await db.delete(rooms).where(eq(rooms.floor, floor));

    // Log action
    await db.insert(activityLogs).values({
      profileId: authCheck.adminId,
      role: "admin",
      actionType: "pricing_rule_changed",
      entityType: "rooms",
      entityId: null,
      actionDetails: {
        action: "clear_floor",
        floor,
        deleted_count: floorRooms.length,
      },
      createdAt: new Date(),
    });

    logger.warn({ floor, count: floorRooms.length, adminId: authCheck.adminId }, "Floor cleared successfully");
    return { data: { success: true, deletedCount: floorRooms.length } };
  } catch (err) {
    logger.error(err, "Failed to clear floor");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}


