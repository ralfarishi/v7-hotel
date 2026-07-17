"use client";

import { Plus } from "iconoir-react";
import { Button } from "@/components/ui/button";

type FolioChargesStatementProps = {
  bookingId: string;
  status: string;
  totalPrice: string | null;
  extraCharges: Array<{
    id: string;
    chargeType: "laundry" | "room_service" | "extra_bedding" | "minibar" | "other";
    description: string | null;
    amount: string;
    createdAt: Date | string;
    addedByProfile?: {
      fullName: string;
    } | null;
  }>;
  lateCheckoutFee: string | null;
  nights: number;
  nightlyRate: number;
  currencySymbol: string;
  currencyLocale: string;
  taxEnabled: boolean;
  taxName: string;
  taxRate: number;
  onAddIncidentalClick: () => void;
};

export function FolioChargesStatement({
  status,
  totalPrice,
  extraCharges,
  lateCheckoutFee,
  nights,
  nightlyRate,
  currencySymbol,
  currencyLocale,
  taxEnabled,
  taxName,
  taxRate,
  onAddIncidentalClick,
}: FolioChargesStatementProps) {
  const roomPrice = parseFloat(totalPrice || "0");
  const incidentalsTotal = extraCharges.reduce(
    (sum, charge) => sum + parseFloat(charge.amount),
    0
  );
  
  const lateFee = parseFloat(lateCheckoutFee || "0");
  const subtotal = roomPrice + incidentalsTotal + lateFee;
  const tax = taxEnabled ? subtotal * (taxRate / 100) : 0;
  const grandTotal = subtotal + tax;

  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-border/20 pb-2">
        <h3 className="text-xs uppercase tracking-widest text-primary font-bold">
          Folio Charges & Statement
        </h3>
        {(status === "checked_in" || status === "confirmed") && (
          <Button
            data-testid="btn-add-charge"
            variant="outline"
            size="xs"
            onClick={onAddIncidentalClick}
            className="flex items-center gap-1 h-7 font-bold text-[10px]"
          >
            <Plus className="size-3.5" /> Add Incidental
          </Button>
        )}
      </div>

      {/* Charges Statement List */}
      <div className="flex flex-col gap-3 text-sm">
        {/* Room stay charges */}
        <div className="flex justify-between items-center py-2.5 border-b border-border/10">
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold text-secondary">Room Night Charges</span>
            <span className="text-xs text-muted">
              {nights} {nights === 1 ? "Night" : "Nights"} @ {currencySymbol} {nightlyRate.toLocaleString(currencyLocale)}/night
            </span>
          </div>
          <span className="font-mono font-bold text-secondary">
            {currencySymbol} {roomPrice.toLocaleString(currencyLocale)}
          </span>
        </div>

        {/* Incidental charges list */}
        {extraCharges.length > 0 && (
          <div data-testid="extra-charges-list" className="flex flex-col gap-2 border-b border-border/10 pb-3">
            <span className="text-[10px] uppercase font-bold text-muted tracking-wider mt-1">Incidentals & Services</span>
            {extraCharges.map((charge) => (
              <div key={charge.id} className="flex justify-between items-start pl-2">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-secondary capitalize">
                    {charge.chargeType.replace("_", " ")}
                  </span>
                  <span className="text-[10px] text-muted">
                    {charge.description || "No description"}
                    {charge.addedByProfile ? ` • Added by ${charge.addedByProfile.fullName}` : ""}
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold text-secondary">
                  {currencySymbol} {parseFloat(charge.amount).toLocaleString(currencyLocale)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Late check-out fee */}
        {lateFee > 0 && (
          <div className="flex justify-between items-center py-2.5 border-b border-border/10">
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-secondary">Late Check-Out Fee</span>
              <span className="text-xs text-muted">Configured policy charge applied</span>
            </div>
            <span className="font-mono font-bold text-secondary">
              {currencySymbol} {lateFee.toLocaleString(currencyLocale)}
            </span>
          </div>
        )}

        {/* Statement summary */}
        <div className="flex flex-col gap-2 pt-3 border-t border-border/20 self-end w-full sm:w-64 text-xs">
          <div className="flex justify-between text-muted font-medium">
            <span>Subtotal</span>
            <span className="font-mono text-secondary">{currencySymbol} {subtotal.toLocaleString(currencyLocale)}</span>
          </div>
          {taxEnabled && (
            <div className="flex justify-between text-muted font-medium">
              <span>{taxName} ({taxRate}% Tax)</span>
              <span className="font-mono text-secondary">{currencySymbol} {tax.toLocaleString(currencyLocale)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-secondary border-t border-border/10 pt-2">
            <span>Grand Total</span>
            <span className="font-mono text-primary">{currencySymbol} {grandTotal.toLocaleString(currencyLocale)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
