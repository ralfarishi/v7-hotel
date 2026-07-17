"use client";

type StayStatusPanelProps = {
  status: "pending" | "confirmed" | "checked_in" | "checked_out" | "cancelled";
  paymentStatus: "unpaid" | "deposit_paid" | "fully_paid" | "refunded";
  source: "online" | "walk_in";
};

const statusColors = {
  pending: "text-warning border-warning/20 bg-[#FDF3E3]",
  confirmed: "text-info border-info/20 bg-[#E8F0F9]",
  checked_in: "text-success border-success/20 bg-[#EBF3EE]",
  checked_out: "text-muted border-border/30 bg-surface/20",
  cancelled: "text-danger border-danger/20 bg-[#F9EBEB]",
};

const paymentStatusColors = {
  unpaid: "text-danger border-danger/20 bg-[#F9EBEB]",
  deposit_paid: "text-warning border-warning/20 bg-[#FDF3E3]",
  fully_paid: "text-success border-success/20 bg-[#EBF3EE]",
  refunded: "text-muted border-border/30 bg-surface/20",
};

export function StayStatusPanel({ status, paymentStatus, source }: StayStatusPanelProps) {
  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        Stay Status
      </h3>
      <div className="flex flex-col gap-3">
        <div className="flex justify-between items-center text-xs">
          <span className="text-muted font-semibold uppercase tracking-wider">Booking Status</span>
          <span
            data-testid="booking-status-badge"
            className={`px-2 py-0.5 rounded-badge border text-[10px] uppercase font-bold tracking-wider ${statusColors[status]}`}
          >
            {status.replace("_", " ")}
          </span>
        </div>
        <div className="flex justify-between items-center text-xs">
          <span className="text-muted font-semibold uppercase tracking-wider">Payment Status</span>
          <span className={`px-2 py-0.5 rounded-badge border text-[10px] uppercase font-bold tracking-wider ${paymentStatusColors[paymentStatus]}`}>
            {paymentStatus.replace("_", " ")}
          </span>
        </div>
        <div className="flex justify-between items-center text-xs">
          <span className="text-muted font-semibold uppercase tracking-wider">Booking Source</span>
          <span className="font-semibold text-secondary uppercase text-[10px]">
            {source.replace("_", " ")}
          </span>
        </div>
      </div>
    </div>
  );
}
