"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Bed, WarningTriangle, DoubleCheck } from "iconoir-react";

import { Button } from "@/components/ui/button";
import { deleteRoomType, updateRoomType } from "@/actions/rooms";

import { RoomTypeRow } from "./room-types/types";
import { RoomTypeCard } from "./room-types/RoomTypeCard";
import { RoomTypeForm } from "./room-types/RoomTypeForm";

type RoomTypesClientProps = {
  initialRoomTypes: RoomTypeRow[];
};

// react-doctor-disable-next-line react-doctor/prefer-useReducer
export function RoomTypesClient({ initialRoomTypes }: RoomTypesClientProps) {
  const router = useRouter();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingType, setEditingType] = useState<RoomTypeRow | null>(null);
  
  // Status/Error states
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deactivateConfirmId, setDeactivateConfirmId] = useState<string | null>(null);

  const handleOpenAdd = () => {
    setEditingType(null);
    setError("");
    setSuccessMsg("");
    setIsFormOpen(true);
    setDeactivateConfirmId(null);
  };

  const handleOpenEdit = (type: RoomTypeRow) => {
    setEditingType(type);
    setError("");
    setSuccessMsg("");
    setIsFormOpen(true);
    setDeactivateConfirmId(null);
  };

  const handleFormSuccess = () => {
    setIsFormOpen(false);
    setEditingType(null);
    setSuccessMsg(editingType ? "Room type updated successfully!" : "Room type created successfully!");
    router.refresh();
  };

  const handleDeactivate = async (id: string) => {
    setError("");
    setSuccessMsg("");
    setIsSubmitting(true);

    try {
      const res = await deleteRoomType(id);
      if ("error" in res && res.error) {
        setError(res.error.message);
      } else {
        setDeactivateConfirmId(null);
        setSuccessMsg("Room type deactivated successfully.");
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (type: RoomTypeRow) => {
    setError("");
    setSuccessMsg("");
    setIsSubmitting(true);

    try {
      const res = await updateRoomType({
        id: type.id,
        isActive: !type.isActive,
      });

      if ("error" in res && res.error) {
        setError(res.error.message);
      } else {
        setSuccessMsg(`Room type ${!type.isActive ? "activated" : "deactivated"} successfully.`);
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Header section */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 border border-border/50 rounded-full text-secondary">
            <Bed className="size-5 text-primary" />
          </div>
          <div className="flex flex-col">
            <h2 className="font-display text-h3 text-secondary font-bold">
              Room Types Configuration
            </h2>
            <span className="text-xs text-muted">
              Configure room capacities, standard base rates, and photos.
            </span>
          </div>
        </div>

        {!isFormOpen && (
          <Button
            variant="default"
            size="sm"
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 h-9 font-bold text-xs uppercase tracking-wider"
          >
            <Plus className="size-4" /> Add Room Type
          </Button>
        )}
      </div>

      {/* Message banners */}
      {error && (
        <div className="bg-danger text-foreground p-4 rounded-card text-xs font-bold flex items-center gap-2 shadow-sm">
          <WarningTriangle className="size-4 shrink-0 text-foreground" />
          {error}
        </div>
      )}

      {successMsg && !error && (
        <div className="bg-success text-foreground p-3 rounded-card text-xs font-bold flex items-center gap-2 shadow-sm">
          <DoubleCheck className="size-4 shrink-0 text-foreground" />
          {successMsg}
        </div>
      )}

      {/* Editor Form */}
      {isFormOpen && (
        <RoomTypeForm
          editingType={editingType}
          onClose={() => setIsFormOpen(false)}
          onSuccess={handleFormSuccess}
        />
      )}

      {/* Luxury-Refined Room Types Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {initialRoomTypes.map((type) => (
          <RoomTypeCard
            key={type.id}
            type={type}
            onEdit={handleOpenEdit}
            onToggleActive={handleToggleActive}
            onDeactivate={handleDeactivate}
            isSubmitting={isSubmitting}
            deactivateConfirmId={deactivateConfirmId}
            setDeactivateConfirmId={setDeactivateConfirmId}
          />
        ))}
      </div>
    </div>
  );
}

