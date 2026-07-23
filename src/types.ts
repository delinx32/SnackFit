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
  workoutHistory: HistoryEntry[];
  lastCompressMonth: string;
}

// ── Stored Data (localStorage) ─────────────────────────────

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
  version?: number;
  lowWeight?: number;
  highWeight?: number;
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

// ── Today Exercise Item ────────────────────────────────────

export interface TodayExerciseItem {
  exercise: Exercise;
  workoutKey: string;
  minTime: string;
}
