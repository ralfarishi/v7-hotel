import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/env";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Server-side Supabase client.
 * Use in Server Components, Server Actions, and Route Handlers.
 * Reads/writes session cookies via Next.js `cookies()`.
 *
 * This client uses the anon key — RLS is enforced at the DB level.
 * For admin operations that bypass RLS, use createAdminClient() instead.
 */
export const createClient = async () => {
  const cookieStore = await cookies();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component — cookie writes are ignored.
            // Session refresh is handled by middleware.
          }
        },
      },
    }
  );
};

/**
 * Service-role Supabase client — bypasses RLS entirely.
 * ONLY use in:
 * - pg_cron / scheduled job handlers
 * - Admin-privileged Edge Functions
 * - Never in user-facing Server Actions or Route Handlers
 */
export const createAdminClient = () => {
  return createSupabaseClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
};
