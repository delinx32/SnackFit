import { useState } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import { computeNextReps, isRepsCycling } from '../utils/progression';
import type { Exercise, WorkoutState } from '../types';
import { getNonWeightValue, getTrackUnit } from '../utils/helpers';
import Modal from './Modal';

export default function AdvanceButton() {
  const { state, advanceWorkout, getWorkoutState } = useSnackFit();
  const [modalOpen, setModalOpen] = useState(false);

  if (state.editMode || state.activeWorkout === '__today__' || state.activeWorkout === '__charts__') return null;

  const exercises = state.config[state.activeWorkout] || [];
  if (exercises.length === 0) return null;

  const ws = getWorkoutState();
  const hasWeight = exercises.some((ex: Exercise) => (ex.trackType || 'weight') === 'weight');

  let advanceLabel = '';
  if (hasWeight) {
    const nextReps = computeNextReps(ws);
    if (nextReps !== ws.currentReps) {
      advanceLabel = `(${ws.currentReps} → ${nextReps} reps, +${ws.weightIncrement} lbs)`;
    } else {
      advanceLabel = `(Reps stay at ${ws.currentReps}, +${ws.weightIncrement} lbs)`;
    }
  } else {
    advanceLabel = '(Update values for next workout)';
  }

  const handleConfirm = () => {
    // Read values from modal
    let newReps = ws.currentReps;
    let newLow = ws.lowWeight;
    let newHigh = ws.highWeight;
    const nonWeightValues = {};

    if (hasWeight) {
      const modalReps = document.getElementById('modalReps') as HTMLInputElement | null;
      const modalLow = document.getElementById('modalLowWeight') as HTMLInputElement | null;
      const modalHigh = document.getElementById('modalHighWeight') as HTMLInputElement | null;
      if (modalReps) newReps = Math.max(1, parseInt(modalReps.value, 10) || ws.currentReps);
      if (modalLow) newLow = Math.max(0, parseFloat(modalLow.value) || ws.lowWeight);
      if (modalHigh) newHigh = Math.max(0, parseFloat(modalHigh.value) || ws.highWeight);
    }

    const nonWeightInputs = document.querySelectorAll('.modal-nonweight-val') as NodeListOf<HTMLInputElement>;
    for (const input of nonWeightInputs) {
      const exId = input.dataset.exId!;
      const val = parseFloat(input.value);
      if (!isNaN(val) && val >= 0) {
        nonWeightValues[exId] = val;
      }
    }

    advanceWorkout(newReps, newLow, newHigh, Object.keys(nonWeightValues).length > 0 ? nonWeightValues : undefined);
    setModalOpen(false);
  };

  return (
    <>
      <div className="advance-row" style={{ display: 'flex' }}>
        <button className="btn-advance" onClick={() => setModalOpen(true)} title="Increase reps or weight for next workout">
          ⚡ Advance <span>{advanceLabel}</span>
        </button>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="520px">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h2 style={{ margin: 0 }}>⚡ Advance Workout</h2>
          <button className="icon-btn" onClick={() => setModalOpen(false)} title="Close" aria-label="Close advance modal">✕</button>
        </div>

        <AdvanceModalContent
          ws={ws}
          exercises={exercises}
          hasWeight={hasWeight}
          state={state}
        />

        <div className="modal-actions" style={{ marginTop: '16px' }}>
          <button className="btn primary" onClick={handleConfirm}>✅ Confirm Advance</button>
          <button className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
        </div>
      </Modal>
    </>
  );
}

function AdvanceModalContent({ ws, exercises, hasWeight, state }: { ws: WorkoutState; exercises: Exercise[]; hasWeight: boolean; state: any }) {
  const nonWeightExs = exercises.filter(ex => (ex.trackType || 'weight') !== 'weight');
  const weightExs = exercises.filter(ex => (ex.trackType || 'weight') === 'weight');

  const nextReps = computeNextReps(ws);
  const nextLow = (ws.lowWeight || 0) + (ws.weightIncrement || 0);
  const nextHigh = (ws.highWeight || 0) + (ws.weightIncrement || 0);
  const cycling = isRepsCycling(ws);
  const repsStatic = (ws.repsMin || 11) === (ws.repsMax || 15);

  return (
    <div>
      {hasWeight && (
        <div className="advance-section">
          <h3>🏋️ Weight & Reps</h3>
          <div className="advance-grid col-3">
            <div className="advance-field">
              <label>Reps</label>
              <input type="number" id="modalReps" defaultValue={nextReps} min={1} max={999} step={1} />
              <span className="field-hint">
                {cycling ? '↩ Cycling back to min' : repsStatic ? 'Min = Max, no change' : `Current: ${ws.currentReps}`}
              </span>
            </div>
            <div className="advance-field">
              <label>Low Weight</label>
              <input type="number" id="modalLowWeight" defaultValue={nextLow} min={0} max={999} step={0.5} />
              <span className="field-hint">+{ws.weightIncrement} lbs</span>
            </div>
            <div className="advance-field">
              <label>High Weight</label>
              <input type="number" id="modalHighWeight" defaultValue={nextHigh} min={0} max={999} step={0.5} />
              <span className="field-hint">+{ws.weightIncrement} lbs</span>
            </div>
          </div>
        </div>
      )}

      {nonWeightExs.length > 0 && (
        <div className="advance-section">
          <h3>📏 Exercise Values (manual update)</h3>
          <div className="advance-nonweight-list">
            {nonWeightExs.map(ex => {
              const val = getNonWeightValue(ex.id, ex, state.exerciseWeightPrefs);
              const unit = getTrackUnit(ex.trackType || 'number');
              return (
                <div key={ex.id} className="advance-nonweight-item">
                  <span className="ex-name">{ex.name}</span>
                  <span className="ex-unit">{unit}</span>
                  <input type="number" className="modal-nonweight-val" data-ex-id={ex.id} defaultValue={val} min={0} max={9999} step={ex.trackType === 'seconds' ? '1' : '0.1'} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {weightExs.length > 0 && nonWeightExs.length === 0 && (
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
          {weightExs.length} weight-based exercise(s) will use these new values.
        </p>
      )}
    </div>
  );
}
