
export type PricingRuleInput = {
  id: string;
  ruleType: "weekend" | "seasonal";
  rateAmount: string;
  daysOfWeek: number[] | null;
  startDate: Date | null;
  endDate: Date | null;
  priority: number;
  isActive: boolean;
};

export type NightlyRateBreakdown = {
  date: Date;
  price: number;
  appliedRuleId: string | null;
  ruleType: "weekend" | "seasonal" | "base" | null;
};

export type PricingResult = {
  totalPrice: number;
  breakdown: NightlyRateBreakdown[];
};

/**
 * Pure rate resolution function — computes nightly pricing from given rules.
 * Uses timezone-invariant UTC calculations to prevent server offset errors.
 * Priority: highest priority active rule wins. Tie-break: lexicographically larger rule ID.
 * Falls back to basePrice when no rules match.
 */
export const resolveNightlyRates = (
  basePrice: number,
  rules: PricingRuleInput[],
  checkInDate: Date,
  checkOutDate: Date
): PricingResult => {
  if (checkInDate >= checkOutDate) {
    return { totalPrice: 0, breakdown: [] };
  }

  const lastNight = new Date(checkOutDate);
  lastNight.setUTCDate(lastNight.getUTCDate() - 1);

  const activeRules = rules.filter((r) => r.isActive);

  // Generate UTC nights interval
  const nights: Date[] = [];
  const current = new Date(checkInDate);
  current.setUTCHours(0, 0, 0, 0);
  const endLimit = new Date(lastNight);
  endLimit.setUTCHours(0, 0, 0, 0);

  while (current <= endLimit) {
    nights.push(new Date(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  const breakdown: NightlyRateBreakdown[] = [];
  let totalPrice = 0;

  const rulesWithSet = activeRules.map(rule => ({
    ...rule,
    daysOfWeekSet: rule.daysOfWeek ? new Set(rule.daysOfWeek) : null
  }));

  for (const night of nights) {
    const nightDayOfWeek = night.getUTCDay();
    const nightTime = night.getTime();

    let appliedPrice = basePrice;
    let appliedRuleId: string | null = null;
    let appliedRuleType: "weekend" | "seasonal" | "base" | null = "base";
    let highestPriority = -1;

    for (const rule of rulesWithSet) {
      let matches = false;

      if (rule.ruleType === "weekend") {
        if (rule.daysOfWeekSet?.has(nightDayOfWeek)) {
          matches = true;
        }
      } else if (rule.ruleType === "seasonal") {
        if (rule.startDate && rule.endDate) {
          const start = new Date(rule.startDate);
          start.setUTCHours(0, 0, 0, 0);
          const end = new Date(rule.endDate);
          end.setUTCHours(0, 0, 0, 0);
          if (nightTime >= start.getTime() && nightTime <= end.getTime()) {
            matches = true;
          }
        }
      }

      if (matches) {
        const isBetterPriority = rule.priority > highestPriority;
        const isTieBreakWinner =
          rule.priority === highestPriority &&
          appliedRuleId !== null &&
          rule.id > appliedRuleId;

        if (isBetterPriority || isTieBreakWinner) {
          highestPriority = rule.priority;
          appliedPrice = parseFloat(rule.rateAmount);
          appliedRuleId = rule.id;
          appliedRuleType = rule.ruleType;
        }
      }
    }

    totalPrice += appliedPrice;
    breakdown.push({
      date: night,
      price: appliedPrice,
      appliedRuleId,
      ruleType: appliedRuleType,
    });
  }

  return {
    totalPrice: parseFloat(totalPrice.toFixed(2)),
    breakdown,
  };
};
