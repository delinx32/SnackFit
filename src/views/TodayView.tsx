import { useSnackFit } from '../hooks/useSnackFit';
import ExerciseCard from '../components/ExerciseCard';
import { DAY_NAMES } from '../data/defaults';
import { getWeekNumber } from '../utils/dates';

export default function TodayView() {
  const { state } = useSnackFit();

  const now = new Date();
  const dayName = DAY_NAMES[now.getDay()];
  const week = getWeekNumber(now);

  // Group workouts by day signature
  const groups: Record<string, string[]> = {};
  for (const wk of Object.keys(state.config)) {
    const days = state.workoutDays[wk] || [];
    if (!days.includes(dayName)) continue;
    const sig = [...days].sort().join(',');
    if (!groups[sig]) groups[sig] = [];
    groups[sig].push(wk);
  }

  // For each group, select the applicable workout(s)
  const selected = [];
  for (const [sig, workouts] of Object.entries(groups)) {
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

  // Collect all exercises with their workout key, sorted by minimum set time
  const items = [];
  for (const wk of selected) {
    const exercises = state.config[wk] || [];
    for (const ex of exercises) {
      const times = state.setTargetTimes[ex.id] || ['08:00'];
      const minTime = times.reduce((a, b) => a < b ? a : b, '23:59');
      items.push({ exercise: ex, workoutKey: wk, minTime });
    }
  }
  items.sort((a, b) => a.minTime.localeCompare(b.minTime));

  if (items.length === 0) {
    return (
      <div className="exercise-list">
        <div className="empty-state">
          <div className="emoji">🎉</div>
          <p>No workouts scheduled for today.<br />Enjoy your rest day!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="exercise-list">
      {items.map(({ exercise: ex, workoutKey: wk }, idx) => (
        <ExerciseCard
          key={`${wk}-${ex.id}`}
          exercise={ex}
          workoutKey={wk}
          index={idx}
          isFirst={false}
          isLast={false}
          isTodayView={true}
        />
      ))}
    </div>
  );
}
