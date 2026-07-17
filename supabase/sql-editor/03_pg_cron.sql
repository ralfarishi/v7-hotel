-- Enable the pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;

-- Helper function to cancel expired pending bookings
CREATE OR REPLACE FUNCTION cancel_expired_bookings()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  expiry_hours interval;
BEGIN
  SELECT (COALESCE(value, '24') || ' hours')::interval INTO expiry_hours 
  FROM hotel_settings 
  WHERE key = 'booking_expiry_hours';
  
  IF expiry_hours IS NULL THEN
    expiry_hours := '24 hours'::interval;
  END IF;

  UPDATE bookings
  SET status = 'cancelled',
      rejection_reason = 'Auto-cancelled due to payment/confirmation timeout',
      updated_at = now()
  WHERE status = 'pending'
    AND created_at < (now() - expiry_hours);
END;
$$;

-- Helper function to cancel un-checked-in bookings (No-Show auto release)
CREATE OR REPLACE FUNCTION cancel_no_show_bookings()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  unsecured_time text;
  guaranteed_time text;
  hotel_tz       text;
  booking_record record;
  unsecured_limit timestamp with time zone;
  guaranteed_limit timestamp with time zone;
BEGIN
  SELECT COALESCE(value, '18:00') INTO unsecured_time FROM hotel_settings WHERE key = 'unsecured_release_time';
  SELECT COALESCE(value, '02:00') INTO guaranteed_time FROM hotel_settings WHERE key = 'guaranteed_release_time';
  SELECT COALESCE(value, 'Asia/Jakarta') INTO hotel_tz FROM hotel_settings WHERE key = 'timezone';

  FOR booking_record IN 
    SELECT id, check_in_date, payment_status
    FROM bookings
    WHERE status = 'confirmed'
  LOOP
    -- For unsecured (unpaid), release on the check-in day at unsecured_time (e.g. 18:00)
    IF booking_record.payment_status = 'unpaid' THEN
      unsecured_limit := (booking_record.check_in_date::date || ' ' || unsecured_time)::timestamp AT TIME ZONE hotel_tz;
      IF now() > unsecured_limit THEN
        UPDATE bookings
        SET status = 'cancelled',
            rejection_reason = 'Auto-cancelled due to No-Show (Unsecured)',
            updated_at = now()
        WHERE id = booking_record.id;
        
        -- Free the room
        UPDATE rooms SET status = 'available' WHERE id = (SELECT room_id FROM bookings WHERE id = booking_record.id);
      END IF;
    ELSE
      -- For guaranteed (paid/deposit), release on the day AFTER check-in day at guaranteed_time (e.g. 02:00 AM)
      guaranteed_limit := ((booking_record.check_in_date::date + interval '1 day')::date || ' ' || guaranteed_time)::timestamp AT TIME ZONE hotel_tz;
      IF now() > guaranteed_limit THEN
        UPDATE bookings
        SET status = 'cancelled',
            rejection_reason = 'Auto-cancelled due to No-Show (Guaranteed)',
            updated_at = now()
        WHERE id = booking_record.id;
        
        -- Free the room
        UPDATE rooms SET status = 'available' WHERE id = (SELECT room_id FROM bookings WHERE id = booking_record.id);
      END IF;
    END IF;
  END LOOP;
END;
$$;

-- Schedule the cron jobs (running every hour)
SELECT cron.schedule('cancel-expired-bookings-job', '0 * * * *', 'SELECT cancel_expired_bookings()');
SELECT cron.schedule('cancel-no-show-bookings-job', '0 * * * *', 'SELECT cancel_no_show_bookings()');

-- Revoke execute from API roles to prevent direct RPC invocations
REVOKE EXECUTE ON FUNCTION cancel_expired_bookings() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION cancel_no_show_bookings() FROM PUBLIC, anon, authenticated;
