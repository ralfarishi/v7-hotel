"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { InfoCircle, Plus } from "iconoir-react";

import { Button } from "@/components/ui/button";
import { updatePricingRule, deletePricingRule } from "@/actions/pricing";

import { PricingRuleForm } from "./pricing/PricingRuleForm";
import { PricingRulesTable } from "./pricing/PricingRulesTable";
import type { RoomTypeOption, PricingRule } from "./pricing/types";

type PricingClientProps = {
  roomTypes: RoomTypeOption[];
  rules: PricingRule[];
};

export function PricingClient({ roomTypes, rules }: PricingClientProps) {
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState("");

  const handleToggleActive = async (ruleId: string, currentActive: boolean) => {
    setError("");
    try {
      const res = await updatePricingRule({
        id: ruleId,
        isActive: !currentActive,
      });
      if ("error" in res && res.error) {
        setError(res.error.message);
      } else {
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    setError("");
    try {
      const res = await deletePricingRule(ruleId);
      if ("error" in res && res.error) {
        setError(res.error.message);
      } else {
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex justify-end">
        <Button
          variant="default"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 h-9"
        >
          <Plus className="size-4" /> Create Pricing Rule
        </Button>
      </div>

      {error && (
        <div className="bg-danger text-foreground p-4 rounded-card text-xs font-bold flex items-center gap-2 shadow-sm">
          <InfoCircle className="size-4 shrink-0 text-foreground" />
          {error}
        </div>
      )}

      {isOpen && (
        <PricingRuleForm
          roomTypes={roomTypes}
          onSuccess={() => setIsOpen(false)}
        />
      )}

      <PricingRulesTable
        rules={rules}
        onToggle={handleToggleActive}
        onDelete={handleDeleteRule}
      />
    </div>
  );
}
