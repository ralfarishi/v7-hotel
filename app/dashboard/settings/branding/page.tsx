import { getHotelSettingsAction } from "@/actions/settings";
import { getCurrentProfile } from "@/actions/employees";
import { redirect } from "next/navigation";

import { BrandingClientWrapper } from "./BrandingClientWrapper";

export const revalidate = 0;

export default async function BrandingSettingsPage() {
  // 1. Fetch current profile server-side to enforce role gate
  const profileRes = await getCurrentProfile();
  if ("error" in profileRes && profileRes.error) {
    redirect("/login");
  }

  const profile = profileRes.data;
  if (!profile || profile.role !== "admin") {
    // Return access forbidden UI
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-foreground border border-danger/20 rounded-card text-center gap-4">
        <h3 className="font-display text-h3 text-secondary font-bold">Access Forbidden</h3>
        <p className="text-xs text-muted max-w-sm">
          You do not have administrative privileges to access hotel system settings. Please contact the administrator.
        </p>
      </div>
    );
  }

  // 2. Fetch settings rows
  const settingsRes = await getHotelSettingsAction();
  const settingsRows = settingsRes.data || [];

  return (
    <BrandingClientWrapper initialSettings={settingsRows} />
  );
}
