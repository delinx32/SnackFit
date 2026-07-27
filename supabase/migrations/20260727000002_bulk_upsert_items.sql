-- SnackFit: bulk_upsert_items RPC for efficient batch saves
-- Replaces the per-item upsert loop in saveState with a single SQL call

CREATE OR REPLACE FUNCTION public.bulk_upsert_items(
  payload JSONB
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Insert or update all items from the JSON array in one statement
  INSERT INTO public.items (
    id, device_id, user_id, type, label, icon, schedule,
    recurring, data, sort_order, updated_at
  )
  SELECT
    elem->>'id',
    elem->>'device_id',
    (elem->>'user_id')::UUID,
    elem->>'type',
    elem->>'label',
    COALESCE(elem->>'icon', '🏃'),
    COALESCE(elem->'schedule', '{}'::jsonb),
    COALESCE((elem->>'recurring')::boolean, true),
    COALESCE(elem->'data', '{}'::jsonb),
    COALESCE((elem->>'sort_order')::integer, 0),
    COALESCE(elem->>'updated_at', now()::text)::timestamptz
  FROM jsonb_array_elements(payload) AS elem
  ON CONFLICT (id) DO UPDATE SET
    device_id = EXCLUDED.device_id,
    user_id = EXCLUDED.user_id,
    type = EXCLUDED.type,
    label = EXCLUDED.label,
    icon = EXCLUDED.icon,
    schedule = EXCLUDED.schedule,
    recurring = EXCLUDED.recurring,
    data = EXCLUDED.data,
    sort_order = EXCLUDED.sort_order,
    updated_at = EXCLUDED.updated_at;
END;
$$;

-- ── Grant execute ──────────────────────────────────────────
GRANT EXECUTE ON FUNCTION public.bulk_upsert_items(JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bulk_upsert_items(JSONB) TO anon;
GRANT EXECUTE ON FUNCTION public.bulk_upsert_items(JSONB) TO service_role;
