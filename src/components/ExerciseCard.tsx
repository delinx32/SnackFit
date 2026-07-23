import { useSnackFit } from '../hooks/useSnackFit';
import { getExerciseSets, getExerciseWeightMode, getExerciseWeightCustom, isSetChecked, isExerciseComplete } from '../utils/helpers';
import { getLastSession } from '../utils/history';
import SetCheckbox from './SetCheckbox';
import WeightSelector from './WeightSelector';
import TrackValueInput from './TrackValueInput';
import type { Exercise, TrackType } from '../types';

interface ExerciseCardProps {
  exercise: Exercise;
  workoutKey: string;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  isTodayView: boolean;
}

const TRACK_OPTIONS = [
  { value: 'weight', label: '🏋️' },
  { value: 'number', label: '🔢' },
  { value: 'kilometers', label: 'km' },
  { value: 'miles', label: 'mi' },
  { value: 'minutes', label: 'min' },
  { value: 'seconds', label: 'sec' },
];

export default function ExerciseCard({ exercise, workoutKey, index, isFirst, isLast, isTodayView }: ExerciseCardProps) {
  const { state, toggleSet, setExerciseWeightMode, setExerciseCustomValue, setExerciseTrackType, setSetTime, deleteExercise, moveExercise } = useSnackFit();

  const ex = exercise;
  const totalSets = getExerciseSets(ex);
  const complete = isExerciseComplete(ex, state.checkedSets);
  const ws = state.workoutState[workoutKey] || state.workoutState[state.activeWorkout] || {};
  const weightMode = getExerciseWeightMode(ex.id, state.exerciseWeightPrefs);
  const customVal = getExerciseWeightCustom(ex.id, state.exerciseWeightPrefs, ws.highWeight);
  const trackType = ex.trackType || 'weight';
  const setTimes = state.setTargetTimes[ex.id] || [];

  // Sets HTML
  const setCheckboxes = [];
  for (let i = 0; i < totalSets; i++) {
    setCheckboxes.push(
      <SetCheckbox
        key={i}
        setIdx={i}
        checked={isSetChecked(ex.id, i, state.checkedSets)}
        setTime={setTimes[i] || '08:00'}
        editMode={state.editMode}
      onToggle={(setIdx: number) => toggleSet(ex.id, setIdx, workoutKey)}
      onTimeChange={(setIdx: number, time: string) => setSetTime(ex.id, setIdx, time)}
      />
    );
  }

  // Last workout badge
  let lastWorkoutBadge = null;
  if (!state.editMode && !isTodayView) {
    const lastSession = getLastSession(state, workoutKey);
    if (lastSession && lastSession.exerciseDetails) {
      const lastEx = lastSession.exerciseDetails.find(d => d.exId === ex.id);
      if (lastEx && lastEx.setsCompleted > 0) {
        const pref = state.exerciseWeightPrefs[ex.id];
        const badgeWeight = (!pref || pref.mode === 'high') ? ws.highWeight
          : (pref.mode === 'low') ? ws.lowWeight
          : (pref.customValue || ws.highWeight);
        if (trackType === 'weight') {
          lastWorkoutBadge = (
            <div className="last-workout-badge">
              Last: <strong>{lastEx.setsCompleted}/{lastEx.setsTotal}</strong> sets @ <strong>{ws.currentReps} reps</strong> · <strong>{badgeWeight} lbs</strong>
            </div>
          );
        } else {
          lastWorkoutBadge = (
            <div className="last-workout-badge">
              Last: <strong>{lastEx.setsCompleted}/{lastEx.setsTotal}</strong> sets
            </div>
          );
        }
      }
    }
  }

  // Also show last badge for today view
  if (!state.editMode && isTodayView) {
    const lastSession = getLastSession(state, workoutKey);
    if (lastSession && lastSession.exerciseDetails) {
      const lastEx = lastSession.exerciseDetails.find(d => d.exId === ex.id);
      if (lastEx && lastEx.setsCompleted > 0) {
        const pref = state.exerciseWeightPrefs[ex.id];
        const badgeWeight = (!pref || pref.mode === 'high') ? ws.highWeight
          : (pref.mode === 'low') ? ws.lowWeight
          : (pref.customValue || ws.highWeight);
        if (trackType === 'weight') {
          lastWorkoutBadge = (
            <div className="last-workout-badge">
              Last: <strong>{lastEx.setsCompleted}/{lastEx.setsTotal}</strong> sets @ <strong>{ws.currentReps} reps</strong> · <strong>{badgeWeight} lbs</strong>
            </div>
          );
        } else {
          lastWorkoutBadge = (
            <div className="last-workout-badge">
              Last: <strong>{lastEx.setsCompleted}/{lastEx.setsTotal}</strong> sets
            </div>
          );
        }
      }
    }
  }

  // Tracking row
  let trackingElement;
  if (trackType === 'weight') {
    trackingElement = (
      <WeightSelector
        exId={ex.id}
        weightMode={weightMode}
        customVal={customVal}
        lowWeight={ws.lowWeight}
        highWeight={ws.highWeight}
        onModeChange={setExerciseWeightMode}
        onCustomChange={setExerciseCustomValue}
      />
    );
  } else {
    const dv = state.exerciseWeightPrefs[ex.id]?.customValue;
    trackingElement = (
      <TrackValueInput
        exId={ex.id}
        trackType={trackType}
        value={dv}
        defaultValue={ex.defaultTarget}
        onChange={setExerciseCustomValue}
      />
    );
  }

  const doubleBadge = ex.doubleSlot
    ? <span style={{ background: '#ffd93d', color: '#1a1d27', fontSize: '0.62rem', padding: '2px 6px', borderRadius: '8px', marginLeft: '6px', fontWeight: 700 }}>2x Slot</span>
    : null;

  const editControls = state.editMode && !isTodayView ? (
    <div className="edit-controls">
      <button className="edit-btn reorder-up" disabled={isFirst} onClick={(e) => { e.stopPropagation(); moveExercise(ex.id, -1); }} title="Move up">▲</button>
      <button className="edit-btn reorder-down" disabled={isLast} onClick={(e) => { e.stopPropagation(); moveExercise(ex.id, 1); }} title="Move down">▼</button>
      <button className="edit-btn delete-btn" onClick={(e) => { e.stopPropagation(); if (confirm(`Delete "${ex.name}" from this workout?`)) deleteExercise(ex.id); }} title="Delete exercise">🗑️</button>
    </div>
  ) : null;

  const trackToggle = state.editMode && !isTodayView ? (
    <select
      className="track-type-toggle"
      value={trackType}
      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { e.stopPropagation(); setExerciseTrackType(ex.id, e.target.value as TrackType); }}
      style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '4px', color: 'var(--text)', fontSize: '0.65rem', padding: '2px 4px', marginLeft: '4px' }}
    >
      {TRACK_OPTIONS.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  ) : null;

  const short = workoutKey?.replace('Workout', '');
  const wEmoji = short === 'A' ? '💪' : short === 'B' ? '🏋️' : short === 'C' ? '🧘' : '🏃';

  return (
    <div
      className={`exercise-card${complete ? ' completed' : ''}${state.editMode && !isTodayView ? ' editing' : ''}`}
      data-exercise-id={ex.id}
      style={{ animationDelay: `${index * 0.04}s` }}
    >
      <div className="card-top">
        <div>
          <div className="exercise-name">
            {ex.name}{doubleBadge}{trackToggle}
          </div>
          <div className="exercise-desc">
            {ex.desc}
            {isTodayView && (
              <span style={{ color: 'var(--accent)', fontWeight: 600 }}> {wEmoji} {workoutKey}</span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span className="reps-badge">🎯 {ws.currentReps} reps</span>
            {editControls}
          </div>
          {lastWorkoutBadge}
        </div>
      </div>
      <div className="weight-and-sets-row">
        <div className="weight-select-row">
          {trackingElement}
        </div>
        <div className="sets-row">
          {setCheckboxes}
        </div>
      </div>
    </div>
  );
}
