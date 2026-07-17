"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { Sidebar } from "@/components/dashboard/shell/Sidebar";
import { OfflineBanner } from "@/components/dashboard/shell/OfflineBanner";

interface DashboardShellProps {
  accessLevel: "admin" | "receptionist" | "housekeeping";
  userName: string;
  hotelName: string;
  children: React.ReactNode;
}

export function DashboardShell({ accessLevel, userName, hotelName, children }: DashboardShellProps) {
  const queryClient = useQueryClient();
  const supabase = createClient();
  useEffect(() => {
    const roomsChannel = supabase.channel("dashboard-rooms-realtime");
    const bindRooms = roomsChannel.on.bind(roomsChannel);
    bindRooms("postgres_changes", { event: "*", schema: "public", table: "rooms" }, () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    });
    roomsChannel.subscribe();

    const bookingsChannel = supabase.channel("dashboard-bookings-realtime");
    const bindBookings = bookingsChannel.on.bind(bookingsChannel);
    bindBookings("postgres_changes", { event: "*", schema: "public", table: "bookings" }, () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    });
    bookingsChannel.subscribe();

    return () => {
      roomsChannel.unsubscribe();
      bookingsChannel.unsubscribe();
    };
  }, [supabase, queryClient]);

  return (
    <div className="flex flex-col flex-1 min-h-screen">
      <OfflineBanner />
      <div className="flex flex-col md:flex-row min-h-screen bg-background text-secondary">
        <Sidebar accessLevel={accessLevel} userName={userName} hotelName={hotelName} />
        <main className="flex-1 flex flex-col p-6 md:p-10 overflow-visible max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
