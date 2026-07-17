"use client";

import { useState } from "react";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { InfoCircle, Server, Download, Key, Refresh, CheckCircle, WarningTriangle, Page } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { verifyLicenseAction, updateHotelSettings } from "@/actions/settings";

import Link from "next/link";

type HotelSettingRow = {
  key: string;
  value: string;
  description: string | null;
};

interface SystemClientProps {
  settings: HotelSettingRow[];
}

type HealthCheckDetail = {
  name: string;
  status: "healthy" | "unhealthy" | "degraded";
  latencyMs: number;
  detail?: string;
};

type HealthReport = {
  status: "healthy" | "unhealthy" | "degraded";
  timestamp: string;
  checks: HealthCheckDetail[];
  totalLatencyMs: number;
};

export function SystemClient({ settings }: SystemClientProps) {
  const getValue = (key: string) => settings.find((s) => s.key === key)?.value || "";

  // License Status State
  const [purchaseCode, setPurchaseCode] = useState(() => getValue("license_key"));
  const [licenseStatusJson] = useState(() => getValue("license_status_json"));
  const [licenseData, setLicenseData] = useState<any>(() => {
    if (!licenseStatusJson) return null;
    try {
      return JSON.parse(licenseStatusJson);
    } catch {
      return null;
    }
  });

  const [verifying, setVerifying] = useState(false);
  const [licenseStatus, setLicenseStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const {
    data: healthReport,
    isLoading: runningDiagnostics,
    error,
    refetch: fetchHealth,
  } = useQuery<HealthReport>({
    queryKey: ["health-diagnostics"],
    queryFn: async () => {
      const res = await fetch("/api/health");
      if (!res.ok) throw new Error("Failed to fetch diagnostics");
      return res.json();
    },
  });

  const diagnosticsError = error ? "Failed to fetch diagnostics data. Please try again." : null;

  const handleVerifyLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setLicenseStatus(null);

    try {
      const res = await verifyLicenseAction(purchaseCode);
      if (res && res.error) {
        setLicenseStatus({ type: "error", text: res.error.message });
      } else if (res && res.data) {
        setLicenseData(res.data);
        setLicenseStatus({ type: "success", text: "License verified successfully!" });
      }
    } catch (err: any) {
      setLicenseStatus({
        type: "error",
        text: err.message || "An unexpected error occurred during license verification.",
      });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl w-full">
      {/* 1. Licensing & Registration */}
      <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
        <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2 flex items-center gap-1.5">
          <Key className="size-4" /> Envato License Registration
        </h3>

        {licenseStatus && (
          <div
            className={`p-4 rounded-card text-xs font-bold flex items-center gap-2 shadow-sm ${
              licenseStatus.type === "success"
                ? "bg-success text-foreground"
                : "bg-danger text-foreground"
            }`}
          >
            <InfoCircle className="size-4 shrink-0 text-foreground" />
            {licenseStatus.text}
          </div>
        )}

        <form onSubmit={handleVerifyLicense} className="flex flex-col sm:flex-row gap-3 items-end max-w-xl">
          <div className="flex flex-col gap-1.5 flex-grow">
            <label htmlFor="field-7c0152" className="text-[10px] uppercase tracking-wider text-muted font-bold">Envato Purchase Code</label>
            <input id="field-7c0152"
              type="text"
              value={purchaseCode}
              onChange={(e) => setPurchaseCode(e.target.value)}
              placeholder="e.g. 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d"
              className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
              required
            />
          </div>
          <Button type="submit" disabled={verifying} className="h-9">
            {verifying ? "Verifying..." : "Verify License"}
          </Button>
        </form>

        {licenseData && (
          <div className="mt-2 bg-background p-4 rounded-card border border-border/40 flex flex-col gap-2 max-w-xl">
            <span className="text-[10px] uppercase tracking-widest text-primary font-bold">Registration Details</span>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div className="text-muted uppercase tracking-wider text-[9px]">License Status:</div>
              <div className="font-bold text-success flex items-center gap-1">
                <CheckCircle className="size-3.5" /> Valid & Registered
              </div>
              <div className="text-muted uppercase tracking-wider text-[9px]">Buyer Username:</div>
              <div className="font-semibold text-secondary">{licenseData.buyerUsername}</div>
              <div className="text-muted uppercase tracking-wider text-[9px]">Registered Item:</div>
              <div className="font-semibold text-secondary">{licenseData.itemName}</div>
              {licenseData.expiresAt && (
                <>
                  <div className="text-muted uppercase tracking-wider text-[9px]">Support Expiry:</div>
                  <div className="font-semibold text-secondary">
                    {format(new Date(licenseData.expiresAt), "MMM d, yyyy")}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>



      {/* 3. Database Backup & Exporters */}
      <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
        <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2 flex items-center gap-1.5">
          <Download className="size-4" /> System Backups & Data Export
        </h3>
        <p className="text-[11px] text-muted -mt-2">
          Download complete database backups. CSV exports exclude guest PII (such as ID card numbers and document uploads) per security guidelines.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
          <Link
            href="/api/backups?type=schema"
            className="flex items-center justify-between p-4 bg-background border border-border/40 rounded-card hover:border-primary transition-all text-xs font-semibold text-secondary"
            download
          >
            <span>Database SQL Schema Dump</span>
            <Download className="size-4 text-muted" />
          </Link>
          <Link
            href="/api/backups?type=bookings"
            className="flex items-center justify-between p-4 bg-background border border-border/40 rounded-card hover:border-primary transition-all text-xs font-semibold text-secondary"
            download
          >
            <span>Bookings CSV Export</span>
            <Download className="size-4 text-muted" />
          </Link>
          <Link
            href="/api/backups?type=guests"
            className="flex items-center justify-between p-4 bg-background border border-border/40 rounded-card hover:border-primary transition-all text-xs font-semibold text-secondary"
            download
          >
            <span>Guests Directory CSV Export</span>
            <Download className="size-4 text-muted" />
          </Link>
          <Link
            href="/api/backups?type=payments"
            className="flex items-center justify-between p-4 bg-background border border-border/40 rounded-card hover:border-primary transition-all text-xs font-semibold text-secondary"
            download
          >
            <span>Payment Ledger CSV Export</span>
            <Download className="size-4 text-muted" />
          </Link>
        </div>
      </div>

      {/* 3. Diagnostics Dashboard */}
      <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-border/20 pb-2">
          <h3 className="text-xs uppercase tracking-widest text-primary font-bold flex items-center gap-1.5">
            <Server className="size-4" /> System Status & Diagnostics
          </h3>
          <button
            type="button"
            onClick={() => fetchHealth()}
            disabled={runningDiagnostics}
            className="flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold text-primary hover:text-primary-hover transition-all"
          >
            <Refresh className={`size-3.5 ${runningDiagnostics ? "animate-spin" : ""}`} />
            Run Diagnostics
          </button>
        </div>

        {diagnosticsError && (
          <div className="p-4 rounded-card text-xs font-bold flex items-center gap-2 bg-danger text-foreground shadow-sm">
            <InfoCircle className="size-4 shrink-0 text-foreground" />
            {diagnosticsError}
          </div>
        )}

        {healthReport ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {healthReport.checks.map((check) => {
                const isHealthy = check.status === "healthy";
                const isDegraded = check.status === "degraded";

                return (
                  <div
                    key={check.name}
                    className="p-4 bg-background border border-border/40 rounded-card flex flex-col gap-2 relative"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-widest text-muted font-bold">
                        {check.name}
                      </span>
                      <span
                        className={`text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${
                          isHealthy
                            ? "bg-success/15 text-success"
                            : isDegraded
                            ? "bg-warning/15 text-warning"
                            : "bg-danger/15 text-danger"
                        }`}
                      >
                        {check.status}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1 mt-2">
                      <span className="text-h2 font-display text-secondary font-semibold">
                        {check.latencyMs}
                      </span>
                      <span className="text-xs text-muted">ms latency</span>
                    </div>

                    {check.detail && (
                      <p className="text-[10px] text-danger mt-1 bg-danger/5 p-1 rounded">
                        {check.detail}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="text-[10px] text-muted flex justify-between items-center mt-2 border-t border-border/20 pt-3">
              <span>Overall Status: <b className={healthReport.status === "healthy" ? "text-success" : "text-danger"}>{healthReport.status.toUpperCase()}</b></span>
              <span>Last checked: {format(new Date(healthReport.timestamp), "HH:mm:ss")}</span>
            </div>
          </div>
        ) : (
          <div className="h-28 bg-background border border-border/30 rounded-card animate-pulse flex items-center justify-center text-xs text-muted font-semibold">
            Loading diagnostics...
          </div>
        )}
      </div>
    </div>
  );
}
