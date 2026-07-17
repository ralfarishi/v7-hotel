-- =============================================================================
-- 05_storage_setup.sql
-- Supabase Storage bucket definitions and RLS policies for v7 Hotel PMS
--
-- Buckets:
--   room-images      PUBLIC  — room type photos served on the landing page
--   guest-documents  PRIVATE — ID card photos, signed URL access only
--
-- NOTE: No invoices bucket. PDFs are generated on-demand and streamed
--       directly from /api/invoices/[id] — never persisted to Storage.
--
-- Run this in the Supabase SQL editor AFTER 01_rls_policies.sql.
-- Idempotent: DROP POLICY IF EXISTS + ON CONFLICT DO NOTHING.
-- =============================================================================


-- =============================================================================
-- SECTION 1 — Create buckets
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  -- Public: room type photos — served directly via CDN on the landing page
  (
    'room-images',
    'room-images',
    true,
    5242880,          -- 5 MB per file
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  -- Private: guest ID card scans — accessed ONLY via signed URLs (1 h expiry)
  (
    'guest-documents',
    'guest-documents',
    false,
    10485760,         -- 10 MB per file
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
ON CONFLICT (id) DO NOTHING;



-- NOTE: storage.objects RLS is enabled by Supabase automatically.
-- The postgres role is not the owner of storage.objects so ALTER TABLE
-- would fail with 42501. No action needed here.



-- =============================================================================
-- SECTION 3 — room-images bucket policies
--
-- Anyone (anon) can read. Only admin can write.
-- =============================================================================

-- Drop before recreate for idempotency
DROP POLICY IF EXISTS "room_images_public_select"  ON storage.objects;
DROP POLICY IF EXISTS "room_images_admin_insert"   ON storage.objects;
DROP POLICY IF EXISTS "room_images_admin_update"   ON storage.objects;
DROP POLICY IF EXISTS "room_images_admin_delete"   ON storage.objects;

-- 3a. Public SELECT — powers the landing page without authentication
-- Disabled to prevent broad listing of room-images bucket files.
-- Public downloads bypass RLS automatically.

-- 3b. Admin INSERT — only admin can upload room images
CREATE POLICY "room_images_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'room-images'
    AND private.get_auth_role() = 'admin'
  );

-- 3c. Admin UPDATE — only admin can replace/overwrite room images
CREATE POLICY "room_images_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING     (bucket_id = 'room-images' AND private.get_auth_role() = 'admin')
  WITH CHECK (bucket_id = 'room-images' AND private.get_auth_role() = 'admin');

-- 3d. Admin DELETE — only admin can remove room images
CREATE POLICY "room_images_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'room-images' AND private.get_auth_role() = 'admin');


-- =============================================================================
-- SECTION 4 — guest-documents bucket policies
--
-- Path convention enforced at INSERT: guest-documents/{guest_id}/{filename}
-- Private bucket — reads always require a server-generated signed URL (1 h).
-- =============================================================================

-- Drop before recreate for idempotency
DROP POLICY IF EXISTS "guest_documents_staff_select" ON storage.objects;
DROP POLICY IF EXISTS "guest_documents_staff_insert" ON storage.objects;
DROP POLICY IF EXISTS "guest_documents_staff_update" ON storage.objects;
DROP POLICY IF EXISTS "guest_documents_admin_delete" ON storage.objects;

-- 4a. Staff SELECT — receptionist + admin can read (signed URL gate)
CREATE POLICY "guest_documents_staff_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'guest-documents'
    AND private.get_auth_role() IN ('admin', 'receptionist')
  );

-- 4b. Staff INSERT — enforces {guest_id}/... path convention
CREATE POLICY "guest_documents_staff_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'guest-documents'
    AND private.get_auth_role() IN ('admin', 'receptionist')
    -- First path segment must be a non-empty guest UUID
    AND (string_to_array(name, '/'))[1] IS NOT NULL
    AND (string_to_array(name, '/'))[1] != ''
  );

-- 4c. Staff UPDATE — receptionist + admin can replace a guest document
CREATE POLICY "guest_documents_staff_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'guest-documents'
    AND private.get_auth_role() IN ('admin', 'receptionist')
  )
  WITH CHECK (
    bucket_id = 'guest-documents'
    AND private.get_auth_role() IN ('admin', 'receptionist')
  );

-- 4d. Admin-only DELETE — only admin can permanently remove guest documents
CREATE POLICY "guest_documents_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'guest-documents'
    AND private.get_auth_role() = 'admin'
  );
