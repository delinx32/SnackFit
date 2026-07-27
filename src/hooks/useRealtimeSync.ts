import { useEffect, useRef, useCallback, useState } from 'react';
import { supabase, isCachedAuth, getCachedUserId, isSupabaseConfigured } from '../data/supabase';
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

  // Manual refresh
  const refreshNow = useCallback(async () => {
    if (reloadingRef.current) return;
    reloadingRef.current = true;
    setSyncState((s) => ({ ...s, status: 'syncing' }));

    try {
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
      } else {
        setSyncState((s) => ({ ...s, status: 'idle' }));
      }
    } catch {
      setSyncState((s) => ({ ...s, status: 'error' }));
    } finally {
      reloadingRef.current = false;
    }
  }, []);

  // Subscribe to realtime changes
  useEffect(() => {
    if (!enabled || !isSupabaseConfigured()) return;

    const userId = getCachedUserId();
    if (!userId || !isCachedAuth()) return;

    // Debounce timer for remote changes (avoid rapid reloads)
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const channel = supabase
      .channel('cross-device-sync')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          // Ignore changes we made ourselves (within 2 seconds of our last save)
          const changeTime = new Date(payload.commit_timestamp).getTime();
          if (changeTime < lastSavedRef.current + 2000) return;

          // Debounce: wait 1 second for rapid changes to settle
          if (debounceTimer) clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => {
            refreshNow();
          }, 1000);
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
  }, [enabled, refreshNow]);

  return { syncState, markSaved, refreshNow };
}
