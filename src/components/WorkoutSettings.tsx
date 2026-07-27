import { useSnackFit } from '../hooks/useSnackFit';
import { DAY_NAMES, DAY_SHORT } from '../data/defaults';

const ICON_OPTIONS = ['💪', '🏋️', '🧘', '🏃', '🚴', '🏊', '🤸', '⚡', '🔥', '🎯', '🏆', '💥'];

export default function WorkoutSettings() {
  const { state, setWeight, setReps, setAdvancement, toggleWorkoutDay, setWorkoutIcon, getWorkoutState } = useSnackFit();

  if (state.activeWorkout === '__today__' || state.activeWorkout === '__charts__') return null;

  const ws = getWorkoutState();

  const activeDays = state.workoutDays[state.activeWorkout] || [];

  return (
    <div className="workout-settings">
      <div className="settings-row">
        <div className="weight-pill">
          <label htmlFor="lowWeight">Low Weight</label>
          <input
            type="number"
            id="lowWeight"
            value={ws.lowWeight ?? 25}
            min={0}
            max={999}
            step={0.5}
            onChange={(e) => setWeight('lowWeight', parseFloat(e.target.value) || 0)}
            placeholder="lbs"
          />
        </div>
        <div className="weight-pill">
          <label htmlFor="highWeight">High Weight</label>
          <input
            type="number"
            id="highWeight"
            value={ws.highWeight ?? 35}
            min={0}
            max={999}
            step={0.5}
            onChange={(e) => setWeight('highWeight', parseFloat(e.target.value) || 0)}
            placeholder="lbs"
          />
        </div>
        <div className="weight-pill reps-pill">
          <label htmlFor="targetReps">Target Reps</label>
          <input
            type="number"
            id="targetReps"
            value={ws.currentReps ?? 11}
            min={1}
            max={999}
            step={1}
            onChange={(e) => setReps(parseInt(e.target.value, 10) || 1)}
          />
        </div>
      </div>

      <details className="advancement-config">
        <summary className="advancement-summary">⚙️ Advancement Settings</summary>
        <div className="advancement-fields">
          <div className="advancement-field">
            <label>Reps Min</label>
            <input type="number" value={ws.repsMin ?? 11} min={1} max={999} step={1}
              onChange={(e) => setAdvancement('repsMin', Math.max(1, Math.round(parseFloat(e.target.value) || 11)))} />
          </div>
          <div className="advancement-field">
            <label>Reps Max</label>
            <input type="number" value={ws.repsMax ?? 15} min={1} max={999} step={1}
              onChange={(e) => setAdvancement('repsMax', Math.max(1, Math.round(parseFloat(e.target.value) || 15)))} />
          </div>
          <div className="advancement-field">
            <label>Reps +</label>
            <input type="number" value={ws.repsIncrement ?? 1} min={0} max={99} step={1}
              onChange={(e) => setAdvancement('repsIncrement', Math.max(0, Math.round(parseFloat(e.target.value) || 1)))} />
          </div>
          <div className="advancement-field">
            <label>Weight +</label>
            <input type="number" value={ws.weightIncrement ?? 2.5} min={0} max={999} step={0.5}
              onChange={(e) => setAdvancement('weightIncrement', Math.max(0, parseFloat(e.target.value) || 0))} />
          </div>
        </div>
      </details>

      {state.editMode && (
        <>
          <div className="icon-edit-row">
            <label className="days-label">Icon:</label>
            <span style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
              {ICON_OPTIONS.map(icon => {
                const selected = (state.workoutIcons[state.activeWorkout] || '🏃') === icon;
                return (
                  <button
                    key={icon}
                    type="button"
                    className={`icon-option${selected ? ' selected' : ''}`}
                    onClick={() => setWorkoutIcon(state.activeWorkout, icon)}
                    title={icon}
                  >
                    {icon}
                  </button>
                );
              })}
            </span>
          </div>
          <div className="day-edit-row" style={{ display: 'flex' }}>
            <label className="days-label">Days:</label>
            <span id="dayChecks" style={{ display: 'flex', gap: '4px', flexWrap: 'nowrap' }}>
              {DAY_NAMES.map((d, i) => (
                <label
                  key={d}
                  className={`day-check${activeDays.includes(d) ? ' checked' : ''}`}
                  onClick={(e) => { e.preventDefault(); toggleWorkoutDay(d); }}
                >
                  <input type="checkbox" checked={activeDays.includes(d)} readOnly />
                  {DAY_SHORT[i]}
                </label>
              ))}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
