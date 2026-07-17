import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/env";

/**
 * Browser-side Supabase client.
 * Use in Client Components only (`"use client"`).
 * Session is managed automatically via cookies by @supabase/ssr.
 */
export const createClient = () =>
  createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
