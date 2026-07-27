import { supabase, getDeviceId, getCachedUserId, isCachedAuth, isSupabaseConfigured } from './supabase';
import type { StoredData, HistoryEntry } from '../types';

// ── Resolve identity for DB operations ─────────────────────

function getIdentity(): { column: 'user_id' | 'device_id'; value: string } {
  if (isCachedAuth()) {
    return { column: 'user_id', value: getCachedUserId() };
  }
  return { column: 'device_id', value: getDeviceId() };
}

/** Always returns the device ID, regardless of auth state. */
function getDeviceIdentity(): { column: 'device_id'; value: string } {
  return { column: 'device_id', value: getDeviceId() };
}

// ── Save state to Supabase (items-based schema) ────────────

export async function saveState(state: {
  config?: unknown;
  workoutState?: unknown;
  workoutDays?: unknown;
  exerciseWeightPrefs?: unknown;
  setTargetTimes?: unknown;
  lastCompletedByDay?: unknown;
  checkedSets?: unknown;
  activeWorkout?: string;
  theme?: string;
  progressDate?: string;
  workoutHistory?: unknown;
  lastCompressMonth?: string;
  workoutIcons?: unknown;
  waterSchedules?: unknown;
  waterChecked?: unknown;
  tasks?: unknown;
  taskChecked?: unknown;
}): Promise<void> {
  if (!isSupabaseConfigured()) {
    console.log('SnackFit: save skipped — Supabase not configured');
    return;
  }

  try {
  const deviceId = getDeviceId();
  const today = state.progressDate || new Date().toISOString().slice(0, 10);
  const now = new Date().toISOString();

  // ── Profile ──────────────────────────────────────────
  // Always include device_id; add user_id when authed so data is linked both ways
  const profilePayload: Record<string, unknown> = {
    device_id: deviceId,
    theme: state.theme ?? 'dark',
    active_view: state.activeWorkout ?? 'WorkoutA',
    progress_date: state.progressDate ?? '',
    last_compress_month: state.lastCompressMonth ?? '',
    workout_history: state.workoutHistory ?? [],
    updated_at: now,
  };
  if (isCachedAuth()) {
    profilePayload.user_id = getCachedUserId();
  }

  // ── Profile upsert (ALWAYS — so we can prove connectivity) ──
  // This runs first so even if items/completions later fail, we know saveState was reached
  await supabase.from('profiles').upsert(profilePayload, { onConflict: 'device_id' });

  // ── Items: translate workouts / water / tasks ────────
  const config = (state.config as Record<string, unknown[]>) ?? {};
  const days = (state.workoutDays as Record<string, string[]>) ?? {};
  const icons = (state.workoutIcons as Record<string, string>) ?? {};
  const wState = (state.workoutState as Record<string, unknown>) ?? {};
  const prefs = (state.exerciseWeightPrefs as Record<string, unknown>) ?? {};
  const times = (state.setTargetTimes as Record<string, unknown>) ?? {};
  const waterScheds = (state.waterSchedules as Array<Record<string, unknown>>) ?? [];
  const tasks = (state.tasks as Array<Record<string, unknown>>) ?? [];

  const items: Array<Record<string, unknown>> = [];
  let sort = 0;

  // Workouts
  const itemBase: Record<string, unknown> = { device_id: deviceId };
  if (isCachedAuth()) itemBase.user_id = getCachedUserId();

  for (const wk of Object.keys(config)) {
    items.push({
      ...itemBase,
      id: `wk-${wk}`,
      type: 'workout',
      label: wk,
      icon: icons[wk] ?? '🏃',
      schedule: { days: days[wk] ?? [] },
      recurring: true,
      data: {
        exercises: config[wk],
        state: wState[wk] ?? {},
        weightPrefs: prefs,
        setTargetTimes: times,
      },
      sort_order: sort++,
      updated_at: now,
    });
  }

  // Water schedules
  for (const s of waterScheds) {
    items.push({
      ...itemBase,
      id: s.id as string,
      type: 'water',
      label: 'Water',
      icon: '💧',
      schedule: {
        days: s.days,
        startTime: s.startTime,
        count: s.count,
        intervalMinutes: s.intervalMinutes,
      },
      recurring: true,
      data: {},
      sort_order: sort++,
      updated_at: now,
    });
  }

  // Tasks
  for (const t of tasks) {
    items.push({
      ...itemBase,
      id: t.id as string,
      type: t.taskType as string,
      label: t.description as string,
      icon: '✅',
      schedule: {
        days: t.days,
        dueTime: t.dueTime,
        interval: t.interval,
        targetDate: t.targetDate,
        dayOfMonth: t.dayOfMonth,
        monthDay: t.monthDay,
      },
      recurring: (t.repeating as boolean) ?? true,
      data: {
        items: t.items,
        completedDate: t.completedDate,
        createdAt: t.createdAt,
      },
      sort_order: sort++,
      updated_at: now,
    });
  }

  // ── Upsert items (batch via RPC for efficiency) ──────
  if (items.length > 0) {
    try {
      // Try the bulk RPC first
      const { error: rpcError } = await supabase.rpc('bulk_upsert_items', {
        payload: items,
      });
      if (rpcError) throw rpcError;
    } catch (rpcErr) {
      console.warn('SnackFit: bulk_upsert_items RPC not available, using individual upserts', rpcErr);
      // Fallback: upsert individually — but this may fail if id column type mismatches
      try {
        for (const item of items) {
          const { error } = await supabase.from('items').upsert(item, { onConflict: 'id' });
          if (error) console.warn('SnackFit: item upsert error for', item.id, error);
        }
      } catch (upsertErr) {
        console.warn('SnackFit: individual upserts also failed, trying delete+insert fallback', upsertErr);
        try {
          await supabase.from('items').delete().eq('device_id', deviceId);
          await supabase.from('items').insert(items);
        } catch (insertErr) {
          console.error('SnackFit: all item save methods failed', insertErr);
        }
      }
    }

    // Delete stale items
    try {
      const currentIds = items.map(i => i.id as string);
      const { data: existingItems } = await supabase
        .from('items')
        .select('id')
        .eq('device_id', deviceId);
      if (existingItems) {
        const existingIds = existingItems.map((r: Record<string, unknown>) => r.id as string);
        const toDelete = existingIds.filter(eid => !currentIds.includes(eid));
        for (const delId of toDelete) {
          await supabase.from('items').delete().eq('id', delId).eq('device_id', deviceId);
        }
      }
    } catch (staleErr) {
      console.warn('SnackFit: stale item cleanup failed', staleErr);
    }
  } else {
    try { await supabase.from('items').delete().eq('device_id', deviceId); } catch {}
  }

  // ── Today's completions ──────────────────────────────
  try {
  const checkedSets = (state.checkedSets as Record<string, Record<number, boolean>>) ?? {};
  const waterChecked = (state.waterChecked as Record<string, Record<string, Record<number, boolean>>>) ?? {};
  const taskChecked = (state.taskChecked as Record<string, Record<string, unknown>>) ?? {};
  const waterToday = waterChecked[today] ?? {};
  const taskToday = taskChecked[today] ?? {};

  // Base payload for completions: always device_id, optionally user_id
  const compBase: Record<string, unknown> = { device_id: deviceId };
  if (isCachedAuth()) compBase.user_id = getCachedUserId();

  for (const wk of Object.keys(config)) {
    const setsData: Record<string, Record<number, boolean>> = {};
    for (const ex of (config[wk] as Array<{ id: string }>)) {
      if (checkedSets[ex.id]) setsData[ex.id] = checkedSets[ex.id];
    }
    // Only save if there's actual data
    if (Object.keys(setsData).length > 0) {
      await supabase.from('item_completions').upsert({
        ...compBase,
        item_id: `wk-${wk}`,
        date: today,
        completion_data: { sets: setsData },
        created_at: now,
      }, { onConflict: 'device_id, item_id, date' });
    }
  }

  for (const s of waterScheds) {
    const sid = s.id as string;
    if (waterToday[sid]) {
      await supabase.from('item_completions').upsert({
        ...compBase,
        item_id: sid,
        date: today,
        completion_data: { cards: waterToday[sid] },
        created_at: now,
      }, { onConflict: 'device_id, item_id, date' });
    }
  }

  for (const t of tasks) {
    const tid = t.id as string;
    if (taskToday[tid] !== undefined) {
      await supabase.from('item_completions').upsert({
        ...compBase,
        item_id: tid,
        date: today,
        completion_data: { checked: taskToday[tid] },
        created_at: now,
      }, { onConflict: 'device_id, item_id, date' });
    }
  }
  } catch (compErr) {
    console.warn('SnackFit: completions save failed', compErr);
  }

  console.log('SnackFit: saved to Supabase', { items: items.length, deviceId, authed: isCachedAuth() });
  } catch (e) {
    console.error('SnackFit: save failed', e);
  }
}

// ── Load state from Supabase (items-based schema) ──────────

export async function loadState(): Promise<StoredData | null> {
  if (!isSupabaseConfigured()) return null;

  const identity = getIdentity();
  const deviceId = getDeviceId();

  // Helper to load by a given column/value pair
  const loadByIdentity = async (col: 'user_id' | 'device_id', val: string) => {
    const [profileRes, itemsRes, completionsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq(col, val).maybeSingle(),
      supabase.from('items').select('*').eq(col, val).order('sort_order', { ascending: true }),
      supabase.from('item_completions')
        .select('*')
        .eq(col, val)
        .eq('date', new Date().toISOString().slice(0, 10)),
    ]);
    return { profileRes, itemsRes, completionsRes };
  };

  // Try primary identity first
  let { profileRes, itemsRes, completionsRes } = await loadByIdentity(identity.column, identity.value);

  // If authed but no profile found, fall back to device_id
  if (!profileRes.data && identity.column === 'user_id') {
    console.log('SnackFit: no profile for user_id, falling back to device_id');
    const fallback = await loadByIdentity('device_id', deviceId);
    profileRes = fallback.profileRes;
    itemsRes = fallback.itemsRes;
    completionsRes = fallback.completionsRes;
  }

  try {
    const profile = profileRes.data;
    if (!profile) return null;

    const itemRows = (itemsRes.data ?? []) as Array<Record<string, unknown>>;
    const completionRows = (completionsRes.data ?? []) as Array<Record<string, unknown>>;

    // ── Reconstruct AppState from items ────────────────
    const config: Record<string, unknown[]> = {};
    const workoutState: Record<string, unknown> = {};
    const workoutDays: Record<string, string[]> = {};
    const workoutIcons: Record<string, string> = {};
    const exerciseWeightPrefs: Record<string, unknown> = {};
    const setTargetTimes: Record<string, unknown> = {};
    const waterSchedules: unknown[] = [];
    const taskList: unknown[] = [];
    const checkedSets: Record<string, Record<number, boolean>> = {};
    const waterChecked: Record<string, Record<string, Record<number, boolean>>> = {};
    const taskChecked: Record<string, Record<string, unknown>> = {};

    const today = new Date().toISOString().slice(0, 10);
    waterChecked[today] = {};
    taskChecked[today] = {};

    for (const row of itemRows) {
      const type = row.type as string;
      const data = (row.data as Record<string, unknown>) ?? {};

      if (type === 'workout') {
        const label = row.label as string;
        config[label] = (data.exercises as unknown[]) ?? [];
        workoutState[label] = data.state ?? {};
        workoutDays[label] = ((row.schedule as Record<string, unknown>)?.days as string[]) ?? [];
        workoutIcons[label] = (row.icon as string) ?? '🏃';
        if (data.weightPrefs) Object.assign(exerciseWeightPrefs, data.weightPrefs);
        if (data.setTargetTimes) Object.assign(setTargetTimes, data.setTargetTimes);
      } else if (type === 'water') {
        const sched = row.schedule as Record<string, unknown>;
        waterSchedules.push({
          id: row.id as string,
          startTime: sched.startTime,
          count: sched.count,
          intervalMinutes: sched.intervalMinutes,
          days: sched.days,
        });
      } else {
        // single or list task
        const sched = row.schedule as Record<string, unknown>;
        taskList.push({
          id: row.id as string,
          taskType: type,
          description: row.label,
          interval: sched.interval,
          dueTime: sched.dueTime,
          days: sched.days,
          dayOfMonth: sched.dayOfMonth,
          monthDay: sched.monthDay,
          targetDate: sched.targetDate,
          repeating: row.recurring,
          completedDate: data.completedDate,
          createdAt: data.createdAt ?? new Date().toISOString(),
          items: data.items,
        } as unknown);
      }
    }

    // ── Reconstruct completions ────────────────────────
    for (const comp of completionRows) {
      const cdata = (comp.completion_data as Record<string, unknown>) ?? {};
      const itemId = comp.item_id as string;

      // Check if it's a workout completion
      if (cdata.sets) {
        Object.assign(checkedSets, cdata.sets);
      }
      // Water completion
      if (cdata.cards) {
        waterChecked[today][itemId] = cdata.cards as Record<number, boolean>;
      }
      // Task completion
      if (cdata.checked !== undefined) {
        taskChecked[today][itemId] = cdata.checked as unknown;
      }
    }

    // Reconstruct lastCompletedByDay from workout history or empty
    const lastCompletedByDay: Record<string, string> = {};
    const history = (profile.workout_history as Array<Record<string, unknown>>) ?? [];
    for (const entry of history) {
      if ((entry as Record<string, unknown>).granularity === 'daily') {
        const date = (entry as Record<string, string>).date;
        const sessions = ((entry as Record<string, unknown>).workoutSessions as Array<Record<string, unknown>>) ?? [];
        for (const sess of sessions) {
          // Use day name from date
          const d = new Date(date + 'T12:00:00');
          const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
          lastCompletedByDay[dayName] = date;
        }
      }
    }

    const stored: StoredData = {
      config: config as StoredData['config'],
      workoutState: workoutState as StoredData['workoutState'],
      workoutDays: workoutDays as StoredData['workoutDays'],
      workoutIcons: workoutIcons as StoredData['workoutIcons'],
      exerciseWeightPrefs: exerciseWeightPrefs as StoredData['exerciseWeightPrefs'],
      setTargetTimes: setTargetTimes as StoredData['setTargetTimes'],
      lastCompletedByDay: lastCompletedByDay as StoredData['lastCompletedByDay'],
      checkedSets: checkedSets as StoredData['checkedSets'],
      activeWorkout: (profile.active_view as string) ?? 'WorkoutA',
      theme: (profile.theme as 'dark' | 'light') ?? 'dark',
      progressDate: (profile.progress_date as string) ?? '',
      workoutHistory: (profile.workout_history as HistoryEntry[]) ?? [],
      lastCompressMonth: (profile.last_compress_month as string) ?? '',
      waterSchedules: waterSchedules as unknown as StoredData['waterSchedules'],
      waterChecked: waterChecked as StoredData['waterChecked'],
      tasks: taskList as unknown as StoredData['tasks'],
      taskChecked: taskChecked as StoredData['taskChecked'],
      version: 8,
    };

    return stored;
  } catch (e) {
    console.warn('SnackFit: failed to load from Supabase', e);
    return null;
  }
}

// ── Migration from localStorage ────────────────────────────

export async function migrateFromLocalStorage(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  // Only migrate when the user is authenticated — unauthenticated
  // migrations push device-only data that can't be shared across devices
  // and risk overwriting good cloud data with stale local data.
  if (!isCachedAuth()) {
    console.log('SnackFit: migration skipped — not authenticated');
    return false;
  }

  const deviceId = getDeviceId();

  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('device_id', deviceId)
    .maybeSingle();

  if (existing) return false;

  try {
    const raw = localStorage.getItem('snackfit_data');
    if (!raw) return false;

    const parsed = JSON.parse(raw) as StoredData;
    if (!parsed || typeof parsed !== 'object') return false;

    await saveState({
      config: parsed.config,
      workoutState: parsed.workoutState,
      workoutDays: parsed.workoutDays,
      exerciseWeightPrefs: parsed.exerciseWeightPrefs,
      setTargetTimes: parsed.setTargetTimes,
      lastCompletedByDay: parsed.lastCompletedByDay,
      checkedSets: parsed.checkedSets,
      activeWorkout: parsed.activeWorkout,
      theme: parsed.theme,
      progressDate: parsed.progressDate,
      workoutHistory: parsed.workoutHistory,
      lastCompressMonth: parsed.lastCompressMonth,
      workoutIcons: parsed.workoutIcons,
      waterSchedules: parsed.waterSchedules,
      waterChecked: parsed.waterChecked,
      tasks: parsed.tasks,
      taskChecked: parsed.taskChecked,
    });

    console.log('SnackFit: migrated data from localStorage to Supabase');
    return true;
  } catch (e) {
    console.warn('SnackFit: localStorage migration failed', e);
    return false;
  }
}

