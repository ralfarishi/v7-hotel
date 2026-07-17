import { SettingsSidebar } from "@/components/dashboard/settings/SettingsSidebar";
import { Settings } from "iconoir-react";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Header */}
      <div className="border-b border-border/20 pb-6 flex items-center gap-2">
        <Settings className="size-6 text-primary" />
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-widest text-muted font-bold">Administration</span>
          <h1 className="font-display text-h1 text-secondary font-semibold">
            System Settings
          </h1>
        </div>
      </div>

      {/* Main Layout Container */}
      <div className="flex flex-col md:flex-row gap-6 items-start w-full">
        <SettingsSidebar />
        <div className="flex-1 w-full min-w-0">
          {children}
        </div>
      </div>
    </div>
  );
}
