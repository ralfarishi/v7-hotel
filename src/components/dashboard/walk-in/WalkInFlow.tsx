"use client";

import { useReducer, useRef } from "react";
import { Xmark, UserPlus, InfoCircle } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { RoomWithRoomType, RoomType } from "@/hooks/useRooms";
import { WalkInGuestProfile } from "./WalkInGuestProfile";
import { WalkInStayConfig } from "./WalkInStayConfig";
import { walkInReducer, initialWalkInState, validateWalkInField } from "./walkInReducer";

interface WalkInFlowProps {
  rooms: RoomWithRoomType[];
  roomTypes: RoomType[];
  onClose: () => void;
  onCreateWalkIn: (input: {
    guest: {
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
      idCardNumber?: string;
    };
    booking: {
      roomId: string;
      checkOutDate: string;
    };
  }) => Promise<unknown>;
  isProcessing: boolean;
}

export function WalkInFlow({
  rooms,
  roomTypes,
  onClose,
  onCreateWalkIn,
  isProcessing,
}: WalkInFlowProps) {
  const [state, dispatch] = useReducer(walkInReducer, initialWalkInState);

  const selectedGuestIdRef = useRef<string | null>(null);
  const selectedRoomIdRef = useRef("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch({ type: "SET_ERROR", payload: "" });

    const errFirstName = validateWalkInField("firstName", state.firstName);
    const errLastName = validateWalkInField("lastName", state.lastName);
    const errEmail = validateWalkInField("email", state.email);
    const errPhone = validateWalkInField("phone", state.phone);

    if (errFirstName) dispatch({ type: "SET_FIELD_ERROR", field: "firstName", error: errFirstName });
    if (errLastName) dispatch({ type: "SET_FIELD_ERROR", field: "lastName", error: errLastName });
    if (errEmail) dispatch({ type: "SET_FIELD_ERROR", field: "email", error: errEmail });
    if (errPhone) dispatch({ type: "SET_FIELD_ERROR", field: "phone", error: errPhone });

    if (errFirstName || errLastName || errEmail || errPhone) {
      dispatch({ type: "SET_ERROR", payload: "Please fix the validation errors in the form." });
      return;
    }

    if (!selectedRoomIdRef.current) {
      dispatch({ type: "SET_ERROR", payload: "Please select a room type with available rooms." });
      return;
    }

    if (!state.checkOutDate) {
      dispatch({ type: "SET_ERROR", payload: "Please select a check-out date." });
      return;
    }

    try {
      const checkoutIso = new Date(state.checkOutDate).toISOString();
      await onCreateWalkIn({
        guest: {
          firstName: state.firstName,
          lastName: state.lastName,
          email: state.email,
          phone: state.phone,
          idCardNumber: state.idCardNumber.trim() || undefined,
        },
        booking: {
          roomId: selectedRoomIdRef.current,
          checkOutDate: checkoutIso,
        },
      });
      onClose();
    } catch (err: unknown) {
      dispatch({
        type: "SET_ERROR",
        payload: err instanceof Error ? err.message : "An unexpected error occurred during walk-in booking"
      });
    }
  };

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close walk-in form"
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-xs z-45 transition-opacity cursor-default"
      />

      {/* Dialog Modal */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-lg bg-foreground border border-border/70 rounded-card shadow-modal p-6 flex flex-col gap-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-border/20 pb-3">
          <div className="flex items-center gap-2 text-primary">
            <UserPlus className="size-5" />
            <h4 className="font-display text-h3 text-secondary font-semibold">
              New Walk-In Booking
            </h4>
          </div>
          <button type="button"
            onClick={onClose}
            className="p-1 rounded-full text-secondary hover:bg-surface/5 transition-colors cursor-pointer"
            aria-label="Close walk-in modal"
          >
            <Xmark className="size-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <WalkInGuestProfile
            state={state}
            dispatch={dispatch}
            selectedGuestIdRef={selectedGuestIdRef}
          />

          <WalkInStayConfig
            state={state}
            dispatch={dispatch}
            rooms={rooms}
            roomTypes={roomTypes}
            selectedRoomIdRef={selectedRoomIdRef}
          />

          {state.error && (
            <div className="bg-danger/10 border border-danger/30 text-danger p-3 rounded-card text-xs font-semibold flex items-center gap-2">
              <InfoCircle className="size-4 shrink-0" />
              {state.error}
            </div>
          )}

          {/* Footer actions */}
          <div className="flex justify-end gap-3 border-t border-border/20 pt-4 mt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isProcessing}>
              Cancel
            </Button>
            <Button type="submit" variant="default" size="sm" disabled={isProcessing}>
              {isProcessing ? "Booking..." : "Create & Check-In"}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
