-- SnackFit: fix items id type mismatch
-- The application passes TEXT ids (e.g. "wk-WorkoutA") but the DB uses UUID.
-- Change items.id and item_completions.item_id to TEXT to match app usage.
-- Also change items PK default to support upsert by app-provided id.

-- ── Drop FK constraint first ──────────────────────────────
ALTER TABLE public.item_completions
  DROP CONSTRAINT IF EXISTS item_completions_item_id_fkey;

-- ── Change items.id from UUID to TEXT ─────────────────────
-- Remove gen_random_uuid() default (app always provides explicit ids)
ALTER TABLE public.items
  ALTER COLUMN id DROP DEFAULT,
  ALTER COLUMN id SET DATA TYPE TEXT USING id::TEXT;

-- ── Change item_completions.item_id from UUID to TEXT ─────
ALTER TABLE public.item_completions
  ALTER COLUMN item_id SET DATA TYPE TEXT USING item_id::TEXT;

-- ── Re-add FK constraint ──────────────────────────────────
ALTER TABLE public.item_completions
  ADD CONSTRAINT item_completions_item_id_fkey
  FOREIGN KEY (item_id) REFERENCES public.items(id) ON DELETE CASCADE;

-- ── Ensure items can be upserted by id ────────────────────
-- The id is the app-level key (e.g. "wk-WorkoutA") so it should be unique per PK
ALTER TABLE public.items
  DROP CONSTRAINT IF EXISTS items_pkey,
  ADD PRIMARY KEY (id);
