const STORAGE_KEY = 'snackfit_data';

export function saveState(state) {
  const payload = {
    config: state.config,
    workoutState: state.workoutState,
    workoutDays: state.workoutDays,
    exerciseWeightPrefs: state.exerciseWeightPrefs,
    setTargetTimes: state.setTargetTimes,
    lastCompletedByDay: state.lastCompletedByDay,
    checkedSets: state.checkedSets,
    activeWorkout: state.activeWorkout,
    theme: state.theme,
    progressDate: state.progressDate,
    workoutHistory: state.workoutHistory,
    lastCompressMonth: state.lastCompressMonth,
    version: 4,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn('SnackFit: localStorage full or unavailable', e);
  }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.warn('SnackFit: failed to parse stored state', e);
    return null;
  }
}
