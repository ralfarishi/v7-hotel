import { redirect } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { InfoCircle } from "iconoir-react";

import { db } from "@/db";
import { pricingRules, roomTypes, profiles } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { PricingClient } from "@/components/dashboard/settings/PricingClient";

// Force dynamic execution
export const revalidate = 0;

export default async function PricingSettingsPage() {
  // 1. Authenticate user and verify Admin role
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profileRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (profileRows.length === 0) {
    redirect("/login");
  }

  const profile = profileRows[0];

  // Admin gate
  if (profile.role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-foreground border border-danger/20 rounded-card text-center gap-4 w-full">
        <InfoCircle className="size-10 text-danger" />
        <h3 className="font-display text-h3 text-secondary font-bold">Access Forbidden</h3>
        <p className="text-xs text-muted max-w-sm">
          You do not have administrative privileges to manage seasonal or weekend pricing rules. Please contact the administrator.
        </p>
      </div>
    );
  }

  // 2. Fetch room types and rules
  const [types, rules] = await Promise.all([
    db
      .select({ id: roomTypes.id, name: roomTypes.name })
      .from(roomTypes)
      .where(eq(roomTypes.isActive, true)),
    db.query.pricingRules.findMany({
      orderBy: [desc(pricingRules.priority)],
      with: {
        roomType: true,
      },
    }),
  ]);

  // 3. Serialize Date fields
  const serializedRules = rules.map((rule) => ({
    id: rule.id,
    roomTypeId: rule.roomTypeId,
    ruleType: rule.ruleType,
    rateAmount: rule.rateAmount,
    daysOfWeek: rule.daysOfWeek,
    startDate: rule.startDate ? rule.startDate : null, // keep Date or serialize as string? Wait, in PricingClient, it is typed as Date | null, but we can pass it as ISO string or Date. Better to pass as string/ISO string and type it accordingly. Let's convert to ISO string.
    endDate: rule.endDate ? rule.endDate : null,
    priority: rule.priority,
    isActive: rule.isActive,
    roomType: rule.roomType
      ? {
          name: rule.roomType.name,
        }
      : null,
  }));

  // Wait! In serializedRules, we should serialize startDate and endDate to ISO string to ensure they transfer cleanly across RSC boundary!
  const fullySerializedRules = serializedRules.map((rule) => ({
    ...rule,
    startDate: rule.startDate ? rule.startDate.toISOString() : null,
    endDate: rule.endDate ? rule.endDate.toISOString() : null,
  }));

  return <PricingClient roomTypes={types} rules={fullySerializedRules} />;
}
