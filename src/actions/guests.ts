"use server";

import { db } from "@/db";
import { guests, profiles, activityLogs, bookings } from "@/db/schema";
import { eq, sql, or, ilike, desc } from "drizzle-orm";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";

const guestSchema = z.object({
  firstName: z.string().min(1, "First name is required").regex(/^[a-zA-Z\s-]+$/, "First name can only contain letters, spaces, and hyphens"),
  lastName: z.string().min(1, "Last name is required").regex(/^[a-zA-Z\s-]+$/, "Last name can only contain letters, spaces, and hyphens"),
  email: z.email("Invalid email address"),
  phone: z.string().min(1, "Phone number is required").regex(/^\+?[0-9]{8,15}$/, "Phone number must contain 8 to 15 digits, optionally starting with +"),
  idCardNumber: z.string().optional(),
  idCardPhotoUrl: z.string().optional(),
});

const updateGuestSchema = guestSchema.partial().extend({
  id: z.uuid(),
});

async function verifyStaff(userId: string) {
  const profileRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  if (profileRows.length === 0) {
    return { error: { code: "FORBIDDEN", message: "Profile not found" } };
  }

  const { role } = profileRows[0];
  if (role !== "admin" && role !== "receptionist") {
    return { error: { code: "FORBIDDEN", message: "Staff permissions required" } };
  }

  return { userId, role };
}

/**
 * Creates a new guest profile. Encrypts the ID card number via Supabase Vault if provided.
 */
export async function createGuest(input: z.infer<typeof guestSchema>) {
  try {
    const parseResult = guestSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const data = parseResult.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return staff;

    let encryptedIdCard: string | null = null;
    if (data.idCardNumber) {
      const result = await db.execute<{ id: string }>(
        sql`SELECT encrypt_guest_id_card(${data.idCardNumber}) as id`
      );
      encryptedIdCard = result[0]?.id || null;
    }

    const [newGuest] = await db
      .insert(guests)
      .values({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        idCardNumber: encryptedIdCard,
        idCardPhotoUrl: data.idCardPhotoUrl || null,
      })
      .returning();

    logger.info({ guestId: newGuest.id, staffId: staff.userId }, "Guest profile created");
    return { data: newGuest };
  } catch (err) {
    logger.error(err, "Failed to create guest");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Updates an existing guest profile. Recalculates ID card encryption if updated.
 */
export async function updateGuest(input: z.infer<typeof updateGuestSchema>) {
  try {
    const parseResult = updateGuestSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const { id, ...data } = parseResult.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return staff;

    const guestRows = await db
      .select()
      .from(guests)
      .where(eq(guests.id, id))
      .limit(1);

    if (guestRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Guest not found" } };
    }

    const updateFields: Partial<typeof guests.$inferInsert> = {};
    if (data.firstName !== undefined) updateFields.firstName = data.firstName;
    if (data.lastName !== undefined) updateFields.lastName = data.lastName;
    if (data.email !== undefined) updateFields.email = data.email;
    if (data.phone !== undefined) updateFields.phone = data.phone;
    if (data.idCardPhotoUrl !== undefined) updateFields.idCardPhotoUrl = data.idCardPhotoUrl;

    if (data.idCardNumber !== undefined) {
      if (data.idCardNumber) {
        // Delete the existing vault secret before creating a new one to prevent orphan accumulation.
        const existingGuest = guestRows[0];
        if (existingGuest.idCardNumber) {
          await db.execute(
            sql`SELECT vault.delete_secret(${existingGuest.idCardNumber}::uuid)`
          );
        }
        const result = await db.execute<{ id: string }>(
          sql`SELECT encrypt_guest_id_card(${data.idCardNumber}) as id`
        );
        updateFields.idCardNumber = result[0]?.id || null;
      } else {
        // Clearing the ID card number — also clean up the vault secret.
        const existingGuest = guestRows[0];
        if (existingGuest.idCardNumber) {
          await db.execute(
            sql`SELECT vault.delete_secret(${existingGuest.idCardNumber}::uuid)`
          );
        }
        updateFields.idCardNumber = null;
      }
    }

    const [updatedGuest] = await db
      .update(guests)
      .set(updateFields)
      .where(eq(guests.id, id))
      .returning();

    logger.info({ guestId: id, staffId: staff.userId }, "Guest profile updated");
    return { data: updatedGuest };
  } catch (err) {
    logger.error(err, "Failed to update guest");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Accesses and decrypts guest PII (ID Card Number).
 * Access is logged to activity_logs table for compliance.
 */
export async function getGuestIdCardNumber(guestId: string) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return staff;

    const guestRows = await db
      .select()
      .from(guests)
      .where(eq(guests.id, guestId))
      .limit(1);

    if (guestRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Guest not found" } };
    }

    const secretId = guestRows[0].idCardNumber;
    if (!secretId) {
      return { data: { idCardNumber: null } };
    }

    // Call decrypt_guest_id_card function in Postgres
    const result = await db.execute<{ val: string }>(
      sql`SELECT decrypt_guest_id_card(${secretId}::uuid) as val`
    );
    const rawIdCardNumber = result[0]?.val || null;

    // Log PII access in activity_logs
    await db.insert(activityLogs).values({
      profileId: staff.userId,
      role: staff.role,
      actionType: "pii_accessed",
      entityType: "guests",
      entityId: guestId,
      actionDetails: {
        field: "id_card_number",
        guest_name: `${guestRows[0].firstName} ${guestRows[0].lastName}`,
      },
      createdAt: new Date(),
    });

    logger.warn({ guestId, staffId: staff.userId }, "Guest ID card number decrypted (PII accessed)");
    return { data: { idCardNumber: rawIdCardNumber } };
  } catch (err) {
    logger.error(err, "Failed to decrypt guest ID card number");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Searches existing guests by email or phone number.
 */
export async function searchGuests(query: string) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return staff;

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return { data: [] };
    }

    const matches = await db
      .select()
      .from(guests)
      .where(
        or(
          ilike(guests.email, `%${trimmed}%`),
          ilike(guests.phone, `%${trimmed}%`)
        )
      )
      .limit(10);

    return { data: matches };
  } catch (err) {
    logger.error(err, "Failed to search guests");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Fetches all guests sorted by creation date.
 */
export async function getGuests() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return { error: staff.error };

    const data = await db.query.guests.findMany({
      orderBy: (guests, { desc }) => [desc(guests.createdAt)],
      with: {
        bookings: true,
      }
    });

    const serializedData = data.map((g) => {
      const totalBookings = g.bookings.length;
      const totalSpent = g.bookings.reduce((sum, b) => {
        return sum + (Number(b.totalPrice) || 0) + (Number(b.lateCheckoutFee) || 0);
      }, 0);
      
      // We don't need to send the full bookings array to the list view, just the aggregates
      const { bookings, ...guestWithoutBookings } = g;

      return {
        ...guestWithoutBookings,
        totalBookings,
        totalSpent,
        createdAt: guestWithoutBookings.createdAt.toISOString(),
      };
    });

    return { data: serializedData };
  } catch (err) {
    logger.error(err, "Failed to get guests");
    return { error: { code: "INTERNAL_ERROR", message: "Failed to fetch guests" } };
  }
}

/**
 * Decrypts a guest ID card number from Supabase Vault.
 * Strictly restricted to admin/receptionist roles.
 */
export async function decryptGuestIdCard(secretId: string) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return staff;

    // Execute the database function to decrypt the secret
    const result = await db.execute<{ decrypted_value: string }>(
      sql`SELECT decrypt_guest_id_card(${secretId}::uuid) as decrypted_value`
    );

    const decryptedValue = result[0]?.decrypted_value;
    
    if (!decryptedValue) {
      return { error: { code: "NOT_FOUND", message: "Could not decrypt ID card or secret not found" } };
    }

    // Log the PII access to activity logs as required by the schema
    await db.insert(activityLogs).values({
      profileId: staff.userId,
      role: staff.role as "admin" | "receptionist",
      actionType: "pii_accessed",
      entityType: "guests",
      entityId: secretId,
      actionDetails: { message: "Decrypted guest ID card number" },
      ipAddress: "server",
    });

    return { data: decryptedValue };
  } catch (err) {
    logger.error(err, "Failed to decrypt guest ID card");
    return { error: { code: "INTERNAL_ERROR", message: "Failed to decrypt data" } };
  }
}

/**
 * Fetches all bookings associated with a specific guest, including room and payment details.
 */
export async function getGuestBookings(guestId: string) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: { code: "UNAUTHORIZED", message: "Not authenticated" } };
    }

    const staff = await verifyStaff(user.id);
    if ("error" in staff) return { error: staff.error };

    const data = await db.query.bookings.findMany({
      where: eq(bookings.guestId, guestId),
      orderBy: [desc(bookings.checkInDate)],
      with: {
        room: {
          with: {
            roomType: true,
          },
        },
        paymentRecords: true,
      },
    });

    const serializedData = data.map((b) => ({
      ...b,
      createdAt: b.createdAt.toISOString(),
      paymentRecords: b.paymentRecords.map(p => ({
        ...p,
        createdAt: p.createdAt.toISOString()
      }))
    }));

    return { data: serializedData };
  } catch (err) {
    logger.error(err, "Failed to get guest bookings");
    return { error: { code: "INTERNAL_ERROR", message: "Failed to fetch guest bookings" } };
  }
}
