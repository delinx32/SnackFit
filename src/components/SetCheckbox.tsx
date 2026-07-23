import { TIME_OPTIONS } from '../utils/dates';
import { triggerRestTimer } from './RestTimer';

export default function SetCheckbox({ setIdx, checked, setTime, editMode, onToggle, onTimeChange }) {
  const setLabel = TIME_OPTIONS.find(o => o.value === setTime)?.label || setTime;

  const handleToggle = () => {
    if (editMode) return;
    onToggle(setIdx);
    // Start rest timer when checking (not unchecking) a set
    if (!checked) {
      triggerRestTimer();
    }
  };

  return (
    <div
      className={`set-check${checked ? ' checked' : ''}`}
      data-set={setIdx}
      role="checkbox"
      aria-checked={checked}
      tabIndex={0}
      onClick={handleToggle}
      onKeyDown={(e) => {
        if (!editMode && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault();
          handleToggle();
        }
      }}
    >
      {editMode && (
        <select
          className="set-time-toggle"
          value={setTime}
          onChange={(e) => { e.stopPropagation(); onTimeChange(setIdx, e.target.value); }}
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            borderRadius: '4px',
            color: 'var(--text)',
            fontSize: '0.6rem',
            padding: '1px 2px',
            marginRight: '3px',
          }}
        >
          {TIME_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}
      <span className="set-time-label">⏰{setLabel.split(' ')[0]}</span>
      <span className="check-icon">{checked ? '✅' : '⬜'}</span> Set {setIdx + 1}
    </div>
  );
}
