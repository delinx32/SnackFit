import { useState, useRef, useEffect } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import ExerciseCard from '../components/ExerciseCard';
import WaterCard from '../components/WaterCard';
import { DAY_NAMES } from '../data/defaults';
import { getWeekNumber, todayKey } from '../utils/dates';
import { isExerciseComplete, isSetChecked, generateId } from '../utils/helpers';
import { isTaskDueToday, getTaskScheduleLabel } from './TaskListView';
import type { TodayExerciseItem, TodayWaterItem, TaskItem, TaskType } from '../types';

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const h = String(i).padStart(2, '0');
  return { value: `${h}:00`, label: `${i === 0 ? 12 : i > 12 ? i - 12 : i}:00 ${i < 12 ? 'AM' : 'PM'}` };
});

export default function TodayView() {
  const { state, toggleTaskComplete, toggleTaskListItem, addTaskListItem, addTask } = useSnackFit();
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickDesc, setQuickDesc] = useState('');
  const [quickTime, setQuickTime] = useState('09:00');
  const [quickTaskType, setQuickTaskType] = useState<TaskType>('item');
  const quickInputRef = useRef<HTMLInputElement | null>(null);

  // Focus and clear the quick-add input whenever the form opens
  useEffect(() => {
    if (showQuickAdd && quickInputRef.current) {
      const el = quickInputRef.current;
      // rAF + setTimeout to work around browser confirm() dialogs
      // (from Reset Daily Progress) that can disrupt focus state
      requestAnimationFrame(() => {
        setTimeout(() => {
          el.focus();
          // On mobile/WebKit, focus alone may not bring up the keyboard
          el.click();
        }, 0);
      });
    }
  }, [showQuickAdd]);

  const now = new Date();
  const dayName = DAY_NAMES[now.getDay()];
  const week = getWeekNumber(now);
  const dateKey = todayKey();

  // Group workouts by day signature
  const groups: Record<string, string[]> = {};
  for (const wk of Object.keys(state.config)) {
    const days = state.workoutDays[wk] || [];
    if (!days.includes(dayName)) continue;
    const sig = [...days].sort().join(',');
    if (!groups[sig]) groups[sig] = [];
    groups[sig].push(wk);
  }

  // For each group, select the applicable workout(s)
  const selected = [];
  for (const [sig, workouts] of Object.entries(groups)) {
    if (workouts.length === 1) {
      selected.push(workouts[0]);
    } else {
      const sorted = [...workouts].sort();
      const lastCompleted = state.lastCompletedByDay[dayName];
      let offset = 0;
      if (lastCompleted && sorted.includes(lastCompleted)) {
        offset = (sorted.indexOf(lastCompleted) + 1) % sorted.length;
      }
      const idx = (week + offset) % sorted.length;
      selected.push(sorted[idx]);
    }
  }

  // Collect all exercises with their workout key, sorted by minimum set time
  const items: TodayExerciseItem[] = [];
  for (const wk of selected) {
    const exercises = state.config[wk] || [];
    for (const ex of exercises) {
      const times = state.setTargetTimes[ex.id] || ['08:00'];
      const incompleteTimes = times.filter((_, setIdx) => !isSetChecked(ex.id, setIdx, state.checkedSets));
      const relevantTimes = incompleteTimes.length > 0 ? incompleteTimes : times;
      const minTime = relevantTimes.reduce((a, b) => a < b ? a : b, '23:59');
      items.push({ exercise: ex, workoutKey: wk, minTime });
    }
  }
  items.sort((a, b) => a.minTime.localeCompare(b.minTime));

  // Filter out fully completed exercises
  const incompleteItems = items.filter(({ exercise: ex }) => !isExerciseComplete(ex, state.checkedSets));

  // Generate water cards from schedules matching today
  const waterItems: TodayWaterItem[] = [];
  for (const sched of state.waterSchedules) {
    if (!sched.days.includes(dayName)) continue;
    const { startTime, count, intervalMinutes } = sched;
    const [sh, sm] = startTime.split(':').map(Number);
    let totalMin = sh * 60 + sm;
    for (let i = 0; i < count; i++) {
      const h = Math.floor(totalMin / 60) % 24;
      const m = totalMin % 60;
      waterItems.push({
        scheduleId: sched.id,
        index: i,
        time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
      });
      totalMin += intervalMinutes;
    }
  }

  // Filter out completed water cards
  const incompleteWaterItems = waterItems.filter(
    (w) => !(state.waterChecked[dateKey] && state.waterChecked[dateKey][w.scheduleId] && state.waterChecked[dateKey][w.scheduleId][w.index])
  );

  // Collect tasks due today (not yet fully checked complete)
  const todayTasks = state.tasks.filter(task => {
    if (!isTaskDueToday(task, dateKey)) return false;
    const checkVal = state.taskChecked[dateKey] && state.taskChecked[dateKey][task.id];
    if (!checkVal) return true;

    // For 'list' tasks: the checkVal object only contains keys that have been
    // toggled, so cross-reference against task.items to know if ALL are done.
    if (task.taskType === 'list' && task.items && task.items.length > 0) {
      const itemStates = typeof checkVal === 'object' && checkVal !== null ? checkVal : {};
      return !task.items.every(item => itemStates[item.id] === true);
    }

    // For 'item' tasks: boolean true → skip
    return false;
  });

  // Merge and sort by time
  type MergedItem =
    | { kind: 'exercise'; item: TodayExerciseItem; time: string }
    | { kind: 'water'; item: TodayWaterItem; time: string }
    | { kind: 'task'; item: TaskItem; time: string };

  const merged: MergedItem[] = [
    ...incompleteItems.map((item) => ({ kind: 'exercise' as const, item, time: item.minTime })),
    ...incompleteWaterItems.map((item) => ({ kind: 'water' as const, item, time: item.time })),
    ...todayTasks.map((task) => ({ kind: 'task' as const, item: task, time: task.dueTime })),
  ];
  merged.sort((a, b) => a.time.localeCompare(b.time));

  const totalItems = items.length + waterItems.length + todayTasks.length;
  const allComplete = merged.length === 0;

  const handleQuickAdd = () => {
    const desc = quickDesc.trim();
    if (!desc) return;
    const newTask: TaskItem = {
      id: generateId(),
      taskType: quickTaskType,
      description: desc,
      interval: 'once',
      dueTime: quickTime,
      targetDate: dateKey,
      repeating: false,
      createdAt: dateKey,
      items: quickTaskType === 'list' ? [] : undefined,
    };
    addTask(newTask);
    setQuickDesc('');
    setQuickTime('09:00');
    setQuickTaskType('item');
    setShowQuickAdd(false);
  };

  if (totalItems === 0) {
    return (
      <div className="exercise-list">
        <div className="empty-state">
          <div className="emoji">🎉</div>
          <p>No workouts, water reminders, or tasks scheduled for today.<br />Enjoy your rest day!</p>
        </div>
        <QuickAddSection
          showQuickAdd={showQuickAdd}
          quickDesc={quickDesc}
          quickTime={quickTime}
          quickTaskType={quickTaskType}
          quickInputRef={quickInputRef}
          onDescChange={setQuickDesc}
          onTimeChange={setQuickTime}
          onTypeChange={setQuickTaskType}
          onAdd={handleQuickAdd}
          onShowForm={() => setShowQuickAdd(true)}
          onCancel={() => setShowQuickAdd(false)}
        />
      </div>
    );
  }

  if (allComplete) {
    return (
      <div className="exercise-list">
        <div className="empty-state">
          <div className="emoji">🏆</div>
          <p>All done for today!<br />Great work!</p>
        </div>
        <QuickAddSection
          showQuickAdd={showQuickAdd}
          quickDesc={quickDesc}
          quickTime={quickTime}
          quickTaskType={quickTaskType}
          quickInputRef={quickInputRef}
          onDescChange={setQuickDesc}
          onTimeChange={setQuickTime}
          onTypeChange={setQuickTaskType}
          onAdd={handleQuickAdd}
          onShowForm={() => setShowQuickAdd(true)}
          onCancel={() => setShowQuickAdd(false)}
        />
      </div>
    );
  }

  return (
    <div className="exercise-list">
      {merged.map((m, idx) => {
        if (m.kind === 'water') {
          return (
            <WaterCard key={`water-${m.item.scheduleId}-${m.item.index}`} scheduleId={m.item.scheduleId} index={m.item.index} time={m.item.time} />
          );
        }
        if (m.kind === 'task') {
          const task = m.item;
          const rawVal = state.taskChecked[dateKey] && state.taskChecked[dateKey][task.id];

          const isList = task.taskType === 'list';
          const listItems = task.items || [];
          const hasItems = listItems.length > 0;

          // For 'list' tasks, the checked state is an object { [itemId]: boolean }
          const itemStates: { [itemId: string]: boolean } =
            isList && typeof rawVal === 'object' && rawVal !== null ? rawVal : {};
          const allListItemsChecked = isList && hasItems
            ? listItems.every(item => itemStates[item.id] === true)
            : false;

          // For 'item' tasks, the checked state is a boolean
          const isChecked = !isList && rawVal === true;

          return (
            <TaskTodayCard
              key={`task-${task.id}`}
              task={task}
              isChecked={isChecked}
              isList={isList}
              listItems={listItems}
              itemStates={itemStates}
              allListItemsChecked={allListItemsChecked}
              dateKey={dateKey}
              onToggleComplete={() => toggleTaskComplete(task.id)}
              onToggleListItem={(itemId) => toggleTaskListItem(task.id, itemId)}
              onAddListItem={(text) => addTaskListItem(task.id, text)}
            />
          );
        }
        const { exercise: ex, workoutKey: wk } = m.item;
        return (
          <ExerciseCard
            key={`${wk}-${ex.id}`}
            exercise={ex}
            workoutKey={wk}
            index={idx}
            isFirst={false}
            isLast={false}
            isTodayView={true}
          />
        );
      })}

      {/* Quick Add Task section */}
      <QuickAddSection
        showQuickAdd={showQuickAdd}
        quickDesc={quickDesc}
        quickTime={quickTime}
        quickTaskType={quickTaskType}
        quickInputRef={quickInputRef}
        onDescChange={setQuickDesc}
        onTimeChange={setQuickTime}
        onTypeChange={setQuickTaskType}
        onAdd={handleQuickAdd}
        onShowForm={() => setShowQuickAdd(true)}
        onCancel={() => setShowQuickAdd(false)}
      />
    </div>
  );
}

// ── Task Today Card (handles both 'item' and 'list' types) ──

function TaskTodayCard({
  task,
  isChecked,
  isList,
  listItems,
  itemStates,
  allListItemsChecked,
  dateKey,
  onToggleComplete,
  onToggleListItem,
  onAddListItem,
}: {
  task: TaskItem;
  isChecked: boolean;
  isList: boolean;
  listItems: TaskItem['items'];
  itemStates: { [itemId: string]: boolean };
  allListItemsChecked: boolean;
  dateKey: string;
  onToggleComplete: () => void;
  onToggleListItem: (itemId: string) => void;
  onAddListItem: (text: string) => void;
}) {
  const [addingItem, setAddingItem] = useState(false);
  const [newItemText, setNewItemText] = useState('');
  const addInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddItem = () => {
    const text = newItemText.trim();
    if (!text) return;
    onAddListItem(text);
    setNewItemText('');
    setAddingItem(false);
  };

  const startAdding = () => {
    setAddingItem(true);
    setNewItemText('');
    // Focus the input after render
    requestAnimationFrame(() => {
      setTimeout(() => addInputRef.current?.focus(), 0);
    });
  };

  const cardClass = `task-today-card${(isChecked || allListItemsChecked) ? ' checked' : ''}${isList ? ' task-list-card' : ''}`;

  return (
    <div className={cardClass}>
      <div className="task-today-info">
        <span className="task-today-desc">
          {isList ? '📋 ' : ''}{task.description}
        </span>
        <span className="task-today-meta">
          {isList ? '📋 Checklist' : task.repeating ? '🔄' : '1️⃣'} {getTaskScheduleLabel(task)} · ⏰ {task.dueTime}
        </span>

        {/* Sub-items for list tasks */}
        {isList && (listItems && listItems.length > 0) && (
          <div className="task-today-subitems">
            {listItems.map(item => {
              const itemChecked = itemStates[item.id] === true;
              return (
                <label key={item.id} className={`task-subitem-label${itemChecked ? ' checked' : ''}`}>
                  <button
                    className={`task-check-btn task-check-btn-sm${itemChecked ? ' done' : ''}`}
                    onClick={() => onToggleListItem(item.id)}
                    title={itemChecked ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {itemChecked ? '✅' : '⬜'}
                  </button>
                  <span>{item.text}</span>
                </label>
              );
            })}
          </div>
        )}

        {/* Inline add-item for list tasks */}
        {isList && (
          <div className="task-today-add-item">
            {addingItem ? (
              <div className="task-add-item-form">
                <input
                  ref={addInputRef}
                  type="text"
                  value={newItemText}
                  onChange={(e) => setNewItemText(e.target.value)}
                  placeholder="Add item..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddItem();
                    if (e.key === 'Escape') { setAddingItem(false); setNewItemText(''); }
                  }}
                />
                <button className="task-btn task-btn-primary" onClick={handleAddItem} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                  Add
                </button>
                <button className="task-btn" onClick={() => { setAddingItem(false); setNewItemText(''); }} style={{ padding: '4px 8px', fontSize: '0.7rem' }}>
                  ✕
                </button>
              </div>
            ) : (
              <button className="task-add-item-btn" onClick={startAdding}>
                ➕ Add item
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main checkbox (only for 'item' tasks) */}
      {!isList && (
        <button
          className={`task-check-btn${isChecked ? ' done' : ''}`}
          onClick={onToggleComplete}
          title={isChecked ? 'Mark incomplete' : 'Mark complete'}
        >
          {isChecked ? '✅' : '⬜'}
        </button>
      )}
    </div>
  );
}

// ── Quick Add Section (shared across all Today states) ──────

function QuickAddSection({
  showQuickAdd,
  quickDesc,
  quickTime,
  quickTaskType,
  quickInputRef,
  onDescChange,
  onTimeChange,
  onTypeChange,
  onAdd,
  onShowForm,
  onCancel,
}: {
  showQuickAdd: boolean;
  quickDesc: string;
  quickTime: string;
  quickTaskType: TaskType;
  quickInputRef: React.RefObject<HTMLInputElement | null>;
  onDescChange: (v: string) => void;
  onTimeChange: (v: string) => void;
  onTypeChange: (v: TaskType) => void;
  onAdd: () => void;
  onShowForm: () => void;
  onCancel: () => void;
}) {
  return (
    <>
      <div className="quick-add-form" style={{ display: showQuickAdd ? 'flex' : 'none' }}>
        <div className="form-group">
          <input
            ref={quickInputRef}
            type="text"
            value={quickDesc}
            onChange={(e) => onDescChange(e.target.value)}
            placeholder="What do you need to do?"
            onKeyDown={(e) => { if (e.key === 'Enter') onAdd(); if (e.key === 'Escape') onCancel(); }}
          />
        </div>
        <div className="form-row" style={{ alignItems: 'center' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <div className="interval-tabs">
              {(['item', 'list'] as TaskType[]).map(tt => (
                <button
                  key={tt}
                  type="button"
                  className={`interval-tab${quickTaskType === tt ? ' active' : ''}`}
                  onClick={() => onTypeChange(tt)}
                >
                  {tt === 'item' ? '✅ Single' : '📋 Checklist'}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group" style={{ flex: 1 }}>
            <select value={quickTime} onChange={(e) => onTimeChange(e.target.value)}>
              {HOUR_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <button className="task-btn task-btn-primary" onClick={onAdd}>Add</button>
          <button className="task-btn" onClick={onCancel}>Cancel</button>
        </div>
      </div>
      <div className="quick-add-row" style={{ display: showQuickAdd ? 'none' : 'flex' }}>
        <button className="task-btn task-btn-primary" onClick={onShowForm}>
          📝 Quick Add Task
        </button>
      </div>
    </>
  );
}
