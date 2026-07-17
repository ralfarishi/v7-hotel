-- Helper function to encrypt guest ID card numbers using Supabase Vault
CREATE OR REPLACE FUNCTION encrypt_guest_id_card(raw_id_card text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault, pg_temp
AS $$
DECLARE
  secret_id uuid;
BEGIN
  -- Insert secret into vault using official vault.create_secret and return its ID
  SELECT vault.create_secret(raw_id_card, NULL, 'Encrypted guest ID card number') INTO secret_id;
  
  RETURN secret_id;
END;
$$;

-- Helper function to decrypt guest ID card numbers using Supabase Vault
CREATE OR REPLACE FUNCTION decrypt_guest_id_card(secret_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault, pg_temp
AS $$
DECLARE
  decrypted_value text;
BEGIN
  -- Retrieve decrypted value from vault.decrypted_secrets
  SELECT decrypted_secret INTO decrypted_value 
  FROM vault.decrypted_secrets 
  WHERE id = secret_id;
  
  RETURN decrypted_value;
END;
$$;

-- Revoke execute from API roles to prevent direct RPC invocations
REVOKE EXECUTE ON FUNCTION encrypt_guest_id_card(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION decrypt_guest_id_card(uuid) FROM PUBLIC, anon, authenticated;
