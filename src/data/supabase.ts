import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** Returns true when real Supabase credentials are configured (not missing or placeholder values). */
export function isSupabaseConfigured(): boolean {
  return !!(
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    SUPABASE_URL !== 'http://127.0.0.1:54321' &&
    SUPABASE_ANON_KEY !== 'your-anon-key-here'
  );
}

// Create client even with missing/placeholder values so imports don't fail.
// Consumers should check isSupabaseConfigured() before making real requests.
export const supabase = createClient(
  SUPABASE_URL || 'http://localhost:54321',
  SUPABASE_ANON_KEY || 'placeholder-key'
);

// ── Device identity ───────────────────────────────────────

const DEVICE_ID_KEY = 'snackfit_device_id';

function generateId(): string {
  return crypto.randomUUID();
}

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = generateId();
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

// ── Effective user ID: auth user or device fallback ────────

let cachedUserId: string | null = null;
let cachedIsAuth = false;

export function getCachedUserId(): string {
  return cachedUserId || getDeviceId();
}

export function isCachedAuth(): boolean {
  return cachedIsAuth;
}

export function setCachedUser(userId: string | null): void {
  if (userId) {
    cachedUserId = userId;
    cachedIsAuth = true;
  } else {
    cachedUserId = null;
    cachedIsAuth = false;
  }
}
