export type RoomTypeOption = {
  id: string;
  name: string;
};

export type PricingRule = {
  id: string;
  roomTypeId: string;
  ruleType: "weekend" | "seasonal";
  rateAmount: string;
  daysOfWeek: number[] | null;
  startDate: string | null;
  endDate: string | null;
  priority: number;
  isActive: boolean;
  roomType?: {
    name: string;
  } | null;
};
