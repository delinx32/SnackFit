import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY environment variables. ' +
    'Copy .env.example to .env and fill in your Supabase project values.'
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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
