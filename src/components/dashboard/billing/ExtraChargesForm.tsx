"use client";

import { useReducer } from "react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { Xmark, InfoCircle } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { addExtraCharge } from "@/actions/charges";

interface ExtraChargesFormProps {
  bookingId: string;
  onClose: () => void;
  onSuccess: () => void;
}

type ChargeType = "laundry" | "room_service" | "extra_bedding" | "minibar" | "other";

interface State {
  chargeType: ChargeType;
  amount: string;
  description: string;
  error: string;
  isSubmitting: boolean;
}

type Action =
  | { type: "SET_CHARGE_TYPE"; payload: ChargeType }
  | { type: "SET_AMOUNT"; payload: string }
  | { type: "SET_DESCRIPTION"; payload: string }
  | { type: "SET_ERROR"; payload: string }
  | { type: "SET_IS_SUBMITTING"; payload: boolean };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "SET_CHARGE_TYPE":
      return { ...state, chargeType: action.payload };
    case "SET_AMOUNT":
      return { ...state, amount: action.payload };
    case "SET_DESCRIPTION":
      return { ...state, description: action.payload };
    case "SET_ERROR":
      return { ...state, error: action.payload };
    case "SET_IS_SUBMITTING":
      return { ...state, isSubmitting: action.payload };
    default:
      return state;
  }
}

export function ExtraChargesForm({
  bookingId,
  onClose,
  onSuccess,
}: ExtraChargesFormProps) {
  const [state, dispatch] = useReducer(reducer, {
    chargeType: "room_service",
    amount: "",
    description: "",
    error: "",
    isSubmitting: false,
  });

  const { chargeType, amount, description, error, isSubmitting } = state;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch({ type: "SET_ERROR", payload: "" });

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      dispatch({ type: "SET_ERROR", payload: "Please enter a valid positive amount." });
      return;
    }

    dispatch({ type: "SET_IS_SUBMITTING", payload: true });
    try {
      const res = await addExtraCharge({
        bookingId,
        chargeType,
        description: description.trim() || undefined,
        amount: parsedAmount,
      });

      if (res.error) {
        dispatch({ type: "SET_ERROR", payload: res.error.message });
      } else {
        onSuccess();
        onClose();
      }
    } catch (err: unknown) {
      dispatch({ type: "SET_ERROR", payload: err instanceof Error ? err.message : "An unexpected error occurred while adding the charge." });
    } finally {
      dispatch({ type: "SET_IS_SUBMITTING", payload: false });
    }
  };

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close extra charges form"
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-xs z-45 transition-opacity cursor-default"
      />

      {/* Slide-out Drawer */}
      <LazyMotion features={domAnimation}>
      <m.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
        className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-foreground border-l border-border/60 shadow-modal flex flex-col justify-between"
      >
        {/* Header */}
        <div className="p-6 border-b border-border/30 flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs uppercase tracking-widest text-primary font-bold">Folio Incidentals</span>
            <h3 className="font-display text-h2 text-secondary font-semibold">
              Add Extra Charge
            </h3>
          </div>
          <button type="button"
            onClick={onClose}
            className="p-1 rounded-full text-secondary hover:bg-surface/5 transition-colors cursor-pointer"
            aria-label="Close panel"
          >
            <Xmark className="size-6" />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
            {/* Charge Type */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="field-70v0qi" className="text-xs uppercase tracking-widest text-muted font-bold">Charge Type</label>
              <select id="field-70v0qi"
                data-testid="select-charge-type"
                value={chargeType}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => dispatch({ type: "SET_CHARGE_TYPE", payload: e.target.value as ChargeType })}
                className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
              >
                <option value="room_service">Room Service</option>
                <option value="laundry">Laundry</option>
                <option value="extra_bedding">Extra Bedding</option>
                <option value="minibar">Minibar</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Amount */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="field-btgxod" className="text-xs uppercase tracking-widest text-muted font-bold">Amount (Rp)</label>
              <input id="field-btgxod"
                data-testid="input-charge-amount"
                type="number"
                min="0.01"
                step="any"
                required
                value={amount}
                onChange={(e) => dispatch({ type: "SET_AMOUNT", payload: e.target.value })}
                placeholder="e.g. 50000"
                className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
              />
            </div>

            {/* Description */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="field-zv5sk3" className="text-xs uppercase tracking-widest text-muted font-bold">Description</label>
              <textarea id="field-zv5sk3"
                data-testid="input-charge-description"
                value={description}
                onChange={(e) => dispatch({ type: "SET_DESCRIPTION", payload: e.target.value })}
                placeholder="Enter details of the charge (e.g. 2x Shirts laundry, Late dinner order)"
                className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary min-h-[100px] resize-none"
              />
            </div>

            {error && (
              <div className="bg-danger/10 border border-danger/30 text-danger p-3 rounded-card text-xs font-semibold flex items-center gap-2">
                <InfoCircle className="size-4 shrink-0" />
                {error}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-6 border-t border-border/30 bg-surface/10 flex flex-col gap-3">
            <Button
              data-testid="btn-save-charge"
              type="submit"
              variant="default"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? "Adding Charge..." : "Add Incidental Charge"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="w-full"
            >
              Cancel
            </Button>
          </div>
        </form>
      </m.div>
      </LazyMotion>
    </>
  );
}
