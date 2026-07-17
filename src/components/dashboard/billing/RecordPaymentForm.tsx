"use client";

import { useReducer } from "react";

type PaymentType = "deposit" | "final_payment" | "refund";

interface State {
  paymentType: PaymentType;
  amount: string;
  referenceId: string;
  error: string;
  isSubmitting: boolean;
}

type Action =
  | { type: "SET_PAYMENT_TYPE"; payload: PaymentType }
  | { type: "SET_AMOUNT"; payload: string }
  | { type: "SET_REFERENCE_ID"; payload: string }
  | { type: "SET_ERROR"; payload: string }
  | { type: "SET_IS_SUBMITTING"; payload: boolean };

const initialState: State = {
  paymentType: "final_payment",
  amount: "",
  referenceId: "",
  error: "",
  isSubmitting: false,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "SET_PAYMENT_TYPE":
      return { ...state, paymentType: action.payload };
    case "SET_AMOUNT":
      return { ...state, amount: action.payload };
    case "SET_REFERENCE_ID":
      return { ...state, referenceId: action.payload };
    case "SET_ERROR":
      return { ...state, error: action.payload };
    case "SET_IS_SUBMITTING":
      return { ...state, isSubmitting: action.payload };
    default:
      return state;
  }
}
import { LazyMotion, domAnimation, m } from "framer-motion";
import { Xmark, InfoCircle } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { recordPayment } from "@/actions/payments";

interface RecordPaymentFormProps {
  bookingId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function RecordPaymentForm({
  bookingId,
  onClose,
  onSuccess,
}: RecordPaymentFormProps) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch({ type: "SET_ERROR", payload: "" });

    const parsedAmount = parseFloat(state.amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      dispatch({ type: "SET_ERROR", payload: "Please enter a valid positive amount." });
      return;
    }

    dispatch({ type: "SET_IS_SUBMITTING", payload: true });
    try {
      const res = await recordPayment({
        bookingId,
        paymentType: state.paymentType,
        amount: parsedAmount,
        referenceId: state.referenceId.trim() || undefined,
      });

      if (res.error) {
        dispatch({ type: "SET_ERROR", payload: res.error.message });
      } else {
        onSuccess();
        onClose();
      }
    } catch (err: unknown) {
      dispatch({ type: "SET_ERROR", payload: err instanceof Error ? err.message : "An unexpected error occurred while recording the payment." });
    } finally {
      dispatch({ type: "SET_IS_SUBMITTING", payload: false });
    }
  };

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close payment form"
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
            <span className="text-xs uppercase tracking-widest text-primary font-bold">Folio Settlement</span>
            <h3 className="font-display text-h2 text-secondary font-semibold">
              Record Payment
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
            {/* Payment Type */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="field-7c9a35" className="text-xs uppercase tracking-widest text-muted font-bold">Payment Type</label>
              <select id="field-7c9a35"
                value={state.paymentType}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => dispatch({ type: "SET_PAYMENT_TYPE", payload: e.target.value as PaymentType })}
                className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
              >
                <option value="final_payment">Final Payment</option>
                <option value="deposit">Deposit</option>
                <option value="refund">Refund</option>
              </select>
            </div>

            {/* Amount */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="field-6b5828" className="text-xs uppercase tracking-widest text-muted font-bold">Amount (Rp)</label>
              <input id="field-6b5828"
                type="number"
                min="0.01"
                step="any"
                required
                value={state.amount}
                onChange={(e) => dispatch({ type: "SET_AMOUNT", payload: e.target.value })}
                placeholder="e.g. 150000"
                className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
              />
            </div>

            {/* Reference ID */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="field-c2d2bf" className="text-xs uppercase tracking-widest text-muted font-bold">Reference ID / Code</label>
              <input id="field-c2d2bf"
                type="text"
                value={state.referenceId}
                onChange={(e) => dispatch({ type: "SET_REFERENCE_ID", payload: e.target.value })}
                placeholder="e.g. TX-MIDTRANS-12345, Cash Receipt #"
                className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
              />
            </div>

            {state.error && (
              <div className="bg-danger/10 border border-danger/30 text-danger p-3 rounded-card text-xs font-semibold flex items-center gap-2">
                <InfoCircle className="size-4 shrink-0" />
                {state.error}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-6 border-t border-border/30 bg-surface/10 flex flex-col gap-3">
            <Button
              type="submit"
              variant="default"
              disabled={state.isSubmitting}
              className="w-full"
            >
              {state.isSubmitting ? "Recording..." : "Record Payment Ledger"}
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
