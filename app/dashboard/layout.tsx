import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { profiles } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/settings";
import { DashboardShell } from "@/components/dashboard/shell/DashboardShell";

export const revalidate = 0;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
  const settings = await getSettings();

  return (
    <DashboardShell accessLevel={profile.role} userName={profile.fullName} hotelName={settings.hotel_name}>
      {children}
    </DashboardShell>
  );
}
