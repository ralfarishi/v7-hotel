-- A. Room Status Lifecycle Enforcement
CREATE OR REPLACE FUNCTION enforce_room_status_lifecycle()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;
  
  IF OLD.status = 'available' AND NEW.status NOT IN ('reserved', 'occupied') THEN
    RAISE EXCEPTION 'Invalid room status transition from available to %', NEW.status;
  ELSIF OLD.status = 'reserved' AND NEW.status NOT IN ('occupied', 'available') THEN
    RAISE EXCEPTION 'Invalid room status transition from reserved to %', NEW.status;
  ELSIF OLD.status = 'occupied' AND NEW.status != 'dirty' THEN
    RAISE EXCEPTION 'Invalid room status transition from occupied to %', NEW.status;
  ELSIF OLD.status = 'dirty' AND NEW.status != 'available' THEN
    RAISE EXCEPTION 'Invalid room status transition from dirty to %', NEW.status;
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS room_status_lifecycle_trigger ON public.rooms;
CREATE TRIGGER room_status_lifecycle_trigger
BEFORE UPDATE OF status ON public.rooms
FOR EACH ROW
EXECUTE FUNCTION enforce_room_status_lifecycle();

-- B. Log Settings Change
CREATE OR REPLACE FUNCTION log_settings_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO activity_logs (profile_id, role, action_type, entity_type, entity_id, action_details, created_at)
  VALUES (
    NEW.updated_by,
    (SELECT role::text FROM profiles WHERE id = NEW.updated_by),
    'pricing_rule_changed',
    'hotel_settings',
    NEW.id,
    jsonb_build_object('key', NEW.key, 'old_value', OLD.value, 'new_value', NEW.value),
    now()
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS settings_change_trigger ON public.hotel_settings;
CREATE TRIGGER settings_change_trigger
AFTER UPDATE ON public.hotel_settings
FOR EACH ROW
EXECUTE FUNCTION log_settings_change();

-- C. Log Booking Activity
CREATE OR REPLACE FUNCTION log_booking_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  act_type action_type;
  details jsonb;
BEGIN
  IF TG_OP = 'INSERT' THEN
    act_type := 'booking_created';
    details := jsonb_build_object('booking_ref', NEW.booking_ref, 'status', NEW.status);
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status = NEW.status THEN
      RETURN NEW;
    END IF;
    
    IF NEW.status = 'confirmed' THEN
      act_type := 'booking_confirmed';
    ELSIF NEW.status = 'checked_in' THEN
      act_type := 'check_in';
    ELSIF NEW.status = 'checked_out' THEN
      act_type := 'check_out';
    ELSIF NEW.status = 'cancelled' THEN
      act_type := 'booking_cancelled';
    ELSE
      RETURN NEW;
    END IF;
    
    details := jsonb_build_object(
      'booking_ref', NEW.booking_ref,
      'old_status', OLD.status,
      'new_status', NEW.status,
      'rejection_reason', NEW.rejection_reason
    );
  END IF;
  
  INSERT INTO activity_logs (profile_id, role, action_type, entity_type, entity_id, action_details, created_at)
  VALUES (
    NEW.profile_id,
    (SELECT role::text FROM profiles WHERE id = NEW.profile_id),
    act_type,
    'bookings',
    NEW.id,
    details,
    now()
  );
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS booking_activity_trigger ON public.bookings;
CREATE TRIGGER booking_activity_trigger
AFTER INSERT OR UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION log_booking_activity();

-- D. Sync Room Status with Booking State
CREATE OR REPLACE FUNCTION sync_room_status_with_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IN ('confirmed', 'pending') THEN
      UPDATE rooms SET status = 'reserved' WHERE id = NEW.room_id AND status = 'available';
    ELSIF NEW.status = 'checked_in' THEN
      UPDATE rooms SET status = 'occupied' WHERE id = NEW.room_id;
    END IF;
  ELSIF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
    IF NEW.status = 'confirmed' THEN
      UPDATE rooms SET status = 'reserved' WHERE id = NEW.room_id AND status = 'available';
    ELSIF NEW.status = 'checked_in' THEN
      UPDATE rooms SET status = 'occupied' WHERE id = NEW.room_id;
    ELSIF NEW.status = 'checked_out' THEN
      UPDATE rooms SET status = 'dirty' WHERE id = NEW.room_id;
    ELSIF NEW.status = 'cancelled' THEN
      UPDATE rooms SET status = 'available' WHERE id = NEW.room_id AND status = 'reserved';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS booking_room_sync_trigger ON public.bookings;
CREATE TRIGGER booking_room_sync_trigger
AFTER INSERT OR UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION sync_room_status_with_booking();

-- Revoke execute from API roles to prevent direct RPC invocations
REVOKE EXECUTE ON FUNCTION enforce_room_status_lifecycle() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION log_settings_change() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION log_booking_activity() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION sync_room_status_with_booking() FROM PUBLIC, anon, authenticated;
