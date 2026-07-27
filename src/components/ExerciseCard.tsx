import { useState } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import { DEFAULT_WORKOUT_STATE } from '../data/defaults';
import { getExerciseSets, getExerciseWeightMode, getExerciseWeightCustom, isSetChecked, isExerciseComplete } from '../utils/helpers';
import { getLastSession } from '../utils/history';
import { triggerRestTimer } from './RestTimer';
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
  const { state, toggleSet, setExerciseWeightMode, setExerciseCustomValue, setExerciseTrackType, setSetTime, setReps, deleteExercise, moveExercise } = useSnackFit();

  const ex = exercise;
  const totalSets = getExerciseSets(ex);
  const complete = isExerciseComplete(ex, state.checkedSets);
  const ws = state.workoutState[workoutKey] || state.workoutState[state.activeWorkout] || DEFAULT_WORKOUT_STATE;
  const weightMode = getExerciseWeightMode(ex.id, state.exerciseWeightPrefs);
  const customVal = getExerciseWeightCustom(ex.id, state.exerciseWeightPrefs, ws.highWeight);
  const trackType = ex.trackType || 'weight';
  const setTimes = state.setTargetTimes[ex.id] || [];

  // Incomplete sets for the accordion
  const incompleteSets: number[] = [];
  for (let i = 0; i < totalSets; i++) {
    if (!isSetChecked(ex.id, i, state.checkedSets)) {
      incompleteSets.push(i);
    }
  }
  const [setsExpanded, setSetsExpanded] = useState(false);

  // Current set = first incomplete, or 0
  const currentSet = incompleteSets[0] ?? 0;
  const completedCount = totalSets - incompleteSets.length;

  const handleToggleSet = (setIdx: number) => {
    if (state.editMode) return;
    const wasChecked = isSetChecked(ex.id, setIdx, state.checkedSets);
    toggleSet(ex.id, setIdx, workoutKey);
    if (!wasChecked) {
      triggerRestTimer();
    }
    setSetsExpanded(false);
  };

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

  const wEmoji = state.workoutIcons[workoutKey] || '🏃';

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
            {state.editMode && !isTodayView ? (
              <input
                type="number"
                className="reps-badge-input"
                value={ws.currentReps}
                min={1}
                max={999}
                step={1}
                onChange={(e) => setReps(parseInt(e.target.value, 10) || 1)}
                onClick={(e) => e.stopPropagation()}
                title="Target reps"
                aria-label="Target reps"
              />
            ) : (
              <span className="reps-badge">🎯 {ws.currentReps} reps</span>
            )}
            {editControls}
          </div>
          {lastWorkoutBadge}
        </div>
      </div>
      <div className="weight-and-sets-row">
        <div className="weight-select-row">
          {trackingElement}
        </div>
        <div className="sets-row sets-accordion">
          {incompleteSets.length > 0 ? (
            <div className="set-accordion">
              <div className="set-accordion-row">
                <button
                  className={`set-accordion-header${setsExpanded ? ' open' : ''}`}
                  onClick={() => !state.editMode && setSetsExpanded(!setsExpanded)}
                  disabled={state.editMode}
                  aria-expanded={setsExpanded}
                >
                  <span>
                    Set {currentSet + 1} of {totalSets}
                    <span className="set-accordion-time"> ⏰{setTimes[currentSet] || '08:00'}</span>
                  </span>
                  <span className="set-accordion-progress">
                    {completedCount > 0 && (
                      <span className="set-done-count">{'✅'.repeat(completedCount)}</span>
                    )}
                    <span className="accordion-arrow">{setsExpanded ? '▲' : '▼'}</span>
                  </span>
                </button>
                <button
                  className="set-quick-done"
                  onClick={() => handleToggleSet(currentSet)}
                  disabled={state.editMode}
                  title="Mark current set as done"
                  aria-label="Mark set as done"
                >
                  ✅
                </button>
              </div>
              {setsExpanded && (
                <div className="set-accordion-body">
                  {incompleteSets.map(i => (
                    <button
                      key={i}
                      className={`set-option${i === currentSet ? ' current' : ''}`}
                      onClick={() => handleToggleSet(i)}
                    >
                      <span className="set-option-label">
                        Set {i + 1} <span className="set-option-time">⏰{setTimes[i] || '08:00'}</span>
                      </span>
                      <span className="set-option-check">{i === currentSet ? '✅' : '⬜'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="all-sets-done">All {totalSets} sets done! 🎉</div>
          )}
          {state.editMode && (
            <div className="sets-edit-list">
              {Array.from({ length: totalSets }, (_, i) => (
                <div key={i} className="set-edit-item">
                  <select
                    className="set-time-toggle"
                    value={setTimes[i] || '08:00'}
                    onChange={(e) => setSetTime(ex.id, i, e.target.value)}
                  >
                    {['06:00','07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00'].map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Set {i + 1}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
