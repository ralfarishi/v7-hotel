"use client";

import { User } from "iconoir-react";

type GuestProfileCardProps = {
  guest: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  } | null;
};

export function GuestProfileCard({ guest }: GuestProfileCardProps) {
  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b border-border/20 pb-2">
        <User className="size-5 text-primary" />
        <h3 className="text-xs uppercase tracking-widest text-primary font-bold">
          Guest Profile
        </h3>
      </div>
      {guest ? (
        <div className="flex flex-col gap-2.5 text-xs text-secondary font-medium">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Name</span>
            <span className="text-sm font-semibold">{guest.firstName} {guest.lastName}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Email</span>
            <span>{guest.email}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Phone</span>
            <span>{guest.phone}</span>
          </div>
        </div>
      ) : (
        <span className="text-xs text-muted">No guest associated.</span>
      )}
    </div>
  );
}
