"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence } from "framer-motion";
import {
  Search,
  UserPlus,
  Xmark,
  EditPencil,
  Eye,
  RefreshDouble,
  User,
} from "iconoir-react";
import { ColumnDef } from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { GuestFormModal } from "@/components/dashboard/guests/GuestFormModal";
import { GuestDetailPanel } from "@/components/dashboard/guests/GuestDetailPanel";
import { getGuests } from "@/actions/guests";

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

/* ============================================================
   Main Guests Page
   ============================================================ */
export default function GuestsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);

  // Fetch guests using Drizzle Server Action
  const { data: guests = [], isLoading, refetch } = useQuery<Guest[]>({
    queryKey: ["guests"],
    queryFn: async () => {
      const res = await getGuests();
      if ("error" in res && res.error) {
        throw new Error(res.error.message);
      }
      const data = res.data || [];

      return data.map((g) => ({
        id: g.id,
        firstName: g.firstName,
        lastName: g.lastName,
        email: g.email,
        phone: g.phone,
        idCardNumber: g.idCardNumber,
        idCardPhotoUrl: g.idCardPhotoUrl,
        notes: g.notes,
        totalBookings: g.totalBookings,
        totalSpent: g.totalSpent,
        createdAt: g.createdAt,
      })) as Guest[];
    },
  });

  const filteredGuests =
    guests?.filter((g) => {
      const q = search.toLowerCase();
      return (
        g.firstName.toLowerCase().includes(q) ||
        g.lastName.toLowerCase().includes(q) ||
        g.email.toLowerCase().includes(q) ||
        g.phone.includes(q) ||
        (g.idCardNumber && g.idCardNumber.toLowerCase().includes(q))
      );
    }) || [];

  const columns: ColumnDef<Guest>[] = [
    {
      accessorKey: "guest",
      header: "Guest",
      cell: ({ row }) => {
        const guest = row.original;
        return (
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <span className="text-primary font-bold text-xs">
                {guest.firstName[0]}
                {guest.lastName[0]}
              </span>
            </div>
            <div>
              <p className="font-semibold text-secondary">
                {guest.firstName} {guest.lastName}
              </p>
              <p className="text-xs text-muted sm:hidden">{guest.email}</p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "loyalty",
      header: "Status",
      cell: ({ row }) => {
        const total = row.original.totalBookings;
        return total > 1 ? (
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border text-success border-success/20 bg-[#EBF3EE]">
            Returning
          </span>
        ) : (
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border text-muted border-border/40 bg-surface/30">
            New
          </span>
        );
      },
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => <span className="text-muted font-medium">{row.original.email}</span>,
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => <span className="text-muted font-medium">{row.original.phone}</span>,
    },
    {
      accessorKey: "idCardNumber",
      header: "ID Card",
      cell: ({ row }) =>
        row.original.idCardNumber ? (
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border text-info border-info/20 bg-[#E8F0F9]">
            On File
          </span>
        ) : (
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border text-muted border-border/40 bg-surface/30">
            None
          </span>
        ),
    },
    {
      accessorKey: "createdAt",
      header: "Registered",
      cell: ({ row }) => (
        <span className="text-muted text-xs">
          {new Date(row.original.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const guest = row.original;
        return (
          <div className="flex items-center gap-2 justify-end">
            <Button
              variant="outline"
              size="xs"
              onClick={() => setSelectedGuest(guest)}
              className="flex items-center gap-1"
            >
              <Eye className="size-3.5" />
              <span className="hidden sm:inline">View</span>
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => openEdit(guest)}
              className="flex items-center gap-1"
            >
              <EditPencil className="size-3.5" />
              <span className="hidden sm:inline">Edit</span>
            </Button>
          </div>
        );
      },
    },
  ];

  const openCreate = () => {
    setEditingGuest(null);
    setIsFormOpen(true);
  };

  const openEdit = (guest: Guest) => {
    setEditingGuest(guest);
    setSelectedGuest(null);
    setIsFormOpen(true);
  };

  const handleFormSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["guests"] });
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/20 pb-6">
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-widest text-muted font-bold">
            Directory
          </span>
          <h1 className="font-display text-h1 text-secondary font-semibold">
            Guest Profiles
          </h1>
        </div>

        <div className="flex items-center gap-3 self-stretch sm:self-auto">
          <Button
            variant="outline"
            size="xs"
            onClick={() => refetch()}
            className="flex items-center gap-1.5 h-9"
          >
            <RefreshDouble className="size-4" /> Refresh
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={openCreate}
            className="flex items-center gap-1.5 h-9"
          >
            <UserPlus className="size-4" /> New Guest
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email or phone..."
          aria-label="Search guests"
          className="w-full bg-foreground border border-border/60 rounded-input pl-10 pr-4 py-2.5 text-sm text-secondary placeholder:text-muted/60 focus-visible:outline-none focus-visible:border-primary transition-colors"
        />
        {search && (
          <button type="button"
            onClick={() => setSearch("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-secondary transition-colors cursor-pointer"
          >
            <Xmark className="size-4" />
          </button>
        )}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Guests", value: guests.length },
          { label: "Search Results", value: filteredGuests.length },
          {
            label: "With ID Card",
            value: guests.filter((g) => g.idCardNumber).length,
          },
        ].map(({ label, value }) => (
          <div
            key={label}
            className="bg-foreground border border-border/50 rounded-card px-5 py-4 shadow-card"
          >
            <p className="text-[10px] uppercase tracking-widest text-muted font-bold">{label}</p>
            <p className="font-display text-h2 text-secondary font-bold mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Guests Table */}
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-14 bg-foreground border border-border/30 rounded-card animate-pulse"
            />
          ))}
        </div>
      ) : filteredGuests.length === 0 ? (
        <div className="text-center p-16 bg-foreground border border-border/40 rounded-card flex flex-col items-center gap-3">
          <User className="size-8 text-muted/40" />
          <p className="text-muted text-sm font-medium">
            {search ? "No guests match your search." : "No guests registered yet."}
          </p>
          {!search && (
            <Button variant="default" size="sm" onClick={openCreate}>
              <UserPlus className="size-4 mr-1.5" /> Register First Guest
            </Button>
          )}
        </div>
      ) : (
        <div className="border border-border/65 rounded-card overflow-hidden bg-foreground shadow-card">
          <DataTable columns={columns} data={filteredGuests} />
        </div>
      )}

      {/* Guest Detail Panel */}
      <AnimatePresence>
        {selectedGuest && (
          <GuestDetailPanel
            guest={selectedGuest}
            onClose={() => setSelectedGuest(null)}
            onEdit={() => openEdit(selectedGuest)}
          />
        )}
      </AnimatePresence>

      {/* Create / Edit Form Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <GuestFormModal
            guest={editingGuest}
            onClose={() => {
              setIsFormOpen(false);
              setEditingGuest(null);
            }}
            onSuccess={handleFormSuccess}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
