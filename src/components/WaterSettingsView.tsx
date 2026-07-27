import { useState } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import { generateId } from '../utils/helpers';
import { DAY_NAMES, DAY_SHORT } from '../data/defaults';
import type { WaterSchedule } from '../types';

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const h = String(i).padStart(2, '0');
  return { value: `${h}:00`, label: `${i === 0 ? 12 : i > 12 ? i - 12 : i}:00 ${i < 12 ? 'AM' : 'PM'}` };
});

const COUNT_OPTIONS = [4, 6, 8, 10, 12, 16];
const INTERVAL_OPTIONS = [
  { value: 30, label: '30 min' },
  { value: 60, label: '1 hour' },
  { value: 90, label: '1.5 hours' },
  { value: 120, label: '2 hours' },
];

function defaultSchedule(usedDays: string[]): WaterSchedule {
  const available = DAY_NAMES.filter(d => !usedDays.includes(d));
  return {
    id: generateId(),
    startTime: '08:00',
    count: 8,
    intervalMinutes: 60,
    days: available.length > 0 ? [...available] : [],
  };
}

export default function WaterSettingsView() {
  const { state, addWaterSchedule } = useSnackFit();
  const [showNewForm, setShowNewForm] = useState(false);
  const [form, setForm] = useState<WaterSchedule>(defaultSchedule([]));
  const [dayError, setDayError] = useState('');

  const usedDays = state.waterSchedules.flatMap(s => s.days);

  const startNew = () => {
    setForm(defaultSchedule(usedDays));
    setDayError('');
    setShowNewForm(true);
  };

  const cancelNew = () => {
    setShowNewForm(false);
    setDayError('');
  };

  const toggleDay = (day: string) => {
    const days = form.days.includes(day)
      ? form.days.filter(d => d !== day)
      : [...form.days, day];
    setForm({ ...form, days });

    const overlap = state.waterSchedules.find(s => s.days.some(d => days.includes(d)));
    setDayError(overlap
      ? `"${overlap.id.slice(-6)}" already covers: ${overlap.days.map(d => DAY_SHORT[DAY_NAMES.indexOf(d)]).join(',')}`
      : '');
  };

  const handleSaveNew = () => {
    if (form.days.length === 0) return;
    if (dayError) return;
    addWaterSchedule(form);
    setShowNewForm(false);
  };

  const schedules = state.waterSchedules;

  return (
    <div className="water-settings-view">
      <div className="water-settings-header">
        <h2>💧 Water Tracking Schedules</h2>
        {!showNewForm && (
          <button className="water-btn water-btn-primary" onClick={startNew}>
            ➕ Add Schedule
          </button>
        )}
      </div>

      {schedules.length === 0 && !showNewForm && (
        <div className="empty-state" style={{ padding: '30px 20px' }}>
          <div className="emoji">💧</div>
          <p>No water tracking schedules yet.<br />Add one to get started!</p>
        </div>
      )}

      {/* Existing schedules */}
      {schedules.map(sched => (
        <EditableScheduleCard
          key={sched.id}
          schedule={sched}
          allSchedules={schedules}
          isGlobalEditMode={state.editMode}
        />
      ))}

      {/* New schedule form */}
      {showNewForm && (
        <div className="water-schedule-card editing">
          <WaterScheduleForm
            form={form}
            setForm={setForm}
            dayError={dayError}
            toggleDay={toggleDay}
            usedDays={usedDays}
            onSave={handleSaveNew}
            onCancel={cancelNew}
          />
        </div>
      )}
    </div>
  );
}

// ── Per-Schedule Editable Card ─────────────────────────────

function EditableScheduleCard({
  schedule,
  allSchedules,
  isGlobalEditMode,
}: {
  schedule: WaterSchedule;
  allSchedules: WaterSchedule[];
  isGlobalEditMode: boolean;
}) {
  const { updateWaterSchedule, deleteWaterSchedule } = useSnackFit();

  const usedDays = allSchedules
    .filter(s => s.id !== schedule.id)
    .flatMap(s => s.days);

  const setField = (field: keyof WaterSchedule, value: unknown) => {
    updateWaterSchedule({ ...schedule, [field]: value });
  };

  const toggleDay = (day: string) => {
    const days = schedule.days.includes(day)
      ? schedule.days.filter(d => d !== day)
      : [...schedule.days, day];
    updateWaterSchedule({ ...schedule, days });
  };

  const handleDelete = () => {
    if (confirm('Delete this water schedule?')) {
      deleteWaterSchedule(schedule.id);
    }
  };

  if (isGlobalEditMode) {
    return (
      <div className="water-schedule-card editing">
        <WaterScheduleForm
          form={schedule}
          setForm={(f) => updateWaterSchedule(f)}
          usedDays={usedDays}
          toggleDay={toggleDay}
          showActions={false}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
          <button className="water-btn water-btn-danger" onClick={handleDelete}>🗑️ Delete</button>
        </div>
      </div>
    );
  }

  return (
    <div className="water-schedule-card">
      <div className="water-schedule-summary">
        <div className="water-schedule-info">
          <strong>{schedule.startTime}</strong> · {schedule.count} cards · every {schedule.intervalMinutes}min
          <div className="water-schedule-days">
            {schedule.days.map(d => DAY_SHORT[DAY_NAMES.indexOf(d)]).join(', ')}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Inline Form Sub-Component ──────────────────────────────

function WaterScheduleForm({
  form, setForm, dayError, toggleDay, usedDays, onSave, onCancel, showActions = true,
}: {
  form: WaterSchedule;
  setForm: (f: WaterSchedule) => void;
  dayError?: string;
  toggleDay: (day: string) => void;
  usedDays: string[];
  onSave?: () => void;
  onCancel?: () => void;
  showActions?: boolean;
}) {
  // Preview cards
  const previewCards: string[] = [];
  if (form.startTime && form.count > 0 && form.intervalMinutes > 0) {
    const [sh, sm] = form.startTime.split(':').map(Number);
    let totalMin = sh * 60 + sm;
    for (let i = 0; i < form.count; i++) {
      const h = Math.floor(totalMin / 60) % 24;
      const m = totalMin % 60;
      previewCards.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      totalMin += form.intervalMinutes;
    }
  }

  return (
    <div className="water-form">
      <div className="water-form-row">
        <div className="water-form-group">
          <label>Start Time</label>
          <select
            className="water-select"
            value={form.startTime}
            onChange={(e) => setForm({ ...form, startTime: e.target.value })}
          >
            {HOUR_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="water-form-group">
          <label>Cards</label>
          <div className="water-options-row">
            {COUNT_OPTIONS.map(c => (
              <button
                key={c}
                className={`water-option-btn${form.count === c ? ' selected' : ''}`}
                onClick={() => setForm({ ...form, count: c })}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="water-form-group">
          <label>Interval</label>
          <div className="water-options-row">
            {INTERVAL_OPTIONS.map(o => (
              <button
                key={o.value}
                className={`water-option-btn${form.intervalMinutes === o.value ? ' selected' : ''}`}
                onClick={() => setForm({ ...form, intervalMinutes: o.value })}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="water-form-group">
        <label>Days</label>
        <div className="water-options-row">
          {DAY_NAMES.map(d => {
            const isUsed = usedDays.includes(d);
            const isSelected = form.days.includes(d);
            return (
              <button
                key={d}
                className={`water-option-btn${isSelected ? ' selected' : ''}${isUsed ? ' used' : ''}`}
                onClick={() => !isUsed && toggleDay(d)}
                disabled={isUsed}
                title={isUsed ? 'Already covered by another schedule' : undefined}
              >
                {DAY_SHORT[DAY_NAMES.indexOf(d)]}
              </button>
            );
          })}
        </div>
        {dayError && <span className="water-day-error">{dayError}</span>}
      </div>

      <div className="water-preview">
        <label>Preview</label>
        <div className="water-preview-cards">
          {previewCards.map(t => (
            <span key={t} className="water-preview-chip">{t}</span>
          ))}
        </div>
        <p className="water-preview-note">
          {previewCards.length} cards from {previewCards[0] || '--:--'} to {previewCards[previewCards.length - 1] || '--:--'}
        </p>
      </div>

      {showActions && (
        <div className="water-modal-actions">
          {onSave && <button className="water-btn water-btn-primary" onClick={onSave}>💾 Save</button>}
          {onCancel && <button className="water-btn water-btn-cancel" onClick={onCancel}>Cancel</button>}
        </div>
      )}
    </div>
  );
}
