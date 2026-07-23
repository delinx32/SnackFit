import { useState, useEffect, useRef } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import type { TrackType } from '../types';

export default function AddExerciseForm() {
  const { state, addExercise } = useSnackFit();
  const [visible, setVisible] = useState(false);
  const [name, setName] = useState('');
  const [sets, setSets] = useState(3);
  const [desc, setDesc] = useState('');
  const [trackType, setTrackType] = useState('weight');
  const [defaultTarget, setDefaultTarget] = useState('');
  const nameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!state.editMode) setVisible(false);
  }, [state.editMode]);

  useEffect(() => {
    if (visible && nameRef.current) {
      setTimeout(() => nameRef.current?.focus(), 100);
    }
  }, [visible]);

  const handleSave = () => {
    if (!name.trim()) {
      alert('Please enter an exercise name.');
      nameRef.current?.focus();
      return;
    }
    addExercise(name.trim(), sets, desc.trim(), trackType as TrackType, parseFloat(defaultTarget) || 0);
    setName('');
    setSets(3);
    setDesc('');
    setTrackType('weight');
    setDefaultTarget('');
    setVisible(false);
  };

  const handleCancel = () => {
    setName('');
    setSets(3);
    setDesc('');
    setVisible(false);
  };

  // Keyboard: Enter to save, Escape to cancel
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Enter' && visible) {
        const focused = document.activeElement;
        if (focused && focused.tagName === 'BUTTON') return;
        e.preventDefault();
        handleSave();
      }
      if (e.key === 'Escape' && visible) {
        handleCancel();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [visible, name, sets, desc, trackType, defaultTarget]);

  if (state.activeWorkout === '__today__' || state.activeWorkout === '__charts__') return null;

  return (
    <>
      {state.editMode && (
        <div className="add-exercise-row" style={{ display: 'block' }}>
          <button className="btn-add-exercise" onClick={() => setVisible(true)}>➕ Add Exercise</button>
        </div>
      )}

      <div className={`add-exercise-form${visible ? ' visible' : ''}`}>
        <div className="form-row">
          <div className="form-group" style={{ flex: 2 }}>
            <label>Exercise Name</label>
            <input ref={nameRef} type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Push-ups" />
          </div>
          <div className="form-group small">
            <label>Sets</label>
            <input type="number" value={sets} min={1} max={10} onChange={(e) => setSets(Math.max(1, Math.min(10, parseInt(e.target.value, 10) || 3)))} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group" style={{ flex: 3 }}>
            <label>Description</label>
            <input type="text" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Brief form cue or note" />
          </div>
          <div className="form-group small">
            <label>Track</label>
            <select value={trackType} onChange={(e) => setTrackType(e.target.value)}
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text)', padding: '6px 8px', fontSize: '0.82rem', fontFamily: 'var(--font)', width: '100%' }}>
              <option value="weight">🏋️ Weight</option>
              <option value="number">🔢 Count</option>
              <option value="kilometers">📏 Kilometers</option>
              <option value="miles">📏 Miles</option>
              <option value="minutes">⏱️ Minutes</option>
              <option value="seconds">⏱️ Seconds</option>
            </select>
          </div>
        </div>
        {trackType !== 'weight' && (
          <div className="form-row" style={{ display: 'flex' }}>
            <div className="form-group small">
              <label>Default Target</label>
              <input type="number" value={defaultTarget} min={0} max={9999} step={0.1} onChange={(e) => setDefaultTarget(e.target.value)} placeholder="e.g., 5" />
            </div>
          </div>
        )}
        <div className="form-row">
          <button className="btn primary" onClick={handleSave}>💾 Save Exercise</button>
          <button className="btn" onClick={handleCancel}>Cancel</button>
        </div>
      </div>
    </>
  );
}
