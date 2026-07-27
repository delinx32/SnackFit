import { DAY_NAMES } from '../data/defaults';

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

export function getWeekNumber(d: Date): number {
  const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  return Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function getSuggestedWorkout(
  config: Record<string, unknown[]>,
  workoutDays: Record<string, string[]>,
  lastCompletedByDay: Record<string, string>
): string | null {
  const now = new Date();
  const dayIdx = now.getDay();
  const week = getWeekNumber(now);
  const dayName = DAY_NAMES[dayIdx];

  const candidates: string[] = [];
  for (const wk of Object.keys(config)) {
    const days = workoutDays[wk] || [];
    if (days.includes(dayName)) candidates.push(wk);
  }

  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  candidates.sort();
  const lastCompleted = lastCompletedByDay[dayName];
  let offset = 0;
  if (lastCompleted && candidates.includes(lastCompleted)) {
    const lastIdx = candidates.indexOf(lastCompleted);
    offset = (lastIdx + 1) % candidates.length;
  }
  const idx = (week + offset) % candidates.length;
  return candidates[idx];
}

export function getISOWeeks(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const isoWeek = tmp.getUTCFullYear() + '-W' + String(weekNum).padStart(2, '0');

  const monday = new Date(tmp);
  monday.setUTCDate(tmp.getUTCDate() - 3);
  const sunday = new Date(tmp);
  sunday.setUTCDate(tmp.getUTCDate() + 3);

  const fmt = (dt) => dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '-' + String(dt.getUTCDate()).padStart(2, '0');
  return { isoWeek, weekStart: fmt(monday), weekEnd: fmt(sunday) };
}

export function daysAgo(todayStr: string, n: number): string {
  const d = new Date(todayStr + 'T00:00:00');
  d.setDate(d.getDate() - n);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export function timeToMin(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

// Generate time options (12:00 AM – 11:30 PM, 30-min steps)
export function buildTimeOptions() {
  const opts = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 30) {
      const hh = String(h).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
      const ampm = h < 12 ? 'AM' : 'PM';
      opts.push({ value: `${hh}:${mm}`, label: `${hour12}:${mm} ${ampm}` });
    }
  }
  return opts;
}

export const TIME_OPTIONS = buildTimeOptions();

export function getNextTime(afterTime) {
  const idx = TIME_OPTIONS.findIndex(o => o.value === afterTime);
  return TIME_OPTIONS[Math.min(idx + 1, TIME_OPTIONS.length - 1)].value;
}

export function getNextHourTime(afterTime) {
  const idx = TIME_OPTIONS.findIndex(o => o.value === afterTime);
  return TIME_OPTIONS[Math.min(idx + 2, TIME_OPTIONS.length - 1)].value;
}

export function buildDefaultSetTimes(config) {
  const result = {};
  for (const wk of Object.keys(config || {})) {
    const exercises = config[wk] || [];
    let nextTime = '08:00';
    for (const ex of exercises) {
      const times = [];
      const totalSets = ex.sets || 3;
      for (let i = 0; i < totalSets; i++) {
        times.push(nextTime);
        nextTime = getNextHourTime(nextTime);
      }
      result[ex.id] = times;
    }
  }
  return result;
}
