-- SnackFit unified schema v2
-- Items-based design: workouts, water, tasks all live in `items` table

-- ── Profiles: minimal user settings ───────────────────────
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'dark',
  active_view TEXT NOT NULL DEFAULT 'WorkoutA',
  progress_date TEXT NOT NULL DEFAULT '',
  last_compress_month TEXT NOT NULL DEFAULT '',
  workout_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Items: workouts, water schedules, tasks — all rows ────
CREATE TABLE public.items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('workout', 'water', 'single', 'list')),
  label TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT '🏃',
  schedule JSONB NOT NULL DEFAULT '{}'::jsonb,
  recurring BOOLEAN NOT NULL DEFAULT true,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Item Completions: daily progress per item ─────────────
CREATE TABLE public.item_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  completion_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (device_id, item_id, date)
);

-- ── Indexes ───────────────────────────────────────────────
CREATE INDEX idx_profiles_device ON public.profiles (device_id);
CREATE INDEX idx_profiles_user ON public.profiles (user_id);
CREATE INDEX idx_items_device_type ON public.items (device_id, type);
CREATE INDEX idx_items_user_type ON public.items (user_id, type);
CREATE INDEX idx_items_sort ON public.items (device_id, sort_order);
CREATE INDEX idx_completions_device_date ON public.item_completions (device_id, date);
CREATE INDEX idx_completions_user_date ON public.item_completions (user_id, date);
CREATE INDEX idx_completions_item_date ON public.item_completions (item_id, date);

-- ── Row Level Security ────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_completions ENABLE ROW LEVEL SECURITY;

-- RLS: authenticated users access own rows
CREATE POLICY "users_own_profiles" ON public.profiles FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users_own_items" ON public.items FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users_own_completions" ON public.item_completions FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- RLS: anon access by device_id (for no-auth mode)
CREATE POLICY "anon_by_device_profiles" ON public.profiles FOR ALL
  USING (device_id IS NOT NULL) WITH CHECK (device_id IS NOT NULL);
CREATE POLICY "anon_by_device_items" ON public.items FOR ALL
  USING (device_id IS NOT NULL) WITH CHECK (device_id IS NOT NULL);
CREATE POLICY "anon_by_device_completions" ON public.item_completions FOR ALL
  USING (device_id IS NOT NULL) WITH CHECK (device_id IS NOT NULL);

-- ── Realtime: enable for cross-device sync ────────────────
ALTER TABLE public.profiles REPLICA IDENTITY FULL;
ALTER TABLE public.items REPLICA IDENTITY FULL;
ALTER TABLE public.item_completions REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.items;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.item_completions;
  END IF;
END;
$$;

-- ── Grants for Data API ───────────────────────────────────
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.items TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.item_completions TO anon, authenticated, service_role;
