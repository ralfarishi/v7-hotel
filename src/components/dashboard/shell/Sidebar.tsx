"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Calendar,
  User,
  Settings,
  LogOut,
  Menu,
  Xmark,
  TaskList,
  GraphUp,
  Journal,
  Printer,
} from "iconoir-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface SidebarProps {
  accessLevel: "admin" | "receptionist" | "housekeeping";
  userName: string;
  hotelName: string;
}

/** Navigation link definitions — hoisted to module scope (pure static, references module-level icon components). */
const SIDEBAR_LINKS = [
  {
    href: "/dashboard/rooms",
    label: "Room Matrix",
    icon: Home,
    allowedAccess: ["admin", "receptionist"],
  },
  {
    href: "/dashboard/bookings",
    label: "Bookings",
    icon: Calendar,
    allowedAccess: ["admin", "receptionist"],
  },
  {
    href: "/dashboard/guests",
    label: "Guests",
    icon: User,
    allowedAccess: ["admin", "receptionist"],
  },
  {
    href: "/dashboard/invoices",
    label: "Invoices",
    icon: Printer,
    allowedAccess: ["admin", "receptionist"],
  },
  {
    href: "/dashboard/housekeeping",
    label: "Housekeeping",
    icon: TaskList,
    allowedAccess: ["admin", "receptionist", "housekeeping"],
  },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    icon: GraphUp,
    allowedAccess: ["admin"],
  },
  {
    href: "/dashboard/audit-logs",
    label: "Audit Logs",
    icon: Journal,
    allowedAccess: ["admin"],
  },
  {
    href: "/dashboard/users",
    label: "User Management",
    icon: User,
    allowedAccess: ["admin"],
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: Settings,
    allowedAccess: ["admin"],
  },
] satisfies { href: string; label: string; icon: React.ComponentType<{ className?: string }>; allowedAccess: string[] }[];

export function Sidebar({ accessLevel, userName, hotelName }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  };

  const filteredLinks = SIDEBAR_LINKS.filter((link) =>
    link.allowedAccess.includes(accessLevel as "admin" | "receptionist" | "housekeeping")
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="md:hidden bg-secondary text-foreground flex items-center justify-between px-6 py-4 border-b border-border/20 z-40 sticky top-0">
        <div className="flex flex-col">
          <span className="font-display text-base font-bold uppercase tracking-wider text-foreground">
            {hotelName}
          </span>
          <span className="text-[10px] text-muted uppercase tracking-widest -mt-0.5">
            PMS Panel
          </span>
        </div>
        <button type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="p-1 text-foreground focus:outline-none"
          aria-label="Toggle Sidebar"
        >
          {isOpen ? <Xmark className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-secondary border-r border-border/10 flex flex-col justify-between transition-transform duration-300 md:translate-x-0 md:sticky md:h-screen ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col gap-8 py-8 px-6">
          {/* Logo Section */}
          <div className="hidden md:flex flex-col">
            <span className="font-display text-h3 font-semibold uppercase tracking-widest text-foreground">
              {hotelName}
            </span>
            <span className="text-xs uppercase tracking-widest text-muted -mt-1">
              PMS Dashboard
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1.5">
            {filteredLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 text-sm font-semibold tracking-wider uppercase rounded-input transition-all ${
                    isActive
                      ? "bg-primary text-foreground"
                      : "text-muted hover:bg-surface/5 hover:text-foreground"
                  }`}
                >
                  <Icon className="size-5 shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Logout */}
        <div className="p-6 border-t border-border/10 flex flex-col gap-4">
          <div className="flex flex-col">
            <span className="text-xs text-muted uppercase font-bold tracking-wider">Signed In As</span>
            <span className="text-sm font-semibold text-foreground truncate">{userName}</span>
            <span className="text-[10px] text-primary uppercase font-bold tracking-widest mt-0.5">
              {accessLevel}
            </span>
          </div>
          <button type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full border border-border/20 hover:border-danger/30 hover:bg-danger/10 hover:text-danger text-muted text-xs uppercase font-bold tracking-widest py-2.5 transition-all cursor-pointer rounded-input"
          >
            <LogOut className="size-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-30 md:hidden animate-fade-in cursor-default"
        />
      )}
    </>
  );
}
