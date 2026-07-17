"use client";

import { Trash } from "iconoir-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";

import type { PricingRule } from "./types";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type PricingRulesTableProps = {
  rules: PricingRule[];
  onToggle: (ruleId: string, currentActive: boolean) => void;
  onDelete: (ruleId: string) => void;
};

export function PricingRulesTable({ rules, onToggle, onDelete }: PricingRulesTableProps) {
  if (rules.length === 0) {
    return (
      <div className="text-center p-16 bg-foreground border border-border/40 rounded-card text-muted text-sm font-medium">
        No active or configured pricing rules found. Default base prices are used.
      </div>
    );
  }

  return (
    <div className="border border-border/65 rounded-card overflow-hidden bg-foreground shadow-card">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-border/30 bg-surface/25 text-[10px] uppercase font-bold tracking-widest text-muted">
            <th className="px-6 py-4">Room Type</th>
            <th className="px-6 py-4">Rule Details</th>
            <th className="px-6 py-4">Nightly Price</th>
            <th className="px-6 py-4 text-center">Priority</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((rule) => {
            const isWeekend = rule.ruleType === "weekend";
            const detailsLabel = isWeekend
              ? `Weekly: ${rule.daysOfWeek?.map((d) => DAY_NAMES[d]).join(", ")}`
              : `Season: ${rule.startDate ? format(new Date(rule.startDate), "MMM d, yyyy") : ""} - ${rule.endDate ? format(new Date(rule.endDate), "MMM d, yyyy") : ""}`;

            return (
              <tr
                key={rule.id}
                className="border-b border-border/10 hover:bg-surface/5 transition-colors text-sm text-secondary font-medium"
              >
                <td className="px-6 py-4 font-semibold">{rule.roomType?.name || "N/A"}</td>
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-primary uppercase font-bold tracking-wide">
                      {rule.ruleType}
                    </span>
                    <span className="text-xs text-muted font-medium">{detailsLabel}</span>
                  </div>
                </td>
                <td className="px-6 py-4 font-mono font-bold text-secondary">
                  Rp {parseFloat(rule.rateAmount).toLocaleString("id-ID")}
                </td>
                <td className="px-6 py-4 text-center font-mono">{rule.priority}</td>
                <td className="px-6 py-4">
                  <span
                    className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-badge border ${
                      rule.isActive
                        ? "text-success border-success/20 bg-[#EBF3EE]"
                        : "text-muted border-border/30 bg-surface/20"
                    }`}
                  >
                    {rule.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => onToggle(rule.id, rule.isActive)}
                    >
                      {rule.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => onDelete(rule.id)}
                      className="border-danger/30 hover:bg-danger/5 hover:text-danger text-muted font-semibold h-7 w-7 p-0 flex items-center justify-center cursor-pointer"
                    >
                      <Trash className="size-3.5 text-danger" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
