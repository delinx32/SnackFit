-- SnackFit: link_device_to_user RPC
-- Migrates data from device_id to user_id when a user signs in

-- ── Function: link_device_to_user ──────────────────────────
CREATE OR REPLACE FUNCTION public.link_device_to_user(
  device_id_in TEXT,
  user_id_in UUID
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  profile_exists boolean;
BEGIN
  -- ── Check if a profile already exists for this user ────
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = user_id_in
  ) INTO profile_exists;

  IF profile_exists THEN
    -- Merge: keep the user-linked profile, delete the device-only one
    -- Update items and completions from device_id to user_id
    UPDATE public.items
      SET user_id = user_id_in
      WHERE device_id = device_id_in AND user_id IS NULL;

    UPDATE public.item_completions
      SET user_id = user_id_in
      WHERE device_id = device_id_in AND user_id IS NULL;

    -- Link the device-only profile to the user (if it exists and is different)
    UPDATE public.profiles
      SET user_id = user_id_in
      WHERE device_id = device_id_in AND user_id IS NULL;

    -- Delete any duplicate device-only profile that might remain
    DELETE FROM public.profiles
      WHERE device_id = device_id_in AND user_id IS NULL;
  ELSE
    -- No existing user profile: link device profile to user
    UPDATE public.profiles
      SET user_id = user_id_in
      WHERE device_id = device_id_in AND user_id IS NULL;

    UPDATE public.items
      SET user_id = user_id_in
      WHERE device_id = device_id_in AND user_id IS NULL;

    UPDATE public.item_completions
      SET user_id = user_id_in
      WHERE device_id = device_id_in AND user_id IS NULL;
  END IF;
END;
$$;

-- ── Grant execute to authenticated users ───────────────────
GRANT EXECUTE ON FUNCTION public.link_device_to_user(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_device_to_user(TEXT, UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.link_device_to_user(TEXT, UUID) TO service_role;
