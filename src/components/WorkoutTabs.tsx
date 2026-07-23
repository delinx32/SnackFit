import { useState } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import { DAY_NAMES, DAY_SHORT } from '../data/defaults';
import { getSuggestedWorkout } from '../utils/dates';

export default function WorkoutTabs() {
  const { state, setActiveWorkout, createWorkout } = useSnackFit();
  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState('');

  const workoutKeys = Object.keys(state.config);
  const suggested = getSuggestedWorkout(state.config, state.workoutDays, state.lastCompletedByDay);
  const now = new Date();
  const todayName = DAY_NAMES[now.getDay()];
  const hasToday = workoutKeys.some(wk => (state.workoutDays[wk] || []).includes(todayName));

  const handleCreateWorkout = () => {
    const trimmed = newName.trim();
    if (!trimmed) { setShowNewModal(false); return; }
    if (state.config[trimmed]) {
      alert(`A workout named "${trimmed}" already exists.`);
      return;
    }
    createWorkout(trimmed);
    setShowNewModal(false);
    setNewName('');
  };

  // Generate next available workout letter
  const existing = Object.keys(state.config);
  let nextLetter = 'D';
  for (let code = 'D'.charCodeAt(0); code <= 'Z'.charCodeAt(0); code++) {
    const candidate = 'Workout' + String.fromCharCode(code);
    if (!existing.includes(candidate)) { nextLetter = String.fromCharCode(code); break; }
  }

  return (
    <>
      <div className="tabs-row">
        {hasToday && (
          <button
            className={`tab-btn today-tab${state.activeWorkout === '__today__' ? ' active' : ''}`}
            onClick={() => setActiveWorkout('__today__')}
          >
            📅 Today
          </button>
        )}

        {workoutKeys.map(wk => {
          const short = wk.replace('Workout', '');
          const emoji = short === 'A' ? '💪' : short === 'B' ? '🏋️' : short === 'C' ? '🧘' : '🏃';
          const days = state.workoutDays[wk] || [];

          return (
            <button
              key={wk}
              className={`tab-btn${wk === state.activeWorkout ? ' active' : ''}`}
              onClick={() => setActiveWorkout(wk)}
            >
              {emoji} Workout {short}
              {days.length > 0 && (
                <div className="day-badges">
                  {DAY_NAMES.map((d, i) => (
                    <span
                      key={d}
                      className={`day-badge${d === todayName && days.includes(d) ? ' active-day' : ''}`}
                      style={!days.includes(d) ? { opacity: 0.2 } : undefined}
                    >
                      {days.includes(d) ? DAY_SHORT[i] : '·'}
                    </span>
                  ))}
                </div>
              )}
              {wk === suggested && wk !== state.activeWorkout && (
                <span className="tab-badge">Suggested</span>
              )}
            </button>
          );
        })}

        {state.editMode && (
          <button className="tab-btn new-workout" onClick={() => { setNewName('Workout' + nextLetter); setShowNewModal(true); }} title="Create a new workout">
            ➕ New
          </button>
        )}
      </div>

      {/* New Workout Modal */}
      {showNewModal && (
        <div className="modal-overlay open" onClick={(e) => { if (e.target === e.currentTarget) setShowNewModal(false); }}>
          <div className="modal" style={{ maxWidth: '400px' }}>
            <h2>➕ New Workout</h2>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Workout Name</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleCreateWorkout(); if (e.key === 'Escape') setShowNewModal(false); }}
                autoFocus
                style={{ width: '100%', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text)', padding: '8px 12px', fontSize: '0.9rem', fontFamily: 'var(--font)' }}
              />
            </div>
            <div className="modal-actions">
              <button className="btn primary" onClick={handleCreateWorkout}>✅ Create</button>
              <button className="btn" onClick={() => setShowNewModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
