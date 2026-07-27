import { useSnackFit } from '../hooks/useSnackFit';
import { getExerciseSets, isSetChecked } from '../utils/helpers';
import { timeToMin } from '../utils/dates';
import { DAY_NAMES } from '../data/defaults';
import { getWeekNumber } from '../utils/dates';

export default function ProgressBar() {
  const { state, resetDailyProgress, toggleEditMode, clearHistory } = useSnackFit();

  if (state.activeWorkout === '__charts__') return null;

  let total = 0, completed = 0;
  let allTimes: string[] = [];

  if (state.activeWorkout === '__today__') {
    const now = new Date();
    const dayName = DAY_NAMES[now.getDay()];
    const week = getWeekNumber(now);

    const groups: Record<string, string[]> = {};
    for (const wk of Object.keys(state.config)) {
      const days = state.workoutDays[wk] || [];
      if (!days.includes(dayName)) continue;
      const sig = [...days].sort().join(',');
      if (!groups[sig]) groups[sig] = [];
      groups[sig].push(wk);
    }

    const selected = [];
    for (const [, workouts] of Object.entries(groups)) {
      if (workouts.length === 1) {
        selected.push(workouts[0]);
      } else {
        const sorted = [...workouts].sort();
        const lastCompleted = state.lastCompletedByDay[dayName];
        let offset = 0;
        if (lastCompleted && sorted.includes(lastCompleted)) {
          offset = (sorted.indexOf(lastCompleted) + 1) % sorted.length;
        }
        const idx = (week + offset) % sorted.length;
        selected.push(sorted[idx]);
      }
    }

    for (const wk of selected) {
      const exercises = state.config[wk] || [];
      for (const ex of exercises) {
        total += getExerciseSets(ex);
        for (let i = 0; i < getExerciseSets(ex); i++) {
          if (isSetChecked(ex.id, i, state.checkedSets)) completed++;
        }
        const times = state.setTargetTimes[ex.id] || [];
        allTimes.push(...times);
      }
    }

    // Count water cards for today view
    const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    for (const sched of state.waterSchedules) {
      if (!sched.days.includes(dayName)) continue;
      const { startTime, count, intervalMinutes } = sched;
      const [sh, sm] = startTime.split(':').map(Number);
      let totalMin = sh * 60 + sm;
      for (let i = 0; i < count; i++) {
        const h = Math.floor(totalMin / 60) % 24;
        const m = totalMin % 60;
        const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        total++;
        allTimes.push(time);
        if (state.waterChecked[dateKey] && state.waterChecked[dateKey][sched.id] && state.waterChecked[dateKey][sched.id][i]) completed++;
        totalMin += intervalMinutes;
      }
    }
  } else {
    const exercises = state.config[state.activeWorkout] || [];
    for (const ex of exercises) {
      total += getExerciseSets(ex);
      for (let i = 0; i < getExerciseSets(ex); i++) {
        if (isSetChecked(ex.id, i, state.checkedSets)) completed++;
      }
      const times = state.setTargetTimes[ex.id] || [];
      allTimes.push(...times);
    }
  }

  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  let expectedPct = 0;
  if (allTimes.length > 0) {
    const sorted = allTimes.filter(t => t).sort();
    const earliest = sorted[0];
    const latest = sorted[sorted.length - 1];
    const now = new Date();
    const nowStr = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const totalMin = timeToMin(latest) - timeToMin(earliest);
    let elapsedMin = timeToMin(nowStr) - timeToMin(earliest);
    if (elapsedMin < 0) elapsedMin = 0;
    if (totalMin > 0) {
      expectedPct = Math.min(100, Math.round((elapsedMin / totalMin) * 100));
    }
  }

  const hasHistory = (state.workoutHistory || []).length > 0;

  return (
    <div className="progress-section">
      <div className="progress-header">
        <span className="progress-label">Daily Progress</span>
        <span className="progress-count">{completed} / {total} Sets Completed</span>
      </div>
      <div className="progress-bar-outer">
        <div className="progress-bar-expected" style={{ width: `${expectedPct}%` }}></div>
        <div
          className={`progress-bar-inner${completed >= total && total > 0 ? ' complete' : ''}`}
          style={{ width: `${pct}%` }}
        ></div>
      </div>
      <div className="progress-actions">
        <button className="btn-sm danger" onClick={() => { if (confirm('Reset all checkboxes for today? Your weight and rep logs will be preserved.')) resetDailyProgress(); }}>
          🔄 Reset Daily Progress
        </button>
        <button
          className={`btn-sm edit-toggle${state.editMode ? ' active' : ''}`}
          onClick={toggleEditMode}
        >
          {state.editMode ? '✅ Done Editing' : '✏️ Edit'}
        </button>
        {hasHistory && state.activeWorkout !== '__charts__' && (
          <button className="btn-sm danger" onClick={() => { if (confirm('Clear all workout history? This cannot be undone.')) clearHistory(); }}>
            🗑️ Clear History
          </button>
        )}
      </div>
    </div>
  );
}
