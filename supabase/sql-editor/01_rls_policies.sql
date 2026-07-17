-- =============================================================================
-- 01_rls_policies.sql
-- Row Level Security policies for v7 Hotel PMS
-- Run this AFTER the Drizzle migration (0000_mushy_mach_iv.sql).
-- Safe to re-run: all statements use CREATE OR REPLACE / IF NOT EXISTS patterns.
-- =============================================================================

-- =============================================================================
-- SECTION 0 — Helper Functions
-- =============================================================================

-- Fix 1: Override generate_booking_ref with a fixed search_path.
-- The original is created by the Drizzle migration without SET search_path,
-- which is a mutable search_path vulnerability. This replaces it in-place.
CREATE OR REPLACE FUNCTION public.generate_booking_ref()
RETURNS text AS $$
DECLARE
  chars          text    := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result         text    := '';
  i              integer;
  exists_already boolean;
BEGIN
  LOOP
    result := 'HTL-';
    FOR i IN 1..8 LOOP
      result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
    END LOOP;
    BEGIN
      SELECT EXISTS (
        SELECT 1 FROM public.bookings WHERE booking_ref = result
      ) INTO exists_already;
    EXCEPTION WHEN undefined_table THEN
      exists_already := false;
    END;
    IF NOT exists_already THEN
      RETURN result;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = public, pg_temp;


CREATE SCHEMA IF NOT EXISTS private;
DROP FUNCTION IF EXISTS public.get_auth_role() CASCADE;

-- Fix 2: get_auth_role — SECURITY DEFINER + fixed search_path.
-- Defined as SECURITY DEFINER to avoid RLS recursion when reading profiles,
-- since it is called within RLS policies on profiles/bookings/rooms itself.
-- Setting search_path explicitly prevents search path hijacking.
CREATE OR REPLACE FUNCTION private.get_auth_role()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  user_role text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN 'public';
  END IF;
  SELECT role::text INTO user_role
  FROM public.profiles
  WHERE id = auth.uid();
  RETURN COALESCE(user_role, 'public');
END;
$$;

-- Grant execute to public, anon, and authenticated roles since this function is referenced in RLS policies
GRANT EXECUTE ON FUNCTION private.get_auth_role() TO public, anon, authenticated;


-- =============================================================================
-- SECTION 1 — Enable RLS on all tables (Fix 3)
-- =============================================================================
ALTER TABLE "profiles"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "room_types"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "rooms"            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "guests"           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "bookings"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "extra_charges"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "payment_records"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "pricing_rules"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "activity_logs"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "invoices"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "hotel_settings"   ENABLE ROW LEVEL SECURITY;


-- =============================================================================
-- SECTION 2 — profiles policies (Fix 4: explicit WITH CHECK on admin_all)
-- =============================================================================

DROP POLICY IF EXISTS "profiles_select_own" ON "profiles";
DROP POLICY IF EXISTS "profiles_admin_all"  ON "profiles";

-- Authenticated users can always read their own profile row
CREATE POLICY "profiles_select_own" ON "profiles"
  FOR SELECT TO authenticated
  USING (id = auth.uid());

-- Admins have full access to all profiles - WITH CHECK mirrors the USING predicate
CREATE POLICY "profiles_admin_all" ON "profiles"
  FOR ALL TO authenticated
  USING  ((SELECT private.get_auth_role()) = 'admin')
  WITH CHECK ((SELECT private.get_auth_role()) = 'admin');


-- =============================================================================
-- SECTION 3 — room_types policies
-- =============================================================================

DROP POLICY IF EXISTS "room_types_select"    ON "room_types";
DROP POLICY IF EXISTS "room_types_admin_all" ON "room_types";

-- Public can only see active room types, staff can see all
CREATE POLICY "room_types_select" ON "room_types"
  FOR SELECT
  USING (
    is_active = true
    OR (SELECT private.get_auth_role()) IN ('admin', 'receptionist', 'housekeeping')
  );

-- Only admin can mutate room types
CREATE POLICY "room_types_admin_all" ON "room_types"
  FOR ALL TO authenticated
  USING  ((SELECT private.get_auth_role()) = 'admin')
  WITH CHECK ((SELECT private.get_auth_role()) = 'admin');


-- =============================================================================
-- SECTION 4 — rooms policies
-- =============================================================================

DROP POLICY IF EXISTS "rooms_select"              ON "rooms";
DROP POLICY IF EXISTS "rooms_admin_all"           ON "rooms";
DROP POLICY IF EXISTS "rooms_receptionist_update" ON "rooms";
DROP POLICY IF EXISTS "rooms_housekeeping_update" ON "rooms";

-- Public sees only available rooms, staff sees all
CREATE POLICY "rooms_select" ON "rooms"
  FOR SELECT
  USING (
    status = 'available'
    OR (SELECT private.get_auth_role()) IN ('admin', 'receptionist', 'housekeeping')
  );

-- Admin full access
CREATE POLICY "rooms_admin_all" ON "rooms"
  FOR ALL TO authenticated
  USING  ((SELECT private.get_auth_role()) = 'admin')
  WITH CHECK ((SELECT private.get_auth_role()) = 'admin');

-- Fix 5: Receptionist can update rooms but NOT set status to 'dirty'
-- 'dirty' is a system-only state set by the checkout trigger.
CREATE POLICY "rooms_receptionist_update" ON "rooms"
  FOR UPDATE TO authenticated
  USING ((SELECT private.get_auth_role()) = 'receptionist')
  WITH CHECK (
    (SELECT private.get_auth_role()) = 'receptionist'
    AND status IN ('available', 'reserved', 'occupied')
  );

-- Housekeeping can only flip dirty → available
CREATE POLICY "rooms_housekeeping_update" ON "rooms"
  FOR UPDATE TO authenticated
  USING  ((SELECT private.get_auth_role()) = 'housekeeping' AND status = 'dirty')
  WITH CHECK (status = 'available');


-- =============================================================================
-- SECTION 5 — guests policies
-- =============================================================================

DROP POLICY IF EXISTS "guests_insert_public" ON "guests";
DROP POLICY IF EXISTS "guests_staff_all"     ON "guests";

-- Fix 6: Public insert must have non-empty name fields and a plausible email.
-- Prevents inserting null/empty rows and trivially invalid addresses.
CREATE POLICY "guests_insert_public" ON "guests"
  FOR INSERT TO anon
  WITH CHECK (
    first_name IS NOT NULL AND first_name != ''
    AND last_name  IS NOT NULL AND last_name  != ''
    AND email      IS NOT NULL AND email LIKE '%@%'
  );

-- Staff (admin + receptionist) have full access to all guest records
CREATE POLICY "guests_staff_all" ON "guests"
  FOR ALL TO authenticated
  USING  ((SELECT private.get_auth_role()) IN ('admin', 'receptionist'))
  WITH CHECK ((SELECT private.get_auth_role()) IN ('admin', 'receptionist'));


-- =============================================================================
-- SECTION 6 — bookings policies
-- =============================================================================

DROP POLICY IF EXISTS "bookings_public_insert"       ON "bookings";
DROP POLICY IF EXISTS "bookings_public_select"       ON "bookings";
DROP POLICY IF EXISTS "bookings_staff_all"           ON "bookings";
DROP POLICY IF EXISTS "bookings_housekeeping_select" ON "bookings";

-- Public online bookings: must arrive as pending + online source
CREATE POLICY "bookings_public_insert" ON "bookings"
  FOR INSERT TO public
  WITH CHECK (status = 'pending' AND source = 'online');

-- Guests can read their own bookings (matched by email in JWT claims)
CREATE POLICY "bookings_public_select" ON "bookings"
  FOR SELECT TO public
  USING (
    guest_id IN (
      SELECT id FROM public.guests
      WHERE email = current_setting('request.jwt.claims', true)::jsonb->>'email'
    )
  );

-- Fix 7: Staff can manage bookings but only write valid enum statuses
CREATE POLICY "bookings_staff_all" ON "bookings"
  FOR ALL TO authenticated
  USING ((SELECT private.get_auth_role()) IN ('admin', 'receptionist'))
  WITH CHECK (
    (SELECT private.get_auth_role()) IN ('admin', 'receptionist')
    AND status IN ('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled')
  );

-- Housekeeping can read bookings to know room assignment
CREATE POLICY "bookings_housekeeping_select" ON "bookings"
  FOR SELECT TO authenticated
  USING ((SELECT private.get_auth_role()) = 'housekeeping');


-- =============================================================================
-- SECTION 7 — extra_charges policies
-- =============================================================================

DROP POLICY IF EXISTS "extra_charges_staff_all" ON "extra_charges";

CREATE POLICY "extra_charges_staff_all" ON "extra_charges"
  FOR ALL TO authenticated
  USING  ((SELECT private.get_auth_role()) IN ('admin', 'receptionist'))
  WITH CHECK ((SELECT private.get_auth_role()) IN ('admin', 'receptionist'));


-- =============================================================================
-- SECTION 8 — payment_records policies
-- =============================================================================

DROP POLICY IF EXISTS "payment_records_staff_all" ON "payment_records";

CREATE POLICY "payment_records_staff_all" ON "payment_records"
  FOR ALL TO authenticated
  USING  ((SELECT private.get_auth_role()) IN ('admin', 'receptionist'))
  WITH CHECK ((SELECT private.get_auth_role()) IN ('admin', 'receptionist'));


-- =============================================================================
-- SECTION 9 — pricing_rules policies
-- =============================================================================

DROP POLICY IF EXISTS "pricing_rules_admin_all"           ON "pricing_rules";
DROP POLICY IF EXISTS "pricing_rules_receptionist_select" ON "pricing_rules";

CREATE POLICY "pricing_rules_admin_all" ON "pricing_rules"
  FOR ALL TO authenticated
  USING  ((SELECT private.get_auth_role()) = 'admin')
  WITH CHECK ((SELECT private.get_auth_role()) = 'admin');

CREATE POLICY "pricing_rules_receptionist_select" ON "pricing_rules"
  FOR SELECT TO authenticated
  USING ((SELECT private.get_auth_role()) = 'receptionist');


-- =============================================================================
-- SECTION 10 — activity_logs policies
-- IMMUTABLE: no role may INSERT/UPDATE/DELETE via RLS.
-- Written only by server-side trigger functions (SECURITY DEFINER).
-- =============================================================================

DROP POLICY IF EXISTS "activity_logs_admin_select" ON "activity_logs";

CREATE POLICY "activity_logs_admin_select" ON "activity_logs"
  FOR SELECT TO authenticated
  USING ((SELECT private.get_auth_role()) = 'admin');


-- =============================================================================
-- SECTION 11 — invoices policies
-- =============================================================================

DROP POLICY IF EXISTS "invoices_staff_all" ON "invoices";

CREATE POLICY "invoices_staff_all" ON "invoices"
  FOR ALL TO authenticated
  USING  ((SELECT private.get_auth_role()) IN ('admin', 'receptionist'))
  WITH CHECK ((SELECT private.get_auth_role()) IN ('admin', 'receptionist'));


-- =============================================================================
-- SECTION 12 — hotel_settings policies
-- =============================================================================

DROP POLICY IF EXISTS "hotel_settings_admin_all"           ON "hotel_settings";
DROP POLICY IF EXISTS "hotel_settings_receptionist_select" ON "hotel_settings";

CREATE POLICY "hotel_settings_admin_all" ON "hotel_settings"
  FOR ALL TO authenticated
  USING  ((SELECT private.get_auth_role()) = 'admin')
  WITH CHECK ((SELECT private.get_auth_role()) = 'admin');

CREATE POLICY "hotel_settings_receptionist_select" ON "hotel_settings"
  FOR SELECT TO authenticated
  USING ((SELECT private.get_auth_role()) = 'receptionist');
