import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { InfoCircle } from "iconoir-react";

import { db } from "@/db";
import { profiles } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getRooms, getActiveRoomTypes } from "@/actions/rooms";
import { RoomsBuilderClient } from "@/components/dashboard/settings/RoomsBuilderClient";

export const revalidate = 0;

export default async function RoomsSettingsPage() {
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
          You do not have administrative privileges to manage rooms. Please contact the administrator.
        </p>
      </div>
    );
  }

  // 2. Fetch rooms and active room types
  const [roomsRes, roomTypesRes] = await Promise.all([
    getRooms(),
    getActiveRoomTypes()
  ]);

  const roomsList = "data" in roomsRes && roomsRes.data ? roomsRes.data : [];
  const roomTypesList = "data" in roomTypesRes && roomTypesRes.data ? roomTypesRes.data : [];

  return (
    <RoomsBuilderClient initialRooms={roomsList} roomTypes={roomTypesList} />
  );
}
