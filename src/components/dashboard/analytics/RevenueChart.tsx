"use client";

// react-doctor-disable-next-line
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

interface RevenueData {
  date: string;
  roomRevenue: number;
  incidentalRevenue: number;
}

interface RevenueChartProps {
  data: RevenueData[];
}

/** Format Y Axis ticks — hoisted to module scope (no local state). */
const formatYAxis = (tick: number): string => {
  if (tick >= 1000000) {
    return `Rp ${(tick / 1000000).toFixed(0)}M`;
  }
  if (tick >= 1000) {
    return `Rp ${(tick / 1000).toFixed(0)}k`;
  }
  return `Rp ${tick}`;
};

/** Format Tooltip value — hoisted to module scope (no local state). */
const formatTooltip = (value: string | number | readonly (string | number)[] | undefined): [string, string] => {
  const num = typeof value === "number" ? value : parseFloat(String(value || "0"));
  return [`Rp ${num.toLocaleString("id-ID")}`, "Revenue"];
};

export function RevenueChart({ data }: RevenueChartProps) {
  return (
    <div data-testid="chart-revenue" className="w-full h-80 bg-foreground border border-border/60 p-6 rounded-card shadow-card flex flex-col gap-4">
      <div className="flex flex-col">
        <span className="text-[10px] uppercase font-bold text-muted tracking-wider">Financial Performance</span>
        <h3 className="font-display text-sm font-bold text-secondary">
          Revenue Breakdown
        </h3>
      </div>

      <div className="flex-1 min-h-[200px] text-xs font-semibold">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.3} />
            <XAxis
              dataKey="date"
              stroke="var(--color-muted)"
              tickLine={false}
              axisLine={false}
              dy={10}
            />
            <YAxis
              stroke="var(--color-muted)"
              tickFormatter={formatYAxis}
              tickLine={false}
              axisLine={false}
              dx={-5}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--color-foreground)",
                borderColor: "var(--color-border)",
                borderRadius: "8px",
                fontSize: "12px",
                fontFamily: "var(--font-sans)",
              }}
              formatter={formatTooltip}
            />
            <Legend
              verticalAlign="top"
              height={36}
              iconType="circle"
              iconSize={8}
              wrapperStyle={{
                fontSize: "11px",
                color: "var(--color-secondary)",
              }}
            />
            <Bar
              name="Room Bookings"
              dataKey="roomRevenue"
              fill="var(--color-primary)" // Espresso color
              radius={[4, 4, 0, 0]}
              maxBarSize={30}
            />
            <Bar
              name="Incidentals"
              dataKey="incidentalRevenue"
              fill="var(--color-accent)" // Secondary Limestone or Highlight
              radius={[4, 4, 0, 0]}
              maxBarSize={30}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
export default RevenueChart;
