import { getTrackUnit } from '../utils/helpers';

export default function TrackValueInput({ exId, trackType, value, defaultValue, onChange }) {
  const unit = getTrackUnit(trackType);
  const dv = value || defaultValue || '';

  let label, icon, step, placeholder, inputType;

  switch (trackType) {
    case 'weight':
      return null; // handled by WeightSelector
    case 'kilometers':
      label = '📏 Km:'; icon = '📏'; step = 0.1; placeholder = 'km'; inputType = 'number'; break;
    case 'miles':
      label = '📏 Mi:'; icon = '📏'; step = 0.1; placeholder = 'mi'; inputType = 'number'; break;
    case 'number':
      label = '🔢 Count:'; icon = '🔢'; step = 1; placeholder = 'reps'; inputType = 'number'; break;
    case 'minutes':
      label = '⏱️ Min:'; icon = '⏱️'; step = 0.25; placeholder = 'min'; inputType = 'number'; break;
    case 'seconds':
      label = '⏱️ Sec:'; icon = '⏱️'; step = 1; placeholder = 'sec'; inputType = 'number'; break;
    default:
      label = ''; icon = ''; step = 1; placeholder = ''; inputType = 'number'; break;
  }

  return (
    <>
      <span className="weight-label">{label}</span>
      <input
        type={inputType}
        className="track-value-input"
        value={dv}
        min={0}
        max={9999}
        step={step}
        placeholder={placeholder}
        style={{
          width: '52px',
          background: 'var(--bg-input)',
          border: '1px solid var(--border)',
          borderRadius: '6px',
          color: 'var(--text)',
          padding: '3px 6px',
          fontSize: '0.78rem',
          textAlign: 'center',
          fontFamily: 'var(--font)',
        }}
        onChange={(e) => onChange(exId, parseFloat(e.target.value) || 0)}
      />
    </>
  );
}
