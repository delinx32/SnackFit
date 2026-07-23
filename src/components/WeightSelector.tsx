export default function WeightSelector({ exId, weightMode, customVal, lowWeight, highWeight, onModeChange, onCustomChange }) {
  const lowSelected = weightMode === 'low' ? 'selected' : undefined;
  const highSelected = weightMode === 'high' ? 'selected' : undefined;
  const customSelected = weightMode === 'custom' ? 'selected' : undefined;

  return (
    <>
      <span className="weight-label">Weight:</span>
      <select
        className="weight-mode-select"
        value={weightMode}
        onChange={(e) => onModeChange(exId, e.target.value)}
      >
        <option value="low" {...(lowSelected ? { selected: true } : {})}>Low ({lowWeight})</option>
        <option value="high" {...(highSelected ? { selected: true } : {})}>High ({highWeight})</option>
        <option value="custom" {...(customSelected ? { selected: true } : {})}>Custom</option>
      </select>
      <input
        type="number"
        className="weight-custom-input"
        value={weightMode === 'custom' ? customVal : ''}
        min={0}
        max={999}
        step={0.5}
        placeholder="lbs"
        style={{ display: weightMode === 'custom' ? '' : 'none' }}
        onChange={(e) => onCustomChange(exId, parseFloat(e.target.value) || 0)}
      />
    </>
  );
}
