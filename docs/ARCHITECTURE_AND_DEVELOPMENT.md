# Project Architecture & Developer Guide

This document provides a detailed overview of the design, database schema, security boundaries, and operational lifecycles of the **v7 Hotel Property Management System (PMS)**. It serves as a guide for developers, system administrators, and contributors to understand how the codebase is structured and how its components interact.

---

## 1. System Architecture Overview

The v7 Hotel PMS is a serverless-first, modern web application designed for high performance, real-time updates, and robust security.

```
                   +------------------------------+
                   |      Public Landing Page     | (SSR, SEO Optimized)
                   |      & Guest Booking Flow    |
                   +--------------+---------------+
                                  |
                                  v
+------------------+     +--------+--------+     +-------------------+
|  Internal PMS    |     |  Next.js 16.x   |     |   Supabase Auth   |
|  Dashboard UI    +---->|  App Router     |<--->|   & JWT Management|
| (React 19, CSR)  |     +--------+--------+     +-------------------+
+------------------+              |
                                  v
                         +--------+--------+
                         |   Drizzle ORM   | (Type-safe SQL queries)
                         +--------+--------+
                                  |
                                  v
                         +--------+--------+     +-------------------+
                         |    Supabase     |     |  Supabase Storage |
                         |  PostgreSQL DB  |<--->|  (Room images,    |
                         |  (Realtime/RLS) |     |   guest ID docs)  |
                         +--------+--------+     +-------------------+
                                  ^
                                  | (pg_cron)
                         +--------+--------+
                         | Background Jobs | (Auto-cancel & late checks)
                         +-----------------+
```

### Core Technologies

- **Next.js 16 (App Router) & React 19:** Utilizes Server Components (RSC) for data fetching and Server Actions (`"use server"`) for mutations, keeping the API layer lightweight.
- **Supabase (PostgreSQL):** Serves as the database, auth provider, storage provider, and real-time pub-sub layer.
- **Drizzle ORM:** Acts as the type-safe database mapping layer for writing queries, while migrations and table structures are modeled in TypeScript.
- **Tailwind CSS v4:** Uses a CSS-first configuration via `@theme` in `globals.css` with a "Modern Warm" aesthetic token system.
- **Base UI:** Headless UI primitives are used in the dashboard to build highly custom, accessible, and unstyled operational components.

---

## 2. Database Schema & Models

The database schema is defined in [src/db/schema.ts](/src/db/schema.ts) and generated using `drizzle-kit`.

### Key Tables & Mappings

1. **`profiles`:** Stores staff user accounts. Linked to Supabase Auth (`auth.users`).
   - Gated by roles: `admin`, `receptionist`, and `housekeeping`.
2. **`room_types`:** Defines the categories of rooms (e.g., Deluxe, Suite).
   - Contains a JSONB `amenities` block and lists of image URLs pointing to public Supabase Storage.
3. **`rooms`:** Represents physical rooms in the hotel.
   - Statuses: `available`, `reserved`, `occupied`, `dirty`.
4. **`guests`:** Holds guest records.
   - The `id_card_number` is encrypted using **Supabase Vault** (decrypted only on the server).
   - The `id_card_photo_url` is stored in a private Supabase Storage bucket.
5. **`bookings`:** Core booking logs.
   - Contains check-in/out dates, guest associations, pricing metrics, and a PostgreSQL-generated unique reference code (`booking_ref`).
6. **`extra_charges` & `payment_records`:** Logs all financial ledger entries.
   - Supports extra charges (e.g., room service, laundry) and payments (deposits or final settlements).
7. **`activity_logs`:** An **immutable audit log** that records actions like booking confirmations, check-ins, or PII access. Updates and deletes are blocked at the database level.
8. **`hotel_settings`:** Key-value configuration store for Indonesian tax settings, currency locale formatters, check-out deadlines, and cancellation policies.

---

## 3. Security Model & Role-Based Access Control (RBAC)

Security is enforced at multiple layers: DB policies, Server Actions role-reverification, Next.js routing, and UI rendering.

### Next.js 16 Route Protection (`proxy.ts`)

The named `proxy` export in [proxy.ts](/proxy.ts) acts as an edge-level auth gate. It detects the presence of a Supabase session cookie to redirect unauthenticated users away from `/dashboard/*` to `/login`. To prevent database latency, it does _not_ query the database for roles.

### Server Component & Action Role Verification

Any role-based page (like Admin-only analytics `/dashboard/analytics`) validates the user's role by checking their `profile` record server-side:

```typescript
const profile = await db.select().from(profiles).where(eq(profiles.id, user.id)).limit(1);
if (profile[0].role !== "admin") {
	redirect("/dashboard");
}
```

All Server Actions in `src/actions/` re-validate the user's session role before processing mutations.

### Row Level Security (RLS)

Supabase RLS acts as the final data firewall. RLS policies gate access by database role:

- **`admin`:** Full read/write privileges on all tables.
- **`receptionist`:** Full privileges on guests, bookings, charges, and payments. Read-only on analytics, audit logs, and settings.
- **`housekeeping`:** Read-only access to rooms, write access restricted to marking `dirty` rooms as `available`. No access to billing or guest lists.

---

## 4. State & Operational Lifecycles

### Room Status State Machine

Room statuses transition automatically based on database-level triggers:

```
Available (Clean) ──► Reserved (Booking Confirmed) ──► Occupied (Checked In)
      ▲                                                    │
      │                                                    v
      └────────────────── Available ◄─────────────────── Dirty (Checked Out)
```

- **Checked In:** Triggers status change from `Reserved` or `Available` to `Occupied`.
- **Checked Out:** Automatically shifts the room status from `Occupied` to `Dirty`.
- **Housekeeping:** Housekeepers can only update a room's status from `Dirty` to `Available`. All other transitions are rejected by PostgreSQL triggers.

### Booking Status Transitions

```
Pending ──► Confirmed ──► Checked In ──► Checked Out
   │              │
   ▼              ▼
Cancelled      Cancelled
```

- **Auto-cancellation:** A background cron job (`pg_cron`) runs every hour to cancel any `Pending` booking older than 24 hours that has not been confirmed or paid.
- **Late Check-out Penalty:** Run daily at 12:05 PM via cron. If a guest is still `Checked In` past the `late_checkout_time` set in settings, a penalty fee (calculated as a percentage of the base room price) is automatically appended to their booking folio.

---

## 5. Dynamic Pricing Engine

The pricing engine dynamically computes stay totals by resolving rates based on:

1. **Base Price:** The baseline price defined on the room type.
2. **Weekend Rules:** Increases rates by a fixed percentage or flat fee for Friday and Saturday stays.
3. **Seasonal Rules:** Evaluates rule priority, start/end dates, and applies seasonal increases or discounts.

The final nightly rate is resolved day-by-day and summed with any additional taxes (PPN/VAT) and extra charges to construct the guest invoice.

---

## 6. Code Standards & Quality Compliance

The project enforces strict guidelines to maintain codebase cleanliness, security, and type safety:

- **React Doctor Rules:** The codebase must maintain a high quality score using `react-doctor`. Client-side components must not bundle sensitive database schema constants or authorization definitions alongside the browser-side Supabase client config.
- **No side-effects in render (`useEffect`):** Side effects and mutations are event-driven or delegated to loaders. Avoid `useEffect` for synchronizing state; use derived state or callbacks.
- **Component Splitting:** Keep files under ~300 lines. Heavy logic is factored out into custom hooks (e.g. state management hooks) and sub-components.
- **Immutable Audit Trail:** Activity logs are write-only. Database triggers block any attempt to modify or delete logs, ensuring compliance.
- **Offline Resiliency:** If connection is lost, a persistent banner appears warning that write actions are disabled, and TanStack Query serves cached data locally.

