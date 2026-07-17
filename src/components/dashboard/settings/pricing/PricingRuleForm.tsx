"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { createPricingRule } from "@/actions/pricing";

import type { RoomTypeOption } from "./types";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type PricingRuleFormProps = {
  roomTypes: RoomTypeOption[];
  onSuccess: () => void;
};

export function PricingRuleForm({ roomTypes, onSuccess }: PricingRuleFormProps) {
  const router = useRouter();

  const [roomTypeId, setRoomTypeId] = useState(roomTypes[0]?.id || "");
  const [ruleType, setRuleType] = useState<"weekend" | "seasonal">("weekend");
  const [rateAmount, setRateAmount] = useState("");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([5, 6]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [priority, setPriority] = useState("0");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDayToggle = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const parsedRate = parseFloat(rateAmount);
    if (isNaN(parsedRate) || parsedRate <= 0) {
      setError("Please enter a valid rate amount.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createPricingRule({
        roomTypeId,
        ruleType,
        rateAmount: parsedRate,
        daysOfWeek: ruleType === "weekend" ? daysOfWeek : undefined,
        startDate: ruleType === "seasonal" ? new Date(startDate).toISOString() : undefined,
        endDate: ruleType === "seasonal" ? new Date(endDate).toISOString() : undefined,
        priority: parseInt(priority) || 0,
        isActive: true,
      });

      if ("error" in res && res.error) {
        setError(res.error.message);
      } else {
        setRateAmount("");
        setStartDate("");
        setEndDate("");
        setPriority("0");
        router.refresh();
        onSuccess();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card shadow-card flex flex-col gap-4">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        New Pricing Rule Config
      </h3>
      {error && (
        <p className="text-xs font-bold text-danger">{error}</p>
      )}
      <form onSubmit={handleCreateRule} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Room Type */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-dc1c39" className="text-xs uppercase tracking-widest text-muted font-bold">Target Room Type</label>
          <select id="field-dc1c39"
            value={roomTypeId}
            onChange={(e) => setRoomTypeId(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          >
            {roomTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </div>

        {/* Rule Type */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-3af25e" className="text-xs uppercase tracking-widest text-muted font-bold">Rule Type</label>
          <select id="field-3af25e"
            value={ruleType}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setRuleType(e.target.value as "weekend" | "seasonal")}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          >
            <option value="weekend">Weekend Overrides</option>
            <option value="seasonal">Seasonal Dates Overrides</option>
          </select>
        </div>

        {/* Override Price */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-ad67f7" className="text-xs uppercase tracking-widest text-muted font-bold">Override Rate Amount (Rp)</label>
          <input id="field-ad67f7"
            type="number"
            min="1"
            required
            value={rateAmount}
            onChange={(e) => setRateAmount(e.target.value)}
            placeholder="e.g. 750000"
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>

        {/* Priority */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-34a181" className="text-xs uppercase tracking-widest text-muted font-bold">Rule Priority (Higher = Wins)</label>
          <input id="field-34a181"
            type="number"
            min="0"
            required
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>

        {/* Rule Specific Inputs */}
        {ruleType === "weekend" ? (
          <div className="flex flex-col gap-2 md:col-span-2">
            <label htmlFor="field-db3794" className="text-xs uppercase tracking-widest text-muted font-bold">Applicable Days</label>
            <div className="flex flex-wrap gap-3 mt-1">
              {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                <label htmlFor="field-wmwzbk" key={day} className="flex items-center gap-1.5 text-xs text-secondary font-semibold cursor-pointer">
                  <input id="field-wmwzbk"
                    type="checkbox"
                    checked={daysOfWeek.includes(day)}
                    onChange={() => handleDayToggle(day)}
                    className="rounded-xs accent-primary"
                  />
                  <span>{DAY_NAMES[day]}</span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="field-db3794" className="text-xs uppercase tracking-widest text-muted font-bold">Start Date</label>
              <input id="field-db3794"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-background border border-border/70 rounded-input px-3 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="field-3c1429" className="text-xs uppercase tracking-widest text-muted font-bold">End Date</label>
              <input id="field-3c1429"
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-background border border-border/70 rounded-input px-3 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
              />
            </div>
          </>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 md:col-span-2 border-t border-border/20 pt-4 mt-2">
          <Button type="button" variant="outline" onClick={onSuccess}>
            Dismiss Form
          </Button>
          <Button type="submit" variant="default" disabled={isSubmitting}>
            {isSubmitting ? "Creating..." : "Save Pricing Rule"}
          </Button>
        </div>
      </form>
    </div>
  );
}
