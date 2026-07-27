import { todayKey, daysAgo, getISOWeeks } from './dates';
import { countCompletedSets, countTotalSets, countExCompletedSets, getExerciseSets } from './helpers';
import { DAY_NAMES } from '../data/defaults';

const COMPRESS_DAILY_AGE_DAYS = 90;
const COMPRESS_WEEKLY_AGE_DAYS = 90;

export function upsertDailyHistory(state: any, workoutKey: string): any {
  if (!workoutKey || !state.config[workoutKey]) return state;
  const today = todayKey();
  const completed = countCompletedSets(workoutKey, state.config, state.checkedSets);
  const total = countTotalSets(workoutKey, state.config);
  const ws = state.workoutState[workoutKey];
  if (!ws) return state;
  const exercises = state.config[workoutKey] || [];
  const now = new Date().toISOString();
  const history = [...(state.workoutHistory || [])];

  let dayEntry = history.find(e => e.granularity === 'daily' && e.date === today);
  if (!dayEntry) {
    if (completed === 0) return { ...state, workoutHistory: history };
    dayEntry = {
      granularity: 'daily',
      id: 'h_' + Date.now().toString(36),
      date: today,
      lastUpdatedAt: now,
      workoutSessions: [],
    };
    history.push(dayEntry);
  }

  dayEntry = { ...dayEntry, lastUpdatedAt: now };
  const dayIdx = history.findIndex(e => e.id === dayEntry.id);
  history[dayIdx] = dayEntry;

  let sessionIdx = dayEntry.workoutSessions.findIndex(s => s.workoutKey === workoutKey);

  if (completed === 0) {
    if (sessionIdx !== -1) dayEntry.workoutSessions = dayEntry.workoutSessions.filter((_, i) => i !== sessionIdx);
    if (dayEntry.workoutSessions.length === 0) {
      const idx = history.findIndex(e => e.id === dayEntry.id);
      if (idx !== -1) history.splice(idx, 1);
    }
    return { ...state, workoutHistory: history };
  }

  const session = {
    workoutKey,
    reps: ws.currentReps,
    lowWeight: ws.lowWeight,
    highWeight: ws.highWeight,
    setsCompleted: completed,
    setsTotal: total,
    exerciseDetails: exercises.map(ex => ({
      exId: ex.id,
      name: ex.name,
      setsCompleted: countExCompletedSets(ex, state.checkedSets),
      setsTotal: getExerciseSets(ex),
    })),
  };

  if (sessionIdx !== -1) {
    const sessions = [...dayEntry.workoutSessions];
    sessions[sessionIdx] = session;
    history[history.findIndex(e => e.id === dayEntry.id)] = { ...dayEntry, workoutSessions: sessions };
  } else {
    history[history.findIndex(e => e.id === dayEntry.id)] = {
      ...dayEntry,
      workoutSessions: [...dayEntry.workoutSessions, session],
    };
  }

  const newState = { ...state, workoutHistory: history };

  if (completed === total && total > 0) {
    const dayName = DAY_NAMES[new Date().getDay()];
    newState.lastCompletedByDay = { ...newState.lastCompletedByDay, [dayName]: workoutKey };
  }

  return newState;
}

export function compressHistory(state: any): any {
  const today = todayKey();
  const cutoffDaily = daysAgo(today, COMPRESS_DAILY_AGE_DAYS);
  const cutoffWeekly = daysAgo(today, COMPRESS_DAILY_AGE_DAYS + COMPRESS_WEEKLY_AGE_DAYS);

  const history: any[] = state.workoutHistory || [];
  const keep: any[] = [];
  const dailyByWeek: Record<string, any[]> = {};
  const weeklyByMonth: Record<string, any[]> = {};

  for (const entry of history) {
    if (entry.granularity === 'daily') {
      if (entry.date >= cutoffDaily) {
        keep.push(entry);
      } else {
        const wk = getISOWeeks(entry.date);
        if (!dailyByWeek[wk.isoWeek]) dailyByWeek[wk.isoWeek] = [];
        dailyByWeek[wk.isoWeek].push(entry);
      }
    } else if (entry.granularity === 'weekly') {
      if (entry.weekEnd >= cutoffWeekly) {
        keep.push(entry);
      } else {
        const mo = entry.weekEnd.slice(0, 7);
        if (!weeklyByMonth[mo]) weeklyByMonth[mo] = [];
        weeklyByMonth[mo].push(entry);
      }
    } else {
      keep.push(entry);
    }
  }

  // Compress daily → weekly
  for (const [isoWeek, dailyEntries] of Object.entries(dailyByWeek)) {
    const entries = dailyEntries as any[];
    entries.sort((a: any, b: any) => a.date.localeCompare(b.date));
    const lastDay = entries[entries.length - 1];
    const wInfo = getISOWeeks(lastDay.date);

    const sessionMap: Record<string, any> = {};
    for (const day of entries) {
      for (const sess of (day.workoutSessions || [])) {
        if (!sessionMap[sess.workoutKey]) {
          sessionMap[sess.workoutKey] = { completions: 0, lastSession: null, totalSetsCompleted: 0 };
        }
        sessionMap[sess.workoutKey].completions++;
        sessionMap[sess.workoutKey].lastSession = sess;
        sessionMap[sess.workoutKey].totalSetsCompleted += sess.setsCompleted;
      }
    }

    const workoutSessions = Object.entries(sessionMap).map(([wk, agg]) => ({
      workoutKey: wk,
      completions: agg.completions,
      endReps: agg.lastSession.reps,
      endLowWeight: agg.lastSession.lowWeight,
      endHighWeight: agg.lastSession.highWeight,
      totalSetsCompleted: agg.totalSetsCompleted,
      avgSetsPerSession: Math.round(agg.totalSetsCompleted / agg.completions),
    }));

    keep.push({
      granularity: 'weekly',
      id: 'hw_' + isoWeek,
      isoWeek,
      weekStart: wInfo.weekStart,
      weekEnd: wInfo.weekEnd,
      workoutSessions,
    });
  }

  // Compress weekly → monthly
  for (const [month, weeklyEntries] of Object.entries(weeklyByMonth)) {
    (weeklyEntries as any[]).sort((a: any, b: any) => a.weekEnd.localeCompare(b.weekEnd));
    const lastWeek = (weeklyEntries as any[])[(weeklyEntries as any[]).length - 1];

    const sessionMap: Record<string, any> = {};
    for (const week of (weeklyEntries as any[])) {
      for (const sess of (week.workoutSessions || [])) {
        if (!sessionMap[sess.workoutKey]) {
          sessionMap[sess.workoutKey] = { completions: 0, lastSession: null, totalSetsCompleted: 0 };
        }
        sessionMap[sess.workoutKey].completions += sess.completions;
        sessionMap[sess.workoutKey].lastSession = sess;
        sessionMap[sess.workoutKey].totalSetsCompleted += sess.totalSetsCompleted;
      }
    }

    const workoutSessions = Object.entries(sessionMap).map(([wk, agg]) => ({
      workoutKey: wk,
      completions: agg.completions,
      endReps: agg.lastSession.endReps,
      endLowWeight: agg.lastSession.endLowWeight,
      endHighWeight: agg.lastSession.endHighWeight,
      totalSetsCompleted: agg.totalSetsCompleted,
      avgSetsPerSession: agg.completions > 0
        ? Math.round(agg.totalSetsCompleted / agg.completions)
        : 0,
    }));

    keep.push({
      granularity: 'monthly',
      id: 'hm_' + month,
      month,
      workoutSessions,
    });
  }

  return { ...state, workoutHistory: keep };
}

export function getLastSession(state: any, workoutKey: string): any {
  const history = state.workoutHistory || [];
  const dailyEntries = history
    .filter(e => e.granularity === 'daily')
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const day of dailyEntries) {
    const session = (day.workoutSessions || []).find(s => s.workoutKey === workoutKey);
    if (session && session.setsCompleted > 0) return session;
  }
  return null;
}
