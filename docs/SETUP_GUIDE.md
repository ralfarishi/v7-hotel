# Database & Authentication Setup Guide

This guide details the setup procedures required to configure the database schema, Row Level Security (RLS) policies, triggers, background cron jobs, Supabase Vault encryption, and storage buckets.

---

## 1. Environment Setup

Copy the template env file to `.env.local` and configure your credentials:

```bash
cp .env.example .env.local
```

Ensure the following variables are defined:

- `DATABASE_URL`: Connection string to your PostgreSQL instance (direct pool connection).
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase project credentials.
- `SUPABASE_SERVICE_ROLE_KEY`: Service role credential for administrative database actions.
- `TURNSTILE_SECRET_KEY` & `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: Keys for Cloudflare Turnstile CAPTCHA.
- `RESEND_API_KEY`: API key for Resend email notifications.

---

## 2. Database Migrations

Apply the standard table schema definition to the database using Drizzle ORM:

```bash
# Generate typescript schema migrations
pnpm db:generate

# Push migrations to the database
pnpm db:migrate
```

---

## 3. Apply SQL Configurations

The project includes custom database triggers, storage setup, and row-level security. Most of these can be applied automatically via our helper script, but some need manual setup.

### SQL setup

This script connects directly to the database and applies the following scripts in order:

1. [01_rls_policies.sql](file:///d:/My%20Data/GIT/v7-hotel/supabase/sql-editor/01_rls_policies.sql): Sets up custom RLS roles, profile helper functions, and defines policy boundaries for tables.
2. [02_triggers.sql](file:///d:/My%20Data/GIT/v7-hotel/supabase/sql-editor/02_triggers.sql): Enforces strict status transitions for room and booking lifecycles.
3. [04_vault_setup.sql](file:///d:/My%20Data/GIT/v7-hotel/supabase/sql-editor/04_vault_setup.sql): Defines the Supabase Vault encryption/decryption functions for encrypting guest ID cards at rest.
4. [05_storage_setup.sql](file:///d:/My%20Data/GIT/v7-hotel/supabase/sql-editor/05_storage_setup.sql): Checks and initializes the `room-images` and `guest-documents` storage buckets and applies storage security policies.

---

## 4. Manual Setup Steps

Some database configurations require administrative privileges that cannot be run via standard migration scripts and must be applied manually inside the Supabase SQL editor:

### Enable pg_cron and Scheduling

The pg_cron extension handles automated booking cancellation and late check-out fee flagging.

1. Go to your **Supabase Dashboard**.
2. Navigate to **Database** -> **Extensions**.
3. Search for `pg_cron` and click to enable it.
4. Go to **SQL Editor** -> **New Query**.
5. Copy the contents of [03_pg_cron.sql](file:///d:/My%20Data/GIT/v7-hotel/supabase/sql-editor/03_pg_cron.sql) into the editor.
6. Run the script to schedule the cron tasks:
   - `auto-cancel-pending-bookings`: Runs every hour to release unpaid pending reservations older than 24 hours.
   - `late-checkout-flagging`: Runs daily at 12:05 PM to flag occupied bookings for late check-out fee penalties.

---

## 5. Database Seeding

Seed the database with default profiles and hotel configuration:

### Seed Auth Users & Staff Profiles

Create default credentials for staff roles (Admin, Receptionist, Housekeeping) in Supabase Auth and the `profiles` table:

```bash
pnpm db:seed:users
```

### Seed Hotel Rooms & Settings

Populate the database with standard room types, physical rooms, and core configuration settings:

```bash
pnpm db:seed
```

---

## 6. Verification

Verify the system by running the test suites:

```bash
# Run unit tests
pnpm test

# Run E2E tests
pnpm test:e2e
```

