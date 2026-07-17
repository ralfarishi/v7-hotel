"use client";

// react-doctor-disable-next-line
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

interface OccupancyData {
  date: string;
  occupancyRate: number; // percentage (0 to 100)
}

interface OccupancyChartProps {
  data: OccupancyData[];
}

/** Format Y Axis ticks — hoisted to module scope (no local state). */
const formatYAxis = (tick: number): string => `${tick}%`;

/** Format Tooltip value — hoisted to module scope (no local state). */
const formatTooltip = (value: string | number | readonly (string | number)[] | undefined): [string, string] => {
  const num = typeof value === "number" ? value : parseFloat(String(value || "0"));
  return [`${num.toFixed(1)}%`, "Occupancy Rate"];
};

export function OccupancyChart({ data }: OccupancyChartProps) {
  return (
    <div data-testid="chart-occupancy" className="w-full h-80 bg-foreground border border-border/60 p-6 rounded-card shadow-card flex flex-col gap-4">
      <div className="flex flex-col">
        <span className="text-[10px] uppercase font-bold text-muted tracking-wider">Metrics Trend</span>
        <h3 className="font-display text-sm font-bold text-secondary">
          Room Occupancy Trend
        </h3>
      </div>

      <div className="flex-1 min-h-[200px] text-xs font-semibold">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
              domain={[0, 100]}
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
            <Line
              name="Occupancy %"
              type="monotone"
              dataKey="occupancyRate"
              stroke="var(--color-primary)" // Espresso color
              strokeWidth={3}
              dot={{ stroke: "var(--color-primary)", strokeWidth: 2, r: 3 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
export default OccupancyChart;
