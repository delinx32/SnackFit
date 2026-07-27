import { useEffect, useRef, useCallback, useState } from 'react';
import { supabase, isCachedAuth, getCachedUserId, getDeviceId, isSupabaseConfigured } from '../data/supabase';
import { loadState } from '../data/storage';

// ── Types ──────────────────────────────────────────────────

export interface SyncState {
  status: 'idle' | 'syncing' | 'error';
  lastSyncedAt: Date | null;
  remoteChangeCount: number;
}

// ── Hook ───────────────────────────────────────────────────

export function useRealtimeSync(
  onRemoteChange: (stored: any) => void,
  enabled: boolean,
  saveBeforeRefresh?: () => Promise<void>,
  authVersion?: number,
) {
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'idle',
    lastSyncedAt: null,
    remoteChangeCount: 0,
  });

  const onRemoteChangeRef = useRef(onRemoteChange);
  onRemoteChangeRef.current = onRemoteChange;

  const lastSavedRef = useRef<number>(Date.now());
  const reloadingRef = useRef(false);

  // Allow the save layer to update the last-saved timestamp
  const markSaved = useCallback(() => {
    lastSavedRef.current = Date.now();
    setSyncState((s) => ({ ...s, lastSyncedAt: new Date() }));
  }, []);

  // Manual refresh — save current state first, then pull latest from remote
  const refreshNow = useCallback(async () => {
    if (reloadingRef.current) return;
    reloadingRef.current = true;
    setSyncState((s) => ({ ...s, status: 'syncing' }));
    console.log('SnackFit: manual sync — saving before pull...');

    try {
      // Push any pending local changes before pulling
      if (saveBeforeRefresh) {
        await saveBeforeRefresh();
        console.log('SnackFit: manual sync — save complete, pulling...');
      }

      const stored = await loadState();
      if (stored) {
        onRemoteChangeRef.current(stored);
        lastSavedRef.current = Date.now();
        setSyncState((s) => ({
          ...s,
          status: 'idle',
          lastSyncedAt: new Date(),
          remoteChangeCount: s.remoteChangeCount + 1,
        }));
        console.log('SnackFit: manual sync — pull complete, state updated');
      } else {
        setSyncState((s) => ({ ...s, status: 'idle' }));
        console.log('SnackFit: manual sync — no data found on remote');
      }
    } catch (e) {
      console.error('SnackFit: manual sync error', e);
      setSyncState((s) => ({ ...s, status: 'error' }));
    } finally {
      reloadingRef.current = false;
    }
  }, [saveBeforeRefresh]);

  // Subscribe to realtime changes
  useEffect(() => {
    if (!enabled || !isSupabaseConfigured()) return;

    const deviceId = getDeviceId();
    const userId = getCachedUserId();
    const authed = isCachedAuth();

    // Debounce timer for remote changes (avoid rapid reloads)
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    // Build filter for the identity we want to watch
    // When authed: watch user_id changes (cross-device) AND device_id changes (same-device fallback)
    // When not authed: watch device_id changes only
    const profileFilter = authed
      ? `user_id=eq.${userId}`
      : `device_id=eq.${deviceId}`;

    const itemsFilter = authed
      ? `user_id=eq.${userId}`
      : `device_id=eq.${deviceId}`;

    const channel = supabase
      .channel('cross-device-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: profileFilter },
        (payload) => {
          const changeTime = new Date(payload.commit_timestamp).getTime();
          if (changeTime < lastSavedRef.current + 5000) return;
          if (debounceTimer) clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => { refreshNow(); }, 1000);
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'items', filter: itemsFilter },
        (payload) => {
          const changeTime = new Date(payload.commit_timestamp).getTime();
          if (changeTime < lastSavedRef.current + 5000) return;
          if (debounceTimer) clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => { refreshNow(); }, 1000);
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'item_completions', filter: itemsFilter },
        (payload) => {
          const changeTime = new Date(payload.commit_timestamp).getTime();
          if (changeTime < lastSavedRef.current + 5000) return;
          if (debounceTimer) clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => { refreshNow(); }, 1000);
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('SnackFit: realtime sync active');
        }
        if (status === 'CHANNEL_ERROR') {
          setSyncState((s) => ({ ...s, status: 'error' }));
        }
      });

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      supabase.removeChannel(channel);
    };
  }, [enabled, refreshNow, authVersion]);

  return { syncState, markSaved, refreshNow };
}
