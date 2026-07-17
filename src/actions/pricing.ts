"use server";

import { db } from "@/db";
import { pricingRules, profiles, activityLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";

const createRuleSchema = z.object({
  roomTypeId: z.uuid(),
  ruleType: z.enum(["weekend", "seasonal"]),
  rateAmount: z.number().positive("Rate amount must be a positive number"),
  daysOfWeek: z.array(z.number().min(0).max(6)).optional(), // 0 = Sunday, 6 = Saturday
  startDate: z.iso.datetime().optional().or(z.date()).optional(),
  endDate: z.iso.datetime().optional().or(z.date()).optional(),
  priority: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

const updateRuleSchema = createRuleSchema.partial().extend({
  id: z.uuid(),
});

/**
 * Helper to authenticate user and verify they have admin role.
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

  return { userId: user.id };
}

/**
 * Creates a new pricing rule (weekend/seasonal rate overrides).
 */
export async function createPricingRule(input: z.infer<typeof createRuleSchema>) {
  try {
    const parseResult = createRuleSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const data = parseResult.data;

    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    // Additional validations based on ruleType
    if (data.ruleType === "weekend" && (!data.daysOfWeek || data.daysOfWeek.length === 0)) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: "Weekend rules require specifying days of week",
        },
      };
    }
    if (data.ruleType === "seasonal" && (!data.startDate || !data.endDate)) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: "Seasonal rules require specifying start and end dates",
        },
      };
    }

    const [newRule] = await db
      .insert(pricingRules)
      .values({
        roomTypeId: data.roomTypeId,
        ruleType: data.ruleType,
        rateAmount: data.rateAmount.toString(),
        daysOfWeek: data.daysOfWeek || null,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        priority: data.priority,
        isActive: data.isActive,
        createdAt: new Date(),
      })
      .returning();

    // Log in activity_logs
    await db.insert(activityLogs).values({
      profileId: authCheck.userId,
      role: "admin",
      actionType: "pricing_rule_changed",
      entityType: "pricing_rules",
      entityId: newRule.id,
      actionDetails: {
        action: "create",
        rule_type: data.ruleType,
        rate_amount: data.rateAmount,
        priority: data.priority,
      },
      createdAt: new Date(),
    });

    logger.info({ ruleId: newRule.id, adminId: authCheck.userId }, "Pricing rule created");
    return { data: newRule };
  } catch (err) {
    logger.error(err, "Failed to create pricing rule");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Updates an existing pricing rule.
 */
export async function updatePricingRule(input: z.infer<typeof updateRuleSchema>) {
  try {
    const parseResult = updateRuleSchema.safeParse(input);
    if (!parseResult.success) {
      return {
        error: {
          code: "BAD_REQUEST",
          message: parseResult.error.issues[0].message,
        },
      };
    }
    const { id, ...data } = parseResult.data;

    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    const ruleRows = await db
      .select()
      .from(pricingRules)
      .where(eq(pricingRules.id, id))
      .limit(1);

    if (ruleRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Pricing rule not found" } };
    }

    const updateFields: Partial<typeof pricingRules.$inferInsert> = {};
    if (data.roomTypeId !== undefined) updateFields.roomTypeId = data.roomTypeId;
    if (data.ruleType !== undefined) updateFields.ruleType = data.ruleType;
    if (data.rateAmount !== undefined) updateFields.rateAmount = data.rateAmount.toString();
    if (data.daysOfWeek !== undefined) updateFields.daysOfWeek = data.daysOfWeek;
    if (data.startDate !== undefined) updateFields.startDate = data.startDate ? new Date(data.startDate) : null;
    if (data.endDate !== undefined) updateFields.endDate = data.endDate ? new Date(data.endDate) : null;
    if (data.priority !== undefined) updateFields.priority = data.priority;
    if (data.isActive !== undefined) updateFields.isActive = data.isActive;

    const [updatedRule] = await db
      .update(pricingRules)
      .set(updateFields)
      .where(eq(pricingRules.id, id))
      .returning();

    // Log in activity_logs
    await db.insert(activityLogs).values({
      profileId: authCheck.userId,
      role: "admin",
      actionType: "pricing_rule_changed",
      entityType: "pricing_rules",
      entityId: id,
      actionDetails: {
        action: "update",
        changes: data,
      },
      createdAt: new Date(),
    });

    logger.info({ ruleId: id, adminId: authCheck.userId }, "Pricing rule updated");
    return { data: updatedRule };
  } catch (err) {
    logger.error(err, "Failed to update pricing rule");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}

/**
 * Deletes an existing pricing rule.
 */
export async function deletePricingRule(id: string) {
  try {
    const authCheck = await verifyAdmin();
    if ("error" in authCheck) return authCheck;

    const ruleRows = await db
      .select()
      .from(pricingRules)
      .where(eq(pricingRules.id, id))
      .limit(1);

    if (ruleRows.length === 0) {
      return { error: { code: "NOT_FOUND", message: "Pricing rule not found" } };
    }

    const rule = ruleRows[0];

    await db
      .delete(pricingRules)
      .where(eq(pricingRules.id, id));

    // Log in activity_logs
    await db.insert(activityLogs).values({
      profileId: authCheck.userId,
      role: "admin",
      actionType: "pricing_rule_changed",
      entityType: "pricing_rules",
      entityId: id,
      actionDetails: {
        action: "delete",
        rule_type: rule.ruleType,
        rate_amount: rule.rateAmount,
        room_type_id: rule.roomTypeId,
      },
      createdAt: new Date(),
    });

    logger.info({ ruleId: id, adminId: authCheck.userId }, "Pricing rule deleted");
    return { data: { success: true } };
  } catch (err) {
    logger.error(err, "Failed to delete pricing rule");
    return { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } };
  }
}
