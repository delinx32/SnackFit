import { useState } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import { generateId } from '../utils/helpers';
import { todayKey } from '../utils/dates';
import { DAY_NAMES, DAY_SHORT } from '../data/defaults';
import type { TaskItem, TaskInterval, TaskType } from '../types';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const h = String(i).padStart(2, '0');
  return { value: `${h}:00`, label: `${i === 0 ? 12 : i > 12 ? i - 12 : i}:00 ${i < 12 ? 'AM' : 'PM'}` };
});

// ── Helper: is a task due today? ────────────────────────────

export function isTaskDueToday(task: TaskItem, dateKey: string): boolean {
  // Non-repeating tasks that have been completed never show again
  if (!task.repeating && task.completedDate) return false;

  const d = new Date(dateKey + 'T00:00:00');
  const dayName = DAY_NAMES[d.getDay()];
  const dayOfMonth = d.getDate();
  const month = d.getMonth(); // 0-11

  switch (task.interval) {
    case 'weekly':
      return (task.days || []).includes(dayName);
    case 'monthly':
      return task.dayOfMonth === dayOfMonth;
    case 'yearly':
      return task.monthDay?.month === month && task.monthDay?.day === dayOfMonth;
    case 'once':
      return task.targetDate === dateKey;
    default:
      return false;
  }
}

// ── Helper: human-readable schedule description ──────────────

export function getTaskScheduleLabel(task: TaskItem): string {
  switch (task.interval) {
    case 'weekly':
      return (task.days || []).map(d => DAY_SHORT[DAY_NAMES.indexOf(d)]).join(', ');
    case 'monthly':
      return `Day ${task.dayOfMonth}`;
    case 'yearly':
      if (task.monthDay) {
        return `${MONTH_SHORT[task.monthDay.month]} ${task.monthDay.day}`;
      }
      return '';
    case 'once':
      return task.targetDate || 'Today';
    default:
      return '';
  }
}

// ── Main Component ───────────────────────────────────────────

export default function TaskListView() {
  const { state, addTask, updateTask, deleteTask } = useSnackFit();
  const [showNewForm, setShowNewForm] = useState(false);
  const [form, setForm] = useState<TaskItem>(emptyTaskForm());

  function emptyTaskForm(): TaskItem {
    return {
      id: '',
      taskType: 'item',
      description: '',
      interval: 'weekly',
      dueTime: '09:00',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      repeating: true,
      createdAt: todayKey(),
      items: [],
    };
  }

  const startNew = () => {
    setForm({ ...emptyTaskForm(), id: generateId(), createdAt: todayKey() });
    setShowNewForm(true);
  };

  const startNewChecklist = () => {
    setForm({
      ...emptyTaskForm(),
      id: generateId(),
      taskType: 'list',
      items: [],
      createdAt: todayKey(),
    });
    setShowNewForm(true);
  };

  const cancelNew = () => {
    setShowNewForm(false);
  };

  const handleSaveNew = () => {
    if (!form.description.trim()) return;
    addTask({ ...form, description: form.description.trim() });
    setShowNewForm(false);
  };

  const tasks = state.tasks;

  // Separate repeating and one-time tasks
  const repeatingTasks = tasks.filter(t => t.repeating && !t.completedDate);
  const oneTimeTasks = tasks.filter(t => !t.repeating && !t.completedDate);
  const completedTasks = tasks.filter(t => !t.repeating && t.completedDate);

  return (
    <div className="task-list-view">
      <div className="task-list-header">
        <h2>📋 Task Lists</h2>
        {!showNewForm && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button className="task-btn task-btn-primary" onClick={startNew}>
              ➕ New Task
            </button>
            <button className="task-btn task-btn-secondary" onClick={startNewChecklist}>
              📋 New Checklist
            </button>
          </div>
        )}
      </div>

      {tasks.length === 0 && !showNewForm && (
        <div className="empty-state" style={{ padding: '30px 20px' }}>
          <div className="emoji">📋</div>
          <p>No tasks yet.<br />Create a task list to get started!</p>
        </div>
      )}

      {/* Repeating tasks */}
      {repeatingTasks.length > 0 && (
        <div className="task-section">
          <h3 className="task-section-title">🔄 Repeating Tasks</h3>
          {repeatingTasks.map(task => (
            <EditableTaskCard
              key={task.id}
              task={task}
              onUpdate={updateTask}
              onDelete={deleteTask}
              isGlobalEditMode={state.editMode}
            />
          ))}
        </div>
      )}

      {/* One-time tasks */}
      {oneTimeTasks.length > 0 && (
        <div className="task-section">
          <h3 className="task-section-title">1️⃣ One-Time Tasks</h3>
          {oneTimeTasks.map(task => (
            <EditableTaskCard
              key={task.id}
              task={task}
              onUpdate={updateTask}
              onDelete={deleteTask}
              isGlobalEditMode={state.editMode}
            />
          ))}
        </div>
      )}

      {/* Completed one-time tasks */}
      {completedTasks.length > 0 && (
        <div className="task-section">
          <h3 className="task-section-title">✅ Completed</h3>
          {completedTasks.map(task => (
            <EditableTaskCard
              key={task.id}
              task={task}
              onUpdate={updateTask}
              onDelete={deleteTask}
              isGlobalEditMode={state.editMode}
            />
          ))}
        </div>
      )}

      {/* New task form */}
      {showNewForm && (
        <div className="task-card editing">
          <TaskForm
            form={form}
            setForm={setForm}
            onSave={handleSaveNew}
            onCancel={cancelNew}
          />
        </div>
      )}
    </div>
  );
}

// ── Editable Task Card ───────────────────────────────────────

function EditableTaskCard({
  task,
  onUpdate,
  onDelete,
  isGlobalEditMode,
}: {
  task: TaskItem;
  onUpdate: (t: TaskItem) => void;
  onDelete: (id: string) => void;
  isGlobalEditMode: boolean;
}) {
  const handleDelete = () => {
    if (confirm('Delete this task?')) {
      onDelete(task.id);
    }
  };

  const handleReactivate = () => {
    onUpdate({ ...task, completedDate: undefined });
  };

  if (isGlobalEditMode) {
    return (
      <div className="task-card editing">
        <TaskForm
          form={task}
          setForm={onUpdate}
          showActions={false}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px', gap: '8px' }}>
          {task.completedDate && (
            <button className="task-btn task-btn-secondary" onClick={handleReactivate}>
              🔄 Reactivate
            </button>
          )}
          <button className="task-btn task-btn-danger" onClick={handleDelete}>🗑️ Delete</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`task-card${task.completedDate ? ' completed' : ''}`}>
      <div className="task-card-summary">
        <div className="task-card-info">
          <strong>{task.description}</strong>
          <div className="task-card-meta">
            <span className="task-badge">{task.taskType === 'list' ? '📋' : task.repeating ? '🔄' : '1️⃣'} {task.taskType === 'list' ? 'Checklist' : task.repeating ? 'Repeating' : 'One-time'}</span>
            <span className="task-badge">{task.interval}</span>
            <span className="task-badge">⏰ {task.dueTime}</span>
            <span className="task-badge">{getTaskScheduleLabel(task)}</span>
            {task.completedDate && <span className="task-badge completed-badge">✅ Done {task.completedDate}</span>}
          </div>
          {task.taskType === 'list' && task.items && task.items.length > 0 && (
            <ul className="task-list-items-preview">
              {task.items.map(item => (
                <li key={item.id}>{item.text}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Task Form ─────────────────────────────────────────────────

function TaskForm({
  form,
  setForm,
  onSave,
  onCancel,
  showActions = true,
}: {
  form: TaskItem;
  setForm: (f: TaskItem) => void;
  onSave?: () => void;
  onCancel?: () => void;
  showActions?: boolean;
}) {
  const setField = <K extends keyof TaskItem>(field: K, value: TaskItem[K]) => {
    setForm({ ...form, [field]: value });
  };

  const toggleDay = (day: string) => {
    const days = form.days || [];
    const newDays = days.includes(day) ? days.filter(d => d !== day) : [...days, day];
    setField('days', newDays);
  };

  // Generate day-of-month options (1-31)
  const dayOptions = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <div className="task-form">
      <div className="form-group">
        <label>Description</label>
        <input
          type="text"
          value={form.description}
          onChange={(e) => setField('description', e.target.value)}
          placeholder="e.g., Mom's birthday, Dance recital, Team standup"
          autoFocus
        />
      </div>

      <div className="form-row">
        <div className="form-group" style={{ flex: 1 }}>
          <label>Task Type</label>
          <div className="interval-tabs">
            {(['item', 'list'] as TaskType[]).map(tt => (
              <button
                key={tt}
                type="button"
                className={`interval-tab${form.taskType === tt ? ' active' : ''}`}
                onClick={() => {
                  const updates: Partial<TaskItem> = { taskType: tt };
                  if (tt === 'list' && !form.items) updates.items = [];
                  setForm({ ...form, ...updates } as TaskItem);
                }}
              >
                {tt === 'item' ? '✅ Single' : '📋 Checklist'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group" style={{ flex: 1 }}>
          <label>Due Time</label>
          <select
            value={form.dueTime}
            onChange={(e) => setField('dueTime', e.target.value)}
          >
            {HOUR_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="form-group" style={{ flex: 1 }}>
          <label>Repeating</label>
          <select
            value={form.repeating ? 'yes' : 'no'}
            onChange={(e) => setField('repeating', e.target.value === 'yes')}
          >
            <option value="yes">🔄 Repeats</option>
            <option value="no">1️⃣ One-time</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label>Interval</label>
        <div className="interval-tabs">
          {(['weekly', 'monthly', 'yearly'] as TaskInterval[]).map(iv => (
            <button
              key={iv}
              type="button"
              className={`interval-tab${form.interval === iv ? ' active' : ''}`}
              onClick={() => {
                const updates: Partial<TaskItem> = { interval: iv };
                if (iv === 'weekly') updates.days = form.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
                if (iv === 'monthly') updates.dayOfMonth = form.dayOfMonth || 1;
                if (iv === 'yearly') updates.monthDay = form.monthDay || { month: 0, day: 1 };
                setForm({ ...form, ...updates } as TaskItem);
              }}
            >
              {iv === 'weekly' ? '📅 Weekly' : iv === 'monthly' ? '📆 Monthly' : '🗓️ Yearly'}
            </button>
          ))}
        </div>
      </div>

      {/* Weekly: day picker */}
      {form.interval === 'weekly' && (
        <div className="form-group">
          <label>Days</label>
          <div className="day-chips">
            {DAY_NAMES.map((d, i) => {
              const active = (form.days || []).includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  className={`day-chip${active ? ' active' : ''}`}
                  onClick={() => toggleDay(d)}
                >
                  {DAY_SHORT[i]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Monthly: day of month picker */}
      {form.interval === 'monthly' && (
        <div className="form-group">
          <label>Day of Month</label>
          <select
            value={form.dayOfMonth || 1}
            onChange={(e) => setField('dayOfMonth', parseInt(e.target.value, 10))}
          >
            {dayOptions.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      )}

      {/* Yearly: month + day picker */}
      {form.interval === 'yearly' && (
        <div className="form-row">
          <div className="form-group" style={{ flex: 2 }}>
            <label>Month</label>
            <select
              value={form.monthDay?.month ?? 0}
              onChange={(e) => setField('monthDay', { ...(form.monthDay || { month: 0, day: 1 }), month: parseInt(e.target.value, 10) })}
            >
              {MONTH_NAMES.map((m, i) => (
                <option key={i} value={i}>{m}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Day</label>
            <select
              value={form.monthDay?.day ?? 1}
              onChange={(e) => setField('monthDay', { ...(form.monthDay || { month: 0, day: 1 }), day: parseInt(e.target.value, 10) })}
            >
              {dayOptions.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* List items editor (only for 'list' task type) */}
      {form.taskType === 'list' && (
        <div className="form-group">
          <label>Items</label>
          <div className="task-list-items-editor">
            {(form.items || []).map((item, idx) => (
              <div key={item.id} className="task-list-item-row">
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => {
                    const items = [...(form.items || [])];
                    items[idx] = { ...items[idx], text: e.target.value };
                    setField('items', items);
                  }}
                  placeholder={`Item ${idx + 1}`}
                />
                <button
                  type="button"
                  className="task-btn task-btn-danger"
                  onClick={() => {
                    const items = (form.items || []).filter((_, i) => i !== idx);
                    setField('items', items);
                  }}
                  style={{ padding: '4px 8px', fontSize: '0.7rem', minWidth: '28px' }}
                  title="Remove item"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              className="task-btn task-btn-secondary"
              onClick={() => {
                const items = [...(form.items || []), { id: generateId(), text: '' }];
                setField('items', items);
              }}
              style={{ marginTop: '6px' }}
            >
              ➕ Add Item
            </button>
          </div>
        </div>
      )}

      {showActions && onSave && (
        <div className="form-row" style={{ marginTop: '12px' }}>
          <button className="task-btn task-btn-primary" onClick={onSave}>💾 Save Task</button>
          <button className="task-btn" onClick={onCancel}>Cancel</button>
        </div>
      )}
    </div>
  );
}
