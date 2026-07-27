import { useState } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import { DAY_NAMES, DAY_SHORT } from '../data/defaults';
import { getSuggestedWorkout, getWeekNumber } from '../utils/dates';

const ICON_OPTIONS = ['💪', '🏋️', '🧘', '🏃', '🚴', '🏊', '🤸', '⚡', '🔥', '🎯', '🏆', '💥'];

export default function WorkoutTabs() {
  const { state, setActiveWorkout, createWorkout, setWorkoutIcon } = useSnackFit();
  const [showNewModal, setShowNewModal] = useState(false);
  const [showNewDropdown, setShowNewDropdown] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('🏃');

  const workoutKeys = Object.keys(state.config);
  const suggested = getSuggestedWorkout(state.config, state.workoutDays, state.lastCompletedByDay);
  const now = new Date();
  const todayName = DAY_NAMES[now.getDay()];
  const todayIndex = now.getDay();
  const todayShort = DAY_SHORT[todayIndex];
  // Group workouts by day signature so that workouts sharing identical
  // days (e.g. WorkoutA + WorkoutB both Mon/Wed/Fri) only show the one
  // that is actually due via rotation, matching TodayView behaviour.
  const dayGroups: Record<string, string[]> = {};
  for (const wk of workoutKeys) {
    const days = state.workoutDays[wk] || [];
    if (!days.includes(todayName)) continue;
    const sig = [...days].sort().join(',');
    if (!dayGroups[sig]) dayGroups[sig] = [];
    dayGroups[sig].push(wk);
  }
  const dueTodayWorkouts: string[] = [];
  for (const [, workouts] of Object.entries(dayGroups)) {
    if (workouts.length === 1) {
      dueTodayWorkouts.push(workouts[0]);
    } else {
      const sorted = [...workouts].sort();
      const lastCompleted = state.lastCompletedByDay[todayName];
      let offset = 0;
      if (lastCompleted && sorted.includes(lastCompleted)) {
        offset = (sorted.indexOf(lastCompleted) + 1) % sorted.length;
      }
      const week = getWeekNumber(now);
      const idx = (week + offset) % sorted.length;
      dueTodayWorkouts.push(sorted[idx]);
    }
  }
  const todayWorkouts = dueTodayWorkouts;
  const hasToday = todayWorkouts.length > 0;

  const handleCreateWorkout = () => {
    const trimmed = newName.trim();
    if (!trimmed) { setShowNewModal(false); return; }
    if (state.config[trimmed]) {
      alert(`A workout named "${trimmed}" already exists.`);
      return;
    }
    createWorkout(trimmed);
    setWorkoutIcon(trimmed, newIcon);
    setShowNewModal(false);
    setNewName('');
    setNewIcon('🏃');
  };

  // Generate next available workout letter
  const existing = Object.keys(state.config);
  let nextLetter = 'D';
  for (let code = 'D'.charCodeAt(0); code <= 'Z'.charCodeAt(0); code++) {
    const candidate = 'Workout' + String.fromCharCode(code);
    if (!existing.includes(candidate)) { nextLetter = String.fromCharCode(code); break; }
  }

  const [expanded, setExpanded] = useState(false);

  const getWorkoutEmoji = (wk: string): string => {
    return state.workoutIcons[wk] || '🏃';
  };

  // Build current workout label
  let currentEmoji = '🏃';
  let currentLabel = 'Select Workout';
  let currentDays = '';
  if (state.activeWorkout === '__today__') {
    currentEmoji = '📅';
    const todayLabels = todayWorkouts.map(wk => wk.replace('Workout', '')).join('/');
    currentLabel = `Today — ${todayShort}`;
    currentDays = todayWorkouts.length > 0 ? ` — Workout ${todayLabels}` : '';
  } else if (state.activeWorkout === '__charts__') {
    currentEmoji = '📊';
    currentLabel = 'Charts';
  } else if (state.activeWorkout === '__water__') {
    currentEmoji = '💧';
    currentLabel = 'Water Tracking';
    const schedCount = state.waterSchedules.length;
    currentDays = schedCount > 0 ? ` — ${schedCount} schedule${schedCount !== 1 ? 's' : ''}` : '';
  } else if (state.activeWorkout === '__tasks__') {
    currentEmoji = '📋';
    currentLabel = 'Task Lists';
    const taskCount = state.tasks.length;
    currentDays = taskCount > 0 ? ` — ${taskCount} task${taskCount !== 1 ? 's' : ''}` : '';
  } else {
    const short = state.activeWorkout.replace('Workout', '');
    currentEmoji = getWorkoutEmoji(state.activeWorkout);
    currentLabel = `Workout ${short}`;
    const days = state.workoutDays[state.activeWorkout] || [];
    if (days.length > 0) {
      currentDays = ' — ' + days.map((d: string) => DAY_SHORT[DAY_NAMES.indexOf(d)]).join(',');
    }
  }

  const handleSelect = (wk: string) => {
    setActiveWorkout(wk);
  };

  return (
    <>
      <div className="tabs-row">
        <div className="workout-accordion">
          <button
            className={`workout-accordion-header${expanded ? ' open' : ''}`}
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
          >
            <span>{currentEmoji} {currentLabel}{currentDays}</span>
            <span className="accordion-arrow">{expanded ? '▲' : '▼'}</span>
          </button>
          {expanded && (
            <div className="workout-accordion-body">
              {hasToday && (
                <button
                  className={`workout-option${state.activeWorkout === '__today__' ? ' active' : ''}`}
                  onClick={() => handleSelect('__today__')}
                >
                  📅 Today — {todayShort} — Workout {todayWorkouts.map(wk => wk.replace('Workout', '')).join('/')}
                </button>
              )}
              {workoutKeys.map(wk => {
                const short = wk.replace('Workout', '');
                const emoji = getWorkoutEmoji(wk);
                const days = state.workoutDays[wk] || [];
                const dayLabels = days.length > 0
                  ? ' — ' + days.map(d => DAY_SHORT[DAY_NAMES.indexOf(d)]).join(',')
                  : '';
                const isSuggested = wk === suggested && wk !== state.activeWorkout;
                return (
                  <button
                    key={wk}
                    className={`workout-option${wk === state.activeWorkout ? ' active' : ''}`}
                    onClick={() => handleSelect(wk)}
                  >
                    <span>{emoji} Workout {short}{dayLabels}</span>
                    {isSuggested && <span className="option-badge">★</span>}
                  </button>
                );
              })}
              <button
                className={`workout-option water-tab${state.activeWorkout === '__water__' ? ' active' : ''}`}
                onClick={() => handleSelect('__water__')}
              >
                💧 Water Tracking
              </button>
              <button
                className={`workout-option task-tab${state.activeWorkout === '__tasks__' ? ' active' : ''}`}
                onClick={() => handleSelect('__tasks__')}
              >
                📋 Task Lists
              </button>
            </div>
          )}
        </div>

        {state.editMode && (
          <div className="new-item-dropdown">
            <div className="split-button">
              <button
                className="tab-btn new-workout split-main"
                onClick={() => {
                  setShowNewDropdown(false);
                  setNewName('Workout' + nextLetter);
                  setNewIcon('🏃');
                  setShowNewModal(true);
                }}
                title="Add new workout"
              >
                ➕ Add
              </button>
              <button
                className="tab-btn new-workout split-arrow"
                onClick={(e) => { e.stopPropagation(); setShowNewDropdown(!showNewDropdown); }}
                title="More options"
              >
                ▼
              </button>
            </div>
            {showNewDropdown && (
              <div className="dropdown-menu">
                <button
                  className="dropdown-item"
                  onClick={() => {
                    setShowNewDropdown(false);
                    setNewName('Workout' + nextLetter);
                    setNewIcon('🏃');
                    setShowNewModal(true);
                  }}
                >
                  🏋️ New Workout
                </button>
                <button
                  className="dropdown-item"
                  onClick={() => {
                    setShowNewDropdown(false);
                    setActiveWorkout('__tasks__');
                  }}
                >
                  📋 New Task List
                </button>
              </div>
            )}
          </div>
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
            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Icon</label>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {ICON_OPTIONS.map(icon => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setNewIcon(icon)}
                    style={{
                      fontSize: '1.3rem',
                      padding: '6px 8px',
                      border: newIcon === icon ? '2px solid var(--accent)' : '2px solid transparent',
                      borderRadius: '8px',
                      background: newIcon === icon ? 'var(--accent-glow)' : 'var(--bg-input)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {icon}
                  </button>
                ))}
              </div>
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
