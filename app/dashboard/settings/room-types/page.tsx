import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { InfoCircle } from "iconoir-react";

import { db } from "@/db";
import { profiles } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getAllRoomTypes } from "@/actions/rooms";
import { RoomTypesClient } from "@/components/dashboard/settings/RoomTypesClient";

export const revalidate = 0;

export default async function RoomTypesSettingsPage() {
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
          You do not have administrative privileges to manage room types. Please contact the administrator.
        </p>
      </div>
    );
  }

  // 2. Fetch all room types
  const res = await getAllRoomTypes();
  const list = "data" in res && res.data ? res.data : [];

  return (
    <RoomTypesClient initialRoomTypes={list} />
  );
}
