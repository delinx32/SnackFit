// ── Default Workout Config ──────────────────────────────────
export const DEFAULT_CONFIG = {
  WorkoutA: [
    { id: 'a1', name: 'Dumbbell Bench Press',     sets: 3, target: '12-15',    trackType: 'weight', desc: 'Flat Bench' },
    { id: 'a2', name: 'One-Arm Dumbbell Row',      sets: 3, target: '12-15',    trackType: 'weight', desc: 'Use Bench for support' },
    { id: 'a3', name: 'Dumbbell Pec Flys',         sets: 3, target: '12-15',    trackType: 'weight', desc: 'Wide stretch' },
    { id: 'a4', name: 'Dumbbell Bicep Curls',      sets: 3, target: '12-15',    trackType: 'weight', desc: 'Palms up' },
    { id: 'a5', name: 'Tricep Extensions',         sets: 3, target: '12-15',    trackType: 'weight', desc: 'Overhead' },
    { id: 'a6', name: 'Upright Rows',              sets: 3, target: '12-15',    trackType: 'weight', desc: 'Keep weights close to body' },
  ],
  WorkoutB: [
    { id: 'b1', name: 'Dumbbell Squat Press',      sets: 3, target: '12-15',    trackType: 'weight', doubleSlot: true, desc: 'Full squat press – counts as 2 exercise slots' },
    { id: 'b2', name: 'Incline Dumbbell Press',    sets: 3, target: '12-15',    trackType: 'weight', desc: 'Upper chest focus' },
    { id: 'b3', name: 'Rear Delt Flys',            sets: 3, target: '12-15',    trackType: 'weight', desc: 'Bent over, slow tempo' },
    { id: 'b4', name: 'Dumbbell Pullovers',        sets: 3, target: '12-15',    trackType: 'weight', desc: 'Lie flat, pull overhead' },
    { id: 'b5', name: 'Hammer Curls',              sets: 3, target: '12-15',    trackType: 'weight', desc: 'Neutral grip' },
  ],
  WorkoutC: [
    { id: 'c1', name: 'Back Extensions',           sets: 3, target: '15',       trackType: 'weight', desc: 'Roman Chair' },
    { id: 'c2', name: 'Side Crunches',             sets: 3, target: '12/side',  trackType: 'weight', desc: 'Roman Chair side-lie' },
    { id: 'c3', name: 'Weighted Dead Bugs',        sets: 3, target: '10/side',  trackType: 'weight', desc: 'Back flat on floor' },
    { id: 'c4', name: 'Dumbbell Side Bends',       sets: 3, target: '15/side',  trackType: 'weight', desc: 'Standing' },
    { id: 'c5', name: 'Band Pallof Press',         sets: 3, target: '12/side',  trackType: 'weight', desc: 'Anti-rotation hold' },
  ],
};

// ── Default Workout State ──────────────────────────────────
export const DEFAULT_WORKOUT_STATE = {
  currentReps: 11,
  lowWeight: 25,
  highWeight: 35,
  repsMin: 11,
  repsMax: 15,
  repsIncrement: 1,
  weightIncrement: 2.5,
};

export const DEFAULT_WORKOUT_STATES = {
  WorkoutA: { ...DEFAULT_WORKOUT_STATE },
  WorkoutB: { ...DEFAULT_WORKOUT_STATE },
  WorkoutC: { ...DEFAULT_WORKOUT_STATE },
};

// Default day assignments (matching original rotation schedule)
export const DEFAULT_WORKOUT_DAYS = {
  WorkoutA: ['Mon', 'Wed', 'Fri'],
  WorkoutB: ['Mon', 'Wed', 'Fri'],
  WorkoutC: ['Tue', 'Thu'],
};

export const DEFAULT_WORKOUT_ICONS = {
  WorkoutA: '💪',
  WorkoutB: '🏋️',
  WorkoutC: '🧘',
};

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

// ── Default Water Schedules ────────────────────────────────
export const DEFAULT_WATER_SCHEDULES = [];

// ── Initial State ──────────────────────────────────────────
export function createInitialState() {
  return {
    config: JSON.parse(JSON.stringify(DEFAULT_CONFIG)),
    workoutState: JSON.parse(JSON.stringify(DEFAULT_WORKOUT_STATES)),
    workoutDays: { ...DEFAULT_WORKOUT_DAYS },
    exerciseWeightPrefs: {},
    setTargetTimes: {},
    checkedSets: {},
    lastCompletedByDay: {},
    activeWorkout: 'WorkoutA',
    theme: 'dark' as 'dark' | 'light',
    progressDate: '',
    editMode: false,
    workoutIcons: { ...DEFAULT_WORKOUT_ICONS },
    workoutHistory: [],
    lastCompressMonth: '',
    waterSchedules: [...DEFAULT_WATER_SCHEDULES],
    waterChecked: {},
    tasks: [],
    taskChecked: {},
  };
}
