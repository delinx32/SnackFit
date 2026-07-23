export function generateId() {
  return 'ex_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

export function parseTargetHigh(target) {
  const nums = target.match(/\d+/g);
  return nums ? parseInt(nums[nums.length - 1], 10) : 12;
}

export function getExerciseSets(ex) {
  return ex.sets || 3;
}

export function countExCompletedSets(ex, checkedSets) {
  let count = 0;
  for (let i = 0; i < getExerciseSets(ex); i++) {
    if (isSetChecked(ex.id, i, checkedSets)) count++;
  }
  return count;
}

export function isSetChecked(exId, setIdx, checkedSets) {
  return !!(checkedSets[exId] && checkedSets[exId][setIdx]);
}

export function isExerciseComplete(ex, checkedSets) {
  const totalSets = getExerciseSets(ex);
  for (let i = 0; i < totalSets; i++) {
    if (!isSetChecked(ex.id, i, checkedSets)) return false;
  }
  return true;
}

export function countTotalSets(workoutKey, config) {
  const exercises = config[workoutKey] || [];
  return exercises.reduce((sum, ex) => sum + getExerciseSets(ex), 0);
}

export function countCompletedSets(workoutKey, config, checkedSets) {
  const exercises = config[workoutKey] || [];
  let count = 0;
  for (const ex of exercises) {
    const totalSets = getExerciseSets(ex);
    for (let i = 0; i < totalSets; i++) {
      if (isSetChecked(ex.id, i, checkedSets)) count++;
    }
  }
  return count;
}

export function getTrackUnit(trackType) {
  switch (trackType) {
    case 'weight': return 'lbs';
    case 'number': return 'reps';
    case 'kilometers': return 'km';
    case 'miles': return 'mi';
    case 'minutes': return 'min';
    case 'seconds': return 'sec';
    default: return '';
  }
}

export function getExerciseWeightMode(exId, exerciseWeightPrefs) {
  const pref = exerciseWeightPrefs[exId];
  return (pref && pref.mode) ? pref.mode : 'high';
}

export function getExerciseWeightCustom(exId, exerciseWeightPrefs, highWeight) {
  const pref = exerciseWeightPrefs[exId];
  return (pref && pref.customValue != null) ? pref.customValue : highWeight;
}

export function getNonWeightValue(exId, ex, exerciseWeightPrefs) {
  const pref = exerciseWeightPrefs[exId];
  if (pref && pref.customValue != null) return pref.customValue;
  return ex.defaultTarget || '';
}
