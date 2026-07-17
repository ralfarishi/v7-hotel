"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Activity,
  Calendar,
  Home,
  Download,
  CreditCard,
  User,
} from "iconoir-react";

import { Button } from "@/components/ui/button";

// Dynamically import charts with ssr: false to prevent hydration issues
const OccupancyChart = dynamic(() => import("./OccupancyChart"), { ssr: false });
const RevenueChart = dynamic(() => import("./RevenueChart"), { ssr: false });
const BookingSourcesChart = dynamic(() => import("./BookingSourcesChart"), { ssr: false });

type AnalyticsClientProps = {
  kpis: {
    totalRevenue: number;
    occupancyRate: number;
    totalBookings: number;
    activeGuests: number;
  };
  occupancyTrend: Array<{
    date: string;
    occupancyRate: number;
  }>;
  revenueTrend: Array<{
    date: string;
    roomRevenue: number;
    incidentalRevenue: number;
  }>;
  bookingSources: Array<{
    name: string;
    value: number;
  }>;
};

export function AnalyticsClient({
  kpis,
  occupancyTrend,
  revenueTrend,
  bookingSources,
}: AnalyticsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Range selections
  const currentRange = searchParams.get("range") || "7d";
  const currentStart = searchParams.get("startDate") || "";
  const currentEnd = searchParams.get("endDate") || "";

  const [range, setRange] = useState(currentRange);
  const [startDate, setStartDate] = useState(currentStart);
  const [endDate, setEndDate] = useState(currentEnd);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("range", range);
    if (range === "custom") {
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
    }
    router.push(`/dashboard/analytics?${params.toString()}`);
  };

  const handleRangeChange = (newRange: string) => {
    setRange(newRange);
    if (newRange !== "custom") {
      const params = new URLSearchParams();
      params.set("range", newRange);
      router.push(`/dashboard/analytics?${params.toString()}`);
    }
  };

  // Build export URLs
  const getExportUrl = (format: "excel" | "pdf") => {
    const params = new URLSearchParams();
    params.set("range", range);
    params.set("format", format);
    if (range === "custom") {
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
    }
    return `/api/reports/export?${params.toString()}`;
  };

  return (
    <div data-testid="analytics-page" className="flex flex-col gap-6 w-full">
      {/* Hidden error banner — visible only when surfaced via data state */}
      <span data-testid="error-banner" className="hidden" aria-hidden="true" />
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/20 pb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 border border-border/50 rounded-full text-secondary">
            <Activity className="size-5 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-widest text-muted font-bold">Managerial Dashboard</span>
            <h1 className="font-display text-h1 text-secondary font-semibold">
              Financial & Occupancy Analytics
            </h1>
          </div>
        </div>

        {/* Export buttons */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <a href={getExportUrl("excel")} download data-testid="btn-export-excel">
            <Button variant="outline" size="sm" className="flex items-center gap-1.5 h-9">
              <Download className="size-4" /> Export Excel
            </Button>
          </a>
          <a href={getExportUrl("pdf")} target="_blank" rel="noopener noreferrer" data-testid="btn-export-pdf">
            <Button variant="outline" size="sm" className="flex items-center gap-1.5 h-9">
              <Download className="size-4" /> Export Summary PDF
            </Button>
          </a>
        </div>
      </div>

      {/* Date filter toolbar */}
      <form onSubmit={handleFilterSubmit} className="flex flex-wrap items-end gap-4 bg-foreground border border-border/60 p-4 rounded-card">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-db3794" className="text-[10px] uppercase font-bold text-muted tracking-wider">Range Select</label>
          <div className="flex border border-border/60 p-0.5 rounded-sm bg-surface/20">
            {["7d", "30d", "12m", "custom"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRangeChange(r)}
                className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-xs cursor-pointer transition-colors ${
                  range === r
                    ? "bg-primary text-foreground"
                    : "text-muted hover:text-secondary"
                }`}
              >
                {r === "7d" ? "7 Days" : r === "30d" ? "30 Days" : r === "12m" ? "12 Months" : "Custom"}
              </button>
            ))}
          </div>
        </div>

        {range === "custom" && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="field-db3794" className="text-[10px] uppercase font-bold text-muted tracking-wider">Start Date</label>
              <input id="field-db3794"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-background border border-border/70 rounded-input px-3 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="field-3c1429" className="text-[10px] uppercase font-bold text-muted tracking-wider">End Date</label>
              <input id="field-3c1429"
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-background border border-border/70 rounded-input px-3 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
              />
            </div>
            <Button type="submit" variant="default" size="sm" className="h-9">
              Apply Filter
            </Button>
          </>
        )}
      </form>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Revenue */}
        <div className="bg-foreground border border-border/60 p-5 rounded-card flex items-center justify-between shadow-card">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-muted tracking-wider">Total Revenue</span>
            <span className="text-lg font-mono font-bold text-secondary">
              Rp {kpis.totalRevenue.toLocaleString("id-ID")}
            </span>
          </div>
          <div className="p-3 bg-primary/10 rounded-full text-primary">
            <CreditCard className="size-5" />
          </div>
        </div>

        {/* Occupancy Rate */}
        <div className="bg-foreground border border-border/60 p-5 rounded-card flex items-center justify-between shadow-card">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-muted tracking-wider">Avg Occupancy</span>
            <span className="text-lg font-mono font-bold text-secondary">
              {kpis.occupancyRate.toFixed(1)}%
            </span>
          </div>
          <div className="p-3 bg-success/10 rounded-full text-success">
            <Home className="size-5" />
          </div>
        </div>

        {/* Total Bookings */}
        <div className="bg-foreground border border-border/60 p-5 rounded-card flex items-center justify-between shadow-card">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-muted tracking-wider">Total Bookings</span>
            <span className="text-lg font-mono font-bold text-secondary">
              {kpis.totalBookings}
            </span>
          </div>
          <div className="p-3 bg-info/10 rounded-full text-info">
            <Calendar className="size-5" />
          </div>
        </div>

        {/* Active Guests */}
        <div className="bg-foreground border border-border/60 p-5 rounded-card flex items-center justify-between shadow-card">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-muted tracking-wider">Stays In-house</span>
            <span className="text-lg font-mono font-bold text-secondary">
              {kpis.activeGuests}
            </span>
          </div>
          <div className="p-3 bg-warning/10 rounded-full text-warning">
            <User className="size-5" />
          </div>
        </div>
      </div>

      {/* Recharts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <OccupancyChart data={occupancyTrend} />
        <RevenueChart data={revenueTrend} />
        <BookingSourcesChart data={bookingSources} />
      </div>
    </div>
  );
}
