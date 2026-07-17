import { redirect } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { InfoCircle, User as UserIcon } from "iconoir-react";

import { db } from "@/db";
import { profiles } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { UserManagementClient } from "@/components/dashboard/settings/UserManagementClient";

// Force dynamic execution
export const revalidate = 0;

export default async function UsersSettingsPage() {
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
          You do not have administrative privileges to manage user credentials. Please contact the administrator.
        </p>
      </div>
    );
  }

  // 2. Fetch all employee profiles
  const list = await db
    .select()
    .from(profiles)
    .orderBy(desc(profiles.createdAt));

  // 3. Serialize profiles
  const serializedList = list.map((emp) => ({
    id: emp.id,
    fullName: emp.fullName,
    role: emp.role,
    createdAt: emp.createdAt.toISOString(),
  }));

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Header */}
      <div className="border-b border-border/20 pb-6 flex items-center gap-2">
        <UserIcon className="size-6 text-primary" />
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-widest text-muted font-bold">Administration</span>
          <h1 className="font-display text-h1 text-secondary font-semibold">
            User Management
          </h1>
        </div>
      </div>
      
      <UserManagementClient
        employees={serializedList}
        currentUserId={user.id}
      />
    </div>
  );
}
