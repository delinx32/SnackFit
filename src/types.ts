// ── Exercise & Workout Types ───────────────────────────────

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  target: string;
  trackType: TrackType;
  desc: string;
  doubleSlot?: boolean;
  defaultTarget?: number;
}

export type TrackType = 'weight' | 'number' | 'kilometers' | 'miles' | 'minutes' | 'seconds';

export type WeightMode = 'low' | 'high' | 'custom';

export interface WeightPref {
  mode: WeightMode;
  customValue?: number;
}

export interface WorkoutState {
  currentReps: number;
  lowWeight: number;
  highWeight: number;
  repsMin: number;
  repsMax: number;
  repsIncrement: number;
  weightIncrement: number;
}

export interface WorkoutConfig {
  [workoutKey: string]: Exercise[];
}

export interface WorkoutStateMap {
  [workoutKey: string]: WorkoutState;
}

export interface WorkoutDaysMap {
  [workoutKey: string]: string[];
}

export interface WorkoutIconsMap {
  [workoutKey: string]: string;
}

export interface ExerciseWeightPrefs {
  [exId: string]: WeightPref;
}

export interface CheckedSets {
  [exId: string]: { [setIdx: number]: boolean };
}

export interface SetTargetTimes {
  [exId: string]: string[];
}

export interface LastCompletedByDay {
  [dayName: string]: string;
}

// ── History Types ──────────────────────────────────────────

export interface ExerciseDetail {
  exId: string;
  name: string;
  setsCompleted: number;
  setsTotal: number;
}

export interface WorkoutSession {
  workoutKey: string;
  reps?: number;
  lowWeight?: number;
  highWeight?: number;
  setsCompleted: number;
  setsTotal: number;
  exerciseDetails?: ExerciseDetail[];
  completions?: number;
  endReps?: number;
  endLowWeight?: number;
  endHighWeight?: number;
  totalSetsCompleted?: number;
  avgSetsPerSession?: number;
}

export type HistoryGranularity = 'daily' | 'weekly' | 'monthly';

export interface HistoryEntry {
  granularity: HistoryGranularity;
  id: string;
  date?: string;
  isoWeek?: string;
  month?: string;
  weekStart?: string;
  weekEnd?: string;
  lastUpdatedAt?: string;
  workoutSessions: WorkoutSession[];
}

// ── App State ──────────────────────────────────────────────

export interface AppState {
  config: WorkoutConfig;
  workoutState: WorkoutStateMap;
  workoutDays: WorkoutDaysMap;
  exerciseWeightPrefs: ExerciseWeightPrefs;
  setTargetTimes: SetTargetTimes;
  checkedSets: CheckedSets;
  lastCompletedByDay: LastCompletedByDay;
  activeWorkout: string;
  theme: 'dark' | 'light';
  progressDate: string;
  editMode: boolean;
  workoutIcons: WorkoutIconsMap;
  workoutHistory: HistoryEntry[];
  lastCompressMonth: string;
  waterSchedules: WaterSchedule[];
  waterChecked: WaterCheckedState;
  tasks: TaskItem[];
  taskChecked: TaskCheckedState;
}

// ── Stored Data (localStorage legacy / Supabase) ──────────

export interface StoredData {
  config?: WorkoutConfig;
  workoutState?: WorkoutStateMap;
  workoutDays?: WorkoutDaysMap;
  exerciseWeightPrefs?: ExerciseWeightPrefs;
  setTargetTimes?: SetTargetTimes;
  lastCompletedByDay?: LastCompletedByDay;
  checkedSets?: CheckedSets;
  activeWorkout?: string;
  theme?: 'dark' | 'light';
  progressDate?: string;
  workoutHistory?: HistoryEntry[];
  lastCompressMonth?: string;
  workoutIcons?: WorkoutIconsMap;
  waterSchedules?: WaterSchedule[];
  waterChecked?: WaterCheckedState;
  tasks?: TaskItem[];
  taskChecked?: TaskCheckedState;
  version?: number;
  lowWeight?: number;
  highWeight?: number;
}

// ── Supabase Row Types ─────────────────────────────────────

export type ItemType = 'workout' | 'water' | 'single' | 'list';

export interface ItemRow {
  id: string;
  device_id: string;
  user_id?: string;
  type: ItemType;
  label: string;
  icon: string;
  schedule: Record<string, unknown>;
  recurring: boolean;
  data: Record<string, unknown>;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ItemCompletionRow {
  id: string;
  device_id: string;
  user_id?: string;
  item_id: string;
  date: string;
  completion_data: Record<string, unknown>;
  created_at: string;
}

export interface ProfileRow {
  id: string;
  device_id: string;
  user_id?: string;
  theme: string;
  active_view: string;
  progress_date: string;
  last_compress_month: string;
  workout_history: unknown;
  updated_at: string;
}

// ── Time Option ────────────────────────────────────────────

export interface TimeOption {
  value: string;
  label: string;
}

// ── Chart Types ────────────────────────────────────────────

export interface WeightPoint {
  date: string;
  weight: number;
}

export interface WeeklyData {
  labels: string[];
  values: number[];
}

export interface WeightProgression {
  [workoutKey: string]: WeightPoint[];
}

// ── Water Tracking ────────────────────────────────────────

export interface WaterSchedule {
  id: string;
  startTime: string;       // e.g. "08:00"
  count: number;           // number of cards
  intervalMinutes: number; // minutes between cards, e.g. 60
  days: string[];          // e.g. ['Mon','Tue','Wed','Thu','Fri']
}

export interface WaterCheckedState {
  [dateKey: string]: {     // e.g. "2026-07-23"
    [scheduleId: string]: {
      [cardIdx: number]: boolean;
    };
  };
}

// ── Today Exercise Item ────────────────────────────────────

export interface TodayExerciseItem {
  exercise: Exercise;
  workoutKey: string;
  minTime: string;
}

export interface TodayWaterItem {
  scheduleId: string;
  index: number;
  time: string;
}

// ── Task Tracking ──────────────────────────────────────────

export type TaskInterval = 'weekly' | 'monthly' | 'yearly' | 'once';

export type TaskType = 'item' | 'list';

export interface TaskSubItem {
  id: string;
  text: string;
}

export interface TaskItem {
  id: string;
  taskType: TaskType;        // 'item' = single checkbox, 'list' = sub-items with individual checkboxes
  description: string;
  interval: TaskInterval;
  dueTime: string;           // e.g. "09:00"
  days?: string[];           // weekly: ['Mon','Wed','Fri']
  dayOfMonth?: number;       // monthly: 1-31
  monthDay?: { month: number; day: number };  // yearly: month 0-11, day 1-31
  targetDate?: string;       // once: "YYYY-MM-DD"
  repeating: boolean;
  completedDate?: string;    // set when a non-repeating task is completed permanently
  createdAt: string;
  items?: TaskSubItem[];     // sub-items for 'list' task type
}

/** Per-task check state: `true` for 'item' tasks, `{ [itemId]: boolean }` for 'list' tasks. */
export type TaskCheckValue = boolean | { [itemId: string]: boolean };

export interface TaskCheckedState {
  [dateKey: string]: {
    [taskId: string]: TaskCheckValue;
  };
}

export interface TodayTaskItem {
  task: TaskItem;
  time: string;
}
