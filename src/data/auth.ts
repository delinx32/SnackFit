import { supabase, getDeviceId, isSupabaseConfigured } from './supabase';

// ── Google OAuth ───────────────────────────────────────────

export async function signInWithGoogle(): Promise<void> {
  if (!isSupabaseConfigured()) {
    console.warn('SnackFit: Supabase not configured – cannot sign in.');
    return;
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin + import.meta.env.BASE_URL,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });
  if (error) throw error;
}

// ── Sign Out ───────────────────────────────────────────────

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// ── Get Current User ───────────────────────────────────────

export async function getCurrentUser() {
  if (!isSupabaseConfigured()) return null;
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

// ── Get Current Session ────────────────────────────────────

export async function getCurrentSession() {
  if (!isSupabaseConfigured()) return null;
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

// ── Auth State Change Listener ──────────────────────────────

export function onAuthStateChange(
  callback: (event: 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'USER_UPDATED', session: any) => void
) {
  if (!isSupabaseConfigured()) {
    return { unsubscribe: () => {} };
  }
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event as any, session);
  });
  return subscription;
}

// ── Link device data to authenticated user ─────────────────

export async function linkDeviceData(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const deviceId = getDeviceId();

  try {
    const { error } = await supabase.rpc('link_device_to_user', {
      device_id_in: deviceId,
      user_id_in: userId,
    });
    if (error) {
      console.warn('SnackFit: failed to link device data to user', error);
    } else {
      console.log('SnackFit: device data linked to user', userId);
    }
  } catch (e) {
    console.warn('SnackFit: linkDeviceData error', e);
  }
}

// ── Get the effective user ID (auth user or device fallback) ─

export async function getEffectiveUserId(): Promise<string> {
  if (!isSupabaseConfigured()) return getDeviceId();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) return user.id;
  return getDeviceId();
}

// ── Check if user is authenticated ─────────────────────────

export async function isAuthenticated(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const { data: { user } } = await supabase.auth.getUser();
  return !!user;
}
