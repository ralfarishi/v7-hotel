import { db } from "@/db";
import { profiles } from "@/db/schema";
import { sql } from "drizzle-orm";
import Link from "next/link";
import { InstallWizardClient } from "./InstallWizardClient";
import { checkDatabaseConnection } from "@/actions/install";

export const revalidate = 0;

interface InstallPageProps {
  searchParams: Promise<{
    bypass?: string;
  }>;
}

export default async function InstallPage({ searchParams }: InstallPageProps) {
  const resolvedSearchParams = await searchParams;
  const isBypass = resolvedSearchParams.bypass === "true";
  const nodeEnv = process.env.NODE_ENV ?? "development";
  const isDev = nodeEnv !== "production";

  // Check if system is already installed
  let isInstalled = false;
  try {
    const existingAdmins = await db
      .select()
      .from(profiles)
      .where(sql`role = 'admin'`)
      .limit(1);

    if (existingAdmins.length > 0) {
      isInstalled = true;
    }
  } catch (err) {
    // profiles table doesn't exist yet, not installed
  }

  // If already installed and bypass parameter is not active/allowed, lock the setup wizard
  if (isInstalled && !(isDev && isBypass)) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md bg-foreground border border-border/60 p-8 rounded-card shadow-modal text-center flex flex-col gap-4">
          <h2 className="font-display text-h2 text-secondary font-semibold">v7 Hotel Already Installed</h2>
          <p className="text-xs text-muted leading-relaxed">
            The database structure and master administrator account have already been configured. For security reasons, the installation setup wizard is locked.
          </p>
          <Link href="/login" className="w-full mt-4">
            <button type="button" className="w-full bg-primary hover:bg-primary-hover text-foreground text-xs font-bold uppercase tracking-wider py-3.5 rounded-input transition-all">
              Go to Sign In
            </button>
          </Link>
        </div>
      </div>
    );
  }

  let initialDbStatus: "idle" | "checking" | "success" | "error" = "checking";
  let initialDbError: string | null = null;
  
  if (!isInstalled || (isDev && isBypass)) {
     const dbCheck = await checkDatabaseConnection();
     if (dbCheck.success) {
       initialDbStatus = "success";
     } else {
       initialDbStatus = "error";
       initialDbError = dbCheck.error || "Failed to connect";
     }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <InstallWizardClient isDev={isDev} initialDbStatus={initialDbStatus} initialDbError={initialDbError} />
    </div>
  );
}
