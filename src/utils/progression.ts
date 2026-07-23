/** Compute the next reps value based on advancement settings */
export function computeNextReps(ws: { currentReps: number; repsMin?: number; repsMax?: number; repsIncrement?: number }) {
  const min = ws.repsMin ?? 11;
  const max = ws.repsMax ?? 15;
  const inc = ws.repsIncrement ?? 1;

  if (min === max) return ws.currentReps;
  if (inc <= 0) return ws.currentReps;

  const next = ws.currentReps + inc;
  if (next > max) return min;
  return next;
}

/** Check if reps are cycling (wrapping from max back to min) */
export function isRepsCycling(ws: { currentReps: number; repsMin?: number; repsMax?: number; repsIncrement?: number }) {
  const min = ws.repsMin ?? 1;
  const max = ws.repsMax ?? 1;
  const inc = ws.repsIncrement ?? 1;
  if (min === max || inc <= 0) return false;
  return (ws.currentReps + inc) > max;
}
