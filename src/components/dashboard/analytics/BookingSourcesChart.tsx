"use client";

// react-doctor-disable-next-line
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

interface BookingSourcesData {
  name: string;
  value: number;
}

interface BookingSourcesChartProps {
  data: BookingSourcesData[];
}

const COLORS = [
  "var(--color-primary)", // Espresso/Online
  "var(--color-accent)",  // Highlight/Walk-in
  "var(--color-surface)", // Limestone/Empty fallback
];

export function BookingSourcesChart({ data }: BookingSourcesChartProps) {
  // Check if there is no data to display
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const displayData = total === 0 ? [{ name: "No Data", value: 1 }] : data;

  return (
    <div
      data-testid="chart-booking-sources"
      className="w-full h-80 bg-foreground border border-border/60 p-6 rounded-card shadow-card flex flex-col gap-4"
    >
      <div className="flex flex-col">
        <span className="text-[10px] uppercase font-bold text-muted tracking-wider font-sans">
          Distribution
        </span>
        <h3 className="font-display text-sm font-bold text-secondary">
          Booking Sources
        </h3>
      </div>

      <div className="flex-1 min-h-[200px] text-xs font-semibold">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
            <Pie
              data={displayData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={4}
              dataKey="value"
            >
              {displayData.map((entry, index) => (
                <Cell
                  key={`cell-${entry.name}`}
                  fill={entry.name === "No Data" ? COLORS[2] : COLORS[index % (COLORS.length - 1)]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--color-foreground)",
                borderColor: "var(--color-border)",
                borderRadius: "8px",
                fontSize: "12px",
                fontFamily: "var(--font-sans)",
              }}
              formatter={(value, name) => [value, name]}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="circle"
              iconSize={8}
              wrapperStyle={{
                fontSize: "11px",
                color: "var(--color-secondary)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default BookingSourcesChart;
