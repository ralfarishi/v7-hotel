"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Settings,
  Server,
  Journal,
  Key,
  User,
  Bed,
  Home,
  GraphUp,
} from "iconoir-react";

/** Settings sidebar navigation groups — hoisted to module scope (pure static). */
const SETTINGS_GROUPS = [
  {
    title: "General",
    items: [
      { href: "/dashboard/settings", label: "General Settings", icon: Settings },
      { href: "/dashboard/settings/system", label: "System & Backups", icon: Server },
    ],
  },
  {
    title: "Branding",
    items: [
      { href: "/dashboard/settings/branding", label: "Branding & CMS", icon: Journal },
      { href: "/dashboard/settings/integrations", label: "Integrations", icon: Key },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/dashboard/settings/room-types", label: "Room Types", icon: Bed },
      { href: "/dashboard/settings/rooms", label: "Rooms Builder", icon: Home },
      { href: "/dashboard/settings/pricing", label: "Pricing Overrides", icon: GraphUp },
    ],
  },
] satisfies { title: string; items: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[] }[];

export function SettingsSidebar() {
  const pathname = usePathname();

  const groups = SETTINGS_GROUPS;

  return (
    <>
      {/* Desktop Navigation sidebar */}
      <div className="hidden md:flex flex-col gap-6 w-64 shrink-0 bg-foreground border border-border/30 rounded-card p-5 md:sticky md:top-6">
        {groups.map((group) => (
          <div key={group.title} className="flex flex-col gap-2">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted px-3">
              {group.title}
            </h3>
            <div className="flex flex-col gap-1">
              {group.items.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-input text-sm font-medium transition-all ${
                      isActive
                        ? "bg-surface text-secondary border-l-2 border-primary -ml-px"
                        : "text-muted hover:text-secondary hover:bg-surface/50"
                    }`}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Mobile Navigation strip */}
      <div className="md:hidden w-full overflow-x-auto bg-foreground border border-border/30 rounded-card p-2 scrollbar-none mb-4">
        <div className="flex gap-2 whitespace-nowrap min-w-max">
          {groups.reduce<React.ReactNode[]>((acc, group) => {
            for (const item of group.items) {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              acc.push(
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-input text-xs font-bold uppercase tracking-wider transition-all border ${
                    isActive
                      ? "bg-surface text-secondary border-border"
                      : "border-transparent text-muted hover:text-secondary"
                  }`}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            }
            return acc;
          }, [])}
        </div>
      </div>
    </>
  );
}
