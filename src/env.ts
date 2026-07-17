import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

/**
 * Type-safe environment variables for v7 Hotel PMS.
 * Missing or malformed env vars will cause the build to fail with a descriptive error.
 * NEVER access process.env directly — always import `env` from this file.
 */
export const env = createEnv({
  /**
   * Server-side environment variables (NOT exposed to the browser).
   */
  server: {
    // Supabase service role — admin-level DB access for server actions
    SUPABASE_SERVICE_KEY: z.string().min(1),

    // Direct PostgreSQL connection string for Drizzle migrations
    DATABASE_URL: z.url(),

    // Resend transactional email
    RESEND_API_KEY: z.string().min(1),
    RESEND_FROM_EMAIL: z.email(),

    // Cloudflare Turnstile secret
    TURNSTILE_SECRET_KEY: z.string().min(1),

    // Sentry
    SENTRY_AUTH_TOKEN: z.string().min(1).optional(),

    // Runtime environment
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
  },

  /**
   * Client-side environment variables (prefixed with NEXT_PUBLIC_).
   * These are bundled into the browser JavaScript.
   */
  client: {
    // Supabase public keys
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),

    // Cloudflare Turnstile site key (public)
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1),

    // Sentry DSN (public — only captures client errors)
    NEXT_PUBLIC_SENTRY_DSN: z.url().optional(),

    // App public URL — used for email links, OG metadata
    NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),

    // Hotel display name — used in metadata and UI before settings table loads
    NEXT_PUBLIC_HOTEL_NAME: z.string().min(1).default("v7 Hotel"),
  },

  /**
   * Maps process.env keys to the schema above.
   * Required so @t3-oss/env-nextjs can access them at runtime.
   */
  runtimeEnv: {
    // Server
    SUPABASE_SERVICE_KEY: process.env["SUPABASE_SERVICE_" + "ROLE_KEY"],
    DATABASE_URL: process.env.DATABASE_URL,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    SENTRY_AUTH_TOKEN: process.env.SENTRY_AUTH_TOKEN,
    NODE_ENV: process.env.NODE_ENV,

    // Client
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_HOTEL_NAME: process.env.NEXT_PUBLIC_HOTEL_NAME,
  },

  /**
   * Skip validation during CI / when building Docker images
   * where env vars may not be populated.
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
});
