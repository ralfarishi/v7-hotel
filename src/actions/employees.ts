"use server";

import { db } from "@/db";
import { profiles, activityLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";

const updateEmployeeSchema = z.object({
  id: z.uuid(),
  fullName: z.string().min(1, "Name cannot be empty"),
  role: z.enum(["admin", "receptionist", "housekeeping"]),
  password: z.string().min(6, "Password must be at least 6 characters").optional().or(z.literal("")),
});

const createEmployeeSchema = z.object({
  fullName: z.string().min(1, "Name cannot be empty"),
  email: z.email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["admin", "receptionist", "housekeeping"]),
});

const deleteEmployeeSchema = z.object({
  id: z.uuid(),
});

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

/**
 * Updates an employee's details (fullName and role).
 * Admin-only operation.
 */
export async function updateEmployee(input: z.infer<typeof updateEmployeeSchema>) {
  try {
    const parseResult = updateEmployeeSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const { id, fullName, role, password } = parseResult.data;

    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, id))
      .limit(1);

    if (profileRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Employee profile not found" } };
    }

    const [updatedProfile] = await db
      .update(profiles)
      .set({
        fullName,
        role,
      })
      .where(eq(profiles.id, id))
      .returning();

    // If password is provided, update auth user
    if (password) {
      const supabaseAdmin = createAdminClient();
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(id, {
        password,
      });
      if (authError) {
        logger.error({ error: authError.message }, "Failed to update employee password");
        return { error: { code: "BAD_REQUEST", message: "Failed to update password: " + authError.message } };
      }
    }

    // Log action in audit logs
    await db.insert(activityLogs).values({
      profileId: authCheck.adminId,
      role: "admin",
      actionType: "pricing_rule_changed", // map to closest actionTypeEnum or log in details
      entityType: "profiles",
      entityId: id,
      actionDetails: {
        action: "update_employee",
        fullName,
        role,
      },
      createdAt: new Date(),
    });

    logger.info({ profileId: id, adminId: authCheck.adminId }, "Employee profile updated successfully");
    return { data: updatedProfile };
  } catch (err) {
    logger.error(err, "Failed to update employee profile");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Creates a new employee user (Auth + Profile).
 * Admin-only operation.
 */
export async function createEmployee(input: z.infer<typeof createEmployeeSchema>) {
  try {
    const parseResult = createEmployeeSchema.safeParse(input);
    if (!parseResult.success) {
      return { error: { code: "BAD_REQUEST", message: parseResult.error.issues[0].message } };
    }
    const { fullName, email, password, role } = parseResult.data;

    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    const supabaseAdmin = createAdminClient();
    
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName }
    });

    if (authError) {
      logger.error({ error: authError.message }, "Failed to create auth user");
      return { error: { code: "BAD_REQUEST", message: authError.message } };
    }

    const newUserId = authData.user.id;

    const [newProfile] = await db.insert(profiles).values({
      id: newUserId,
      fullName,
      role,
      createdAt: new Date(),
    }).returning();

    await db.insert(activityLogs).values({
      profileId: authCheck.adminId,
      role: "admin",
      actionType: "pricing_rule_changed",
      entityType: "profiles",
      entityId: newUserId,
      actionDetails: {
        action: "create_employee",
        fullName,
        role,
        email,
      },
      createdAt: new Date(),
    });

    logger.info({ newUserId, adminId: authCheck.adminId }, "Employee profile created successfully");
    return { data: newProfile };
  } catch (err) {
    logger.error(err, "Failed to create employee profile");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Deletes an employee's profile.
 * When deleted, the layout blocks dashboard access immediately since user profile is missing.
 * Admin-only operation.
 */
export async function deleteEmployee(input: z.infer<typeof deleteEmployeeSchema>) {
  try {
    const parseResult = deleteEmployeeSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const { id } = parseResult.data;

    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    // Prevent admin from deleting their own profile
    if (authCheck.adminId === id) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: "You cannot delete your own administrative profile",
        },
      };
    }

    const profileRows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, id))
      .limit(1);

    if (profileRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Employee profile not found" } };
    }

    // Delete auth.users entry first to immediately revoke all active sessions and JWT tokens.
    // This prevents the ex-employee from re-authenticating even if they have a cached token.
    const supabaseAdmin = createAdminClient();
    const { error: authDeleteError } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (authDeleteError) {
      logger.error({ profileId: id, error: authDeleteError.message }, "Failed to delete auth user during employee deletion");
      return { error: { code: "INTERNAL_ERROR", message: "Failed to revoke user access" } };
    }

    await db.delete(profiles).where(eq(profiles.id, id));

    // Log action in audit logs
    await db.insert(activityLogs).values({
      profileId: authCheck.adminId,
      role: "admin",
      actionType: "employee_deleted",
      entityType: "profiles",
      entityId: id,
      actionDetails: {
        action: "delete_employee",
        fullName: profileRows[0].fullName,
        role: profileRows[0].role,
      },
      createdAt: new Date(),
    });

    logger.warn({ profileId: id, adminId: authCheck.adminId }, "Employee auth + profile deleted; all sessions revoked");
    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to delete employee profile");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Fetches the current authenticated user's profile.
 */
export async function getCurrentProfile() {
  try {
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
      return { error: { code: "NOT_FOUND", message: "Profile not found" } };
    }

    const profile = profileRows[0];
    const serializedProfile = {
      ...profile,
      createdAt: profile.createdAt.toISOString(),
    };

    return { data: serializedProfile };
  } catch (err) {
    logger.error(err, "Failed to get current profile");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

