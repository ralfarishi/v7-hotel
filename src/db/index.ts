import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * PostgreSQL connection for Drizzle ORM.
 *
 * Uses the `postgres` package with a direct connection string.
 * In production (Supabase), this is the direct connection (port 5432),
 * NOT the PgBouncer pooled URL — required for DDL and prepared statements.
 *
 * Connection pooling is handled at the infrastructure level by Supabase.
 */

// Prevent multiple connections in development (Next.js hot reload)
const globalForDb = globalThis as unknown as {
  connection: postgres.Sql | undefined;
};

const connection =
  globalForDb.connection ??
  postgres(process.env.DATABASE_URL!, {
    max: 10,          // Maximum pool connections
    idle_timeout: 20, // Close idle connections after 20s
    connect_timeout: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.connection = connection;
}

export const db = drizzle(connection, {
  schema,
  logger: process.env.NODE_ENV === "development",
});

export type Database = typeof db;
