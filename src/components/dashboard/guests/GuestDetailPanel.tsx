"use client";

import { useState } from "react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { Xmark, Mail, Phone, Lock, EditPencil, Calendar, RefreshDouble, Page } from "iconoir-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { decryptGuestIdCard, getGuestBookings } from "@/actions/guests";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

type Guest = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idCardNumber: string | null;
  idCardPhotoUrl: string | null;
  notes: string | null;
  totalBookings: number;
  totalSpent: number;
  createdAt: string;
};

export function GuestDetailPanel({
  guest,
  onClose,
  onEdit,
}: {
  guest: Guest;
  onClose: () => void;
  onEdit: () => void;
}) {
  const [decryptedId, setDecryptedId] = useState<string | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [decryptError, setDecryptError] = useState<string | null>(null);
  
  const [activeTab, setActiveTab] = useState<"profile" | "history">("profile");

  const { data: history = [], isLoading: isLoadingHistory } = useQuery({
    queryKey: ["guestBookings", guest.id],
    queryFn: async () => {
      const res = await getGuestBookings(guest.id);
      if (res && res.error) throw new Error(res.error.message);
      return res.data || [];
    },
    enabled: activeTab === "history",
  });

  const totalSpent = history.reduce((sum: number, b: any) => {
    const chargeSum = b.extraCharges?.reduce((s: number, c: any) => s + Number(c.amount), 0) || 0;
    return sum + Number(b.totalPrice) + chargeSum;
  }, 0);

  const handleToggleDecrypt = async () => {
    if (!guest.idCardNumber) return;
    
    if (decryptedId) {
      setDecryptedId(null);
      return;
    }

    setIsDecrypting(true);
    setDecryptError(null);
    const res = await decryptGuestIdCard(guest.idCardNumber);
    if ("error" in res && res.error) {
      setDecryptError(res.error.message);
    } else if ("data" in res && res.data) {
      setDecryptedId(res.data as string);
    }
    setIsDecrypting(false);
  };

  return (
    <LazyMotion features={domAnimation}>
    <m.div
      initial={{ opacity: 0, x: 32 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 32 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="fixed inset-y-0 right-0 z-40 w-full max-w-sm bg-foreground border-l border-border/50 shadow-modal flex flex-col"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-border/30">
        <div>
          <span className="text-xs uppercase tracking-widest text-muted font-bold">
            Guest Profile
          </span>
          <h2 className="font-display text-h3 text-secondary font-semibold mt-0.5 flex items-center gap-2">
            {guest.firstName} {guest.lastName}
            {guest.totalBookings > 1 && (
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border text-success border-success/20 bg-success/5 translate-y-[1px]">
                Returning
              </span>
            )}
          </h2>
        </div>
        <button type="button"
          onClick={onClose}
          aria-label="Close guest profile panel"
          className="text-muted hover:text-secondary transition-colors cursor-pointer p-1 rounded-input"
        >
          <Xmark className="size-5" />
        </button>
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto flex flex-col">
        
        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-border/30 px-6 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`pb-2 px-1 text-xs uppercase tracking-widest font-bold border-b-2 transition-colors ${
              activeTab === "profile" ? "border-primary text-primary" : "border-transparent text-muted hover:text-secondary"
            }`}
          >
            Profile Data
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`pb-2 px-1 text-xs uppercase tracking-widest font-bold border-b-2 transition-colors ml-4 ${
              activeTab === "history" ? "border-primary text-primary" : "border-transparent text-muted hover:text-secondary"
            }`}
          >
            Booking History
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5">
          {activeTab === "profile" ? (
            <>
              {/* Avatar */}
              <div className="flex items-center gap-4 p-4 bg-surface/30 rounded-card border border-border/30">
                <div className="size-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <span className="text-primary font-bold font-display text-lg">
                    {guest.firstName[0]}{guest.lastName[0]}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-secondary text-sm">
                    {guest.firstName} {guest.lastName}
                  </p>
                  <p className="text-xs text-muted">
                    Registered {format(new Date(guest.createdAt), "MMM d, yyyy")}
                  </p>
                </div>
              </div>

              {/* CRM Stats row */}
              <div className="grid grid-cols-2 gap-3 mb-1">
                <div className="p-3 bg-surface/20 border border-border/30 rounded-card flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-muted font-bold">Lifetime Value</span>
                  <span className="font-display text-h3 font-semibold text-secondary">
                    Rp {guest.totalSpent.toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="p-3 bg-surface/20 border border-border/30 rounded-card flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-muted font-bold">Total Stays</span>
                  <span className="font-display text-h3 font-semibold text-secondary">{guest.totalBookings}</span>
                </div>
              </div>

              {/* Contact Details */}
              <div className="flex flex-col gap-3">
                <span className="text-[10px] uppercase font-bold tracking-widest text-muted">
                  Contact Information
                </span>

                <div className="flex items-center gap-3 p-3 bg-surface/20 rounded-input border border-border/30">
                  <Mail className="size-4 text-primary shrink-0" />
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted font-bold">Email</p>
                    <p className="text-sm font-medium text-secondary">{guest.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-surface/20 rounded-input border border-border/30">
                  <Phone className="size-4 text-primary shrink-0" />
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted font-bold">Phone</p>
                    <p className="text-sm font-medium text-secondary">{guest.phone}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-surface/20 rounded-input border border-border/30">
                  <Lock className="size-4 text-primary shrink-0" />
                  <div className="flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-muted font-bold">
                      ID Card Number
                    </p>
                    {guest.idCardNumber ? (
                      <div className="flex items-center justify-between mt-0.5">
                        <p className={`text-sm font-medium ${decryptedId ? "text-secondary font-mono tracking-wider" : "text-muted italic"}`}>
                          {decryptedId ? decryptedId : "Encrypted (Vault)"}
                        </p>
                        <Button 
                          variant="ghost" 
                          size="xs" 
                          className="h-6 px-2 text-[10px] text-primary"
                          onClick={handleToggleDecrypt}
                          disabled={isDecrypting}
                        >
                          {isDecrypting ? "Loading..." : decryptedId ? "Hide" : "View"}
                        </Button>
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-muted italic mt-0.5">Not provided</p>
                    )}
                    {decryptError && (
                      <p className="text-[10px] text-danger mt-1">{decryptError}</p>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* History Timeline */}
              <div className="flex flex-col gap-3">
                <span className="text-[10px] uppercase font-bold tracking-widest text-muted">
                  Booking Timeline
                </span>
                
                {isLoadingHistory ? (
                  <div className="flex flex-col gap-3">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-20 bg-surface/10 animate-pulse rounded-card border border-border/20" />
                    ))}
                  </div>
                ) : history.length === 0 ? (
                  <div className="p-6 text-center text-muted text-sm border border-border/20 rounded-card border-dashed">
                    No bookings found for this guest.
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {history.map((booking: any) => (
                      <Link
                        key={booking.id}
                        href={`/dashboard/bookings/${booking.bookingRef}`}
                        className="group p-4 bg-foreground border border-border/40 rounded-card hover:border-primary/50 hover:shadow-card transition-all flex flex-col gap-2 relative"
                        onClick={onClose}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-secondary group-hover:text-primary transition-colors">
                              {booking.room?.roomType?.name || "Unassigned"}
                            </span>
                            <span className="text-[10px] font-mono text-muted">{booking.bookingRef}</span>
                          </div>
                          <span className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${
                            booking.status === "checked_out" ? "bg-success/10 text-success border-success/20" :
                            booking.status === "cancelled" ? "bg-danger/10 text-danger border-danger/20" :
                            "bg-warning/10 text-warning border-warning/20"
                          }`}>
                            {booking.status.replace("_", " ")}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-1.5 mt-1 text-xs text-muted">
                          <Calendar className="size-3.5" />
                          <span>
                            {format(new Date(booking.checkInDate), "MMM d")} - {format(new Date(booking.checkOutDate), "MMM d, yyyy")}
                          </span>
                        </div>
                        
                        <div className="absolute bottom-4 right-4 flex items-center gap-1 text-primary opacity-0 group-hover:opacity-100 transition-opacity text-xs font-semibold">
                          <Page className="size-3.5" /> View Folio
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Panel Footer */}
      <div className="px-6 py-4 border-t border-border/30 flex gap-3">
        <Button variant="outline" size="sm" className="flex-1" onClick={onClose}>
          Close
        </Button>
        <Button
          variant="default"
          size="sm"
          className="flex-1 flex items-center gap-1.5"
          onClick={onEdit}
        >
          <EditPencil className="size-4" /> Edit
        </Button>
      </div>
    </m.div>
    </LazyMotion>
  );
}
