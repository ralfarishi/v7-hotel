import { defineConfig } from "drizzle-kit";

export default defineConfig({
  // Schema source of truth — all tables, enums, relations defined here
  schema: "./src/db/schema.ts",

  // Output directory for generated SQL migrations
  out: "./supabase/migrations",

  // Supabase PostgreSQL via direct connection string
  dialect: "postgresql",

  dbCredentials: {
    // Direct connection — bypasses PgBouncer for DDL operations
    // Use DATABASE_URL (not NEXT_PUBLIC_SUPABASE_URL) for Drizzle migrations
    url: process.env.DATABASE_URL!,
  },

  // Verbose output during migrations
  verbose: true,

  // Strict mode — fail on ambiguous migrations rather than guessing
  strict: true,
});
