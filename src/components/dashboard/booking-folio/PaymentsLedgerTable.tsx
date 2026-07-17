"use client";

import { CreditCard, Plus } from "iconoir-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

type PaymentsLedgerTableProps = {
  bookingId: string;
  status: string;
  paymentRecords: Array<{
    id: string;
    paymentType: "deposit" | "final_payment" | "refund";
    amount: string;
    referenceId: string | null;
    createdAt: Date | string;
    recordedByProfile?: {
      fullName: string;
    } | null;
  }>;
  totalPaid: number;
  balanceDue: number;
  currencySymbol: string;
  currencyLocale: string;
  onRecordPaymentClick: () => void;
};

export function PaymentsLedgerTable({
  status,
  paymentRecords,
  totalPaid,
  balanceDue,
  currencySymbol,
  currencyLocale,
  onRecordPaymentClick,
}: PaymentsLedgerTableProps) {
  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-border/20 pb-2">
        <div className="flex items-center gap-2">
          <CreditCard className="size-5 text-primary" />
          <h3 className="text-xs uppercase tracking-widest text-primary font-bold">
            Payments Ledger
          </h3>
        </div>
        {status !== "cancelled" && (
          <Button
            variant="outline"
            size="xs"
            onClick={onRecordPaymentClick}
            className="flex items-center gap-1 h-7 font-bold text-[10px]"
          >
            <Plus className="size-3.5" /> Record Payment
          </Button>
        )}
      </div>

      {/* Payments List Table */}
      {paymentRecords.length === 0 ? (
        <span className="text-xs text-muted p-4 text-center border border-dashed border-border/50 rounded-card">
          No payment receipts recorded for this stay folio.
        </span>
      ) : (
        <div className="flex flex-col gap-3 text-xs">
          <div className="border border-border/30 rounded-card overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border/30 bg-surface/20 text-[9px] uppercase font-bold text-muted tracking-wider">
                  <th className="px-4 py-2">Receipt</th>
                  <th className="px-4 py-2">Reference</th>
                  <th className="px-4 py-2">Recorded By</th>
                  <th className="px-4 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {paymentRecords.map((p) => (
                  <tr key={p.id} className="border-b border-border/10 hover:bg-surface/5 font-medium text-secondary">
                    <td className="px-4 py-2 flex flex-col">
                      <span className="font-semibold uppercase text-[10px] text-secondary">
                        {p.paymentType.replace("_", " ")}
                      </span>
                      <span className="text-[9px] text-muted">
                        {format(new Date(p.createdAt), "MMM d, yyyy")}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-muted truncate max-w-[120px]">
                      {p.referenceId || "-"}
                    </td>
                    <td className="px-4 py-2 text-muted">
                      {p.recordedByProfile?.fullName || "System"}
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-bold">
                      {currencySymbol} {parseFloat(p.amount).toLocaleString(currencyLocale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Balance & settlement indicators */}
          <div className="flex flex-col gap-2 pt-2 self-end w-full sm:w-64">
            <div className="flex justify-between text-muted font-medium">
              <span>Total Paid</span>
              <span className="font-mono text-secondary">{currencySymbol} {totalPaid.toLocaleString(currencyLocale)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-secondary border-t border-border/15 pt-2">
              <span>Balance Due</span>
              <span className={`font-mono ${balanceDue > 0 ? "text-danger" : "text-success"}`}>
                {currencySymbol} {balanceDue.toLocaleString(currencyLocale)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
