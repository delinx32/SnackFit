import { createContext, useContext, useReducer, useEffect, useCallback, useRef, useState, ReactNode } from 'react';
import { createInitialState, DEFAULT_WORKOUT_STATE, DEFAULT_WORKOUT_STATES } from '../data/defaults';
import { loadState, saveState, migrateFromLocalStorage } from '../data/storage';
import { todayKey, getSuggestedWorkout, buildDefaultSetTimes } from '../utils/dates';
import { generateId } from '../utils/helpers';
import { upsertDailyHistory, compressHistory } from '../utils/history';
import { useRealtimeSync } from './useRealtimeSync';
import { isSupabaseConfigured, isCachedAuth, getCachedUserId, supabase } from '../data/supabase';
import type { SyncState } from './useRealtimeSync';
import type { AppState, StoredData, WorkoutConfig, TrackType, WorkoutState, WaterSchedule, TaskItem } from '../types';

// ── Action Types ───────────────────────────────────────────

type Action =
  | { type: 'INIT'; stored: StoredData | null }
  | { type: 'SET_ACTIVE_WORKOUT'; workout: string }
  | { type: 'TOGGLE_SET'; exId: string; setIdx: number; workoutKey?: string }
  | { type: 'TOGGLE_THEME' }
  | { type: 'TOGGLE_EDIT_MODE' }
  | { type: 'SET_WEIGHT'; field: string; value: number }
  | { type: 'SET_REPS'; value: number }
  | { type: 'SET_ADVANCEMENT'; field: string; value: number }
  | { type: 'SET_EXERCISE_WEIGHT_MODE'; exId: string; mode: string; customValue?: number }
  | { type: 'SET_EXERCISE_CUSTOM_VALUE'; exId: string; value: number }
  | { type: 'SET_EXERCISE_TRACK_TYPE'; exId: string; trackType: TrackType }
  | { type: 'SET_SET_TIME'; exId: string; setIdx: number; time: string }
  | { type: 'RESET_DAILY_PROGRESS' }
  | { type: 'CHECK_DAY_ROLLOVER' }
  | { type: 'ADVANCE_WORKOUT'; newReps?: number; newLowWeight?: number; newHighWeight?: number; nonWeightValues?: Record<string, number> }
  | { type: 'ADD_EXERCISE'; name: string; sets: number; desc: string; trackType: TrackType; defaultTarget: number }
  | { type: 'DELETE_EXERCISE'; exId: string }
  | { type: 'MOVE_EXERCISE'; exId: string; direction: number }
  | { type: 'CREATE_WORKOUT'; name: string }
  | { type: 'TOGGLE_WORKOUT_DAY'; day: string }
  | { type: 'IMPORT_CONFIG'; parsed: WorkoutConfig }
  | { type: 'CLEAR_HISTORY' }
  | { type: 'ADD_WATER_SCHEDULE'; schedule: WaterSchedule }
  | { type: 'UPDATE_WATER_SCHEDULE'; schedule: WaterSchedule }
  | { type: 'DELETE_WATER_SCHEDULE'; scheduleId: string }
  | { type: 'TOGGLE_WATER_CARD'; scheduleId: string; cardIdx: number }
  | { type: 'SET_WORKOUT_ICON'; workout: string; icon: string }
  | { type: 'ADD_TASK'; task: TaskItem }
  | { type: 'UPDATE_TASK'; task: TaskItem }
  | { type: 'DELETE_TASK'; taskId: string }
  | { type: 'TOGGLE_TASK_COMPLETE'; taskId: string }
  | { type: 'TOGGLE_TASK_LIST_ITEM'; taskId: string; itemId: string }
  | { type: 'ADD_TASK_LIST_ITEM'; taskId: string; text: string }
  | { type: 'RELOAD_FROM_REMOTE'; stored: StoredData | null };

// ── Context Type ───────────────────────────────────────────

interface SnackFitContextValue {
  state: AppState;
  loading: boolean;
  getWorkoutState: () => WorkoutState;
  setActiveWorkout: (workout: string) => void;
  toggleSet: (exId: string, setIdx: number, workoutKey?: string) => void;
  toggleTheme: () => void;
  toggleEditMode: () => void;
  setWeight: (field: string, value: number) => void;
  setReps: (value: number) => void;
  setAdvancement: (field: string, value: number) => void;
  setExerciseWeightMode: (exId: string, mode: string, customValue?: number) => void;
  setExerciseCustomValue: (exId: string, value: number) => void;
  setExerciseTrackType: (exId: string, trackType: TrackType) => void;
  setSetTime: (exId: string, setIdx: number, time: string) => void;
  resetDailyProgress: () => void;
  advanceWorkout: (newReps?: number, newLowWeight?: number, newHighWeight?: number, nonWeightValues?: Record<string, number>) => void;
  addExercise: (name: string, sets: number, desc: string, trackType: TrackType, defaultTarget: number) => void;
  deleteExercise: (exId: string) => void;
  moveExercise: (exId: string, direction: number) => void;
  createWorkout: (name: string) => void;
  toggleWorkoutDay: (day: string) => void;
  importConfig: (parsed: WorkoutConfig) => void;
  clearHistory: () => void;
  addWaterSchedule: (schedule: WaterSchedule) => void;
  updateWaterSchedule: (schedule: WaterSchedule) => void;
  deleteWaterSchedule: (scheduleId: string) => void;
  toggleWaterCard: (scheduleId: string, cardIdx: number) => void;
  setWorkoutIcon: (workout: string, icon: string) => void;
  addTask: (task: TaskItem) => void;
  updateTask: (task: TaskItem) => void;
  deleteTask: (taskId: string) => void;
  toggleTaskComplete: (taskId: string) => void;
  toggleTaskListItem: (taskId: string, itemId: string) => void;
  addTaskListItem: (taskId: string, text: string) => void;
  syncState: SyncState;
  refreshNow: () => Promise<void>;
  supabaseConfigured: boolean;
}

const SnackFitContext = createContext<SnackFitContextValue | null>(null);

// ── Reducer ────────────────────────────────────────────────

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'INIT': {
      const stored = action.stored;
      let newState = createInitialState();

      // Config
      newState.config = (stored && stored.config) ? stored.config : newState.config;

      // Theme
      if (stored && stored.theme) {
        newState.theme = stored.theme as 'dark' | 'light';
      } else {
        newState.theme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
      }

      // Workout state
      if (stored && stored.workoutState) {
        newState.workoutState = {};
        for (const wk of Object.keys(newState.config)) {
          newState.workoutState[wk] = stored.workoutState[wk]
            ? { ...DEFAULT_WORKOUT_STATE, ...stored.workoutState[wk] }
            : { ...DEFAULT_WORKOUT_STATE };
        }
      } else if (stored && (stored.lowWeight != null || stored.highWeight != null)) {
        const legacyLow = stored.lowWeight || 25;
        const legacyHigh = stored.highWeight || 35;
        newState.workoutState = {};
        for (const wk of Object.keys(newState.config)) {
          newState.workoutState[wk] = {
            currentReps: 11,
            lowWeight: legacyLow,
            highWeight: legacyHigh,
          };
        }
      } else {
        newState.workoutState = JSON.parse(JSON.stringify(DEFAULT_WORKOUT_STATES));
        for (const wk of Object.keys(newState.config)) {
          if (!newState.workoutState[wk]) {
            newState.workoutState[wk] = { ...DEFAULT_WORKOUT_STATE };
          }
        }
      }

      // Workout icons
      if (stored && stored.workoutIcons) {
        newState.workoutIcons = { ...stored.workoutIcons } as any;
      }

      // Workout days
      if (stored && stored.workoutDays) {
        newState.workoutDays = {} as any;
        for (const wk of Object.keys(newState.config)) {
          (newState.workoutDays as any)[wk] = (stored.workoutDays as any)[wk] || [];
        }
      }

      // Exercise weight prefs
      newState.exerciseWeightPrefs = (stored && stored.exerciseWeightPrefs) ? stored.exerciseWeightPrefs : {};

      // Set target times
      if (stored && stored.setTargetTimes) {
        newState.setTargetTimes = stored.setTargetTimes;
      } else {
        newState.setTargetTimes = buildDefaultSetTimes(newState.config);
      }

      // Last completed by day
      newState.lastCompletedByDay = (stored && stored.lastCompletedByDay) ? stored.lastCompletedByDay : {};

      // Workout history
      newState.workoutHistory = (stored && stored.workoutHistory) ? stored.workoutHistory : [];
      newState.lastCompressMonth = (stored && stored.lastCompressMonth) ? stored.lastCompressMonth : '';

      const currentMonth = todayKey().slice(0, 7);
      if (newState.workoutHistory.length > 0 && newState.lastCompressMonth !== currentMonth) {
        newState = compressHistory(newState);
        newState.lastCompressMonth = currentMonth;
      }

      // Water schedules
      newState.waterSchedules = (stored && stored.waterSchedules) ? stored.waterSchedules : [];
      newState.waterChecked = (stored && stored.waterChecked) ? stored.waterChecked : {};

      // Tasks
      newState.tasks = (stored && stored.tasks) ? stored.tasks : [];
      newState.taskChecked = (stored && stored.taskChecked) ? stored.taskChecked : {};

      // Active workout
      if (stored && stored.activeWorkout && stored.activeWorkout !== '__today__' && stored.activeWorkout !== '__charts__' && newState.config[stored.activeWorkout]) {
        newState.activeWorkout = stored.activeWorkout;
      } else {
        // Default to Today view if there are workouts scheduled for today
        const now = new Date();
        const todayName = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][now.getDay()];
        const hasToday = Object.keys(newState.config).some(wk => (newState.workoutDays[wk] || []).includes(todayName));
        if (hasToday) {
          newState.activeWorkout = '__today__';
        } else {
          const suggested = getSuggestedWorkout(newState.config, newState.workoutDays, newState.lastCompletedByDay);
          newState.activeWorkout = suggested || Object.keys(newState.config)[0] || 'WorkoutA';
        }
      }

      // Checked sets / progress date
      const storedDate = (stored && stored.progressDate) ? stored.progressDate : '';
      if (storedDate === todayKey()) {
        newState.checkedSets = (stored && stored.checkedSets) ? stored.checkedSets : {};
      } else {
        newState.checkedSets = {};
      }
      newState.progressDate = todayKey();

      document.documentElement.setAttribute('data-theme', newState.theme);
      return newState;
    }

    case 'SET_ACTIVE_WORKOUT': {
      if (action.workout === state.activeWorkout) return state;
      return { ...state, activeWorkout: action.workout };
    }

    case 'TOGGLE_SET': {
      const { exId, setIdx, workoutKey } = action;
      const checkedSets = { ...state.checkedSets };
      if (!checkedSets[exId]) checkedSets[exId] = {};
      checkedSets[exId] = { ...checkedSets[exId], [setIdx]: !checkedSets[exId][setIdx] };

      let newState = { ...state, checkedSets };
      newState = upsertDailyHistory(newState, workoutKey || state.activeWorkout);
      return newState;
    }

    case 'TOGGLE_THEME': {
      const theme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', theme);
      return { ...state, theme };
    }

    case 'TOGGLE_EDIT_MODE': {
      const editMode = !state.editMode;
      return { ...state, editMode };
    }

    case 'SET_WEIGHT': {
      const { field, value } = action;
      const ws = state.workoutState[state.activeWorkout] || { ...DEFAULT_WORKOUT_STATE };
      const workoutState = {
        ...state.workoutState,
        [state.activeWorkout]: { ...ws, [field]: value },
      };
      return { ...state, workoutState };
    }

    case 'SET_REPS': {
      const { value } = action;
      const ws = state.workoutState[state.activeWorkout] || { ...DEFAULT_WORKOUT_STATE };
      const workoutState = {
        ...state.workoutState,
        [state.activeWorkout]: { ...ws, currentReps: Math.max(1, Math.round(value)) },
      };
      return { ...state, workoutState };
    }

    case 'SET_ADVANCEMENT': {
      const { field, value } = action;
      const ws = state.workoutState[state.activeWorkout] || { ...DEFAULT_WORKOUT_STATE };
      const workoutState = {
        ...state.workoutState,
        [state.activeWorkout]: { ...ws, [field]: value },
      };
      return { ...state, workoutState };
    }

    case 'SET_EXERCISE_WEIGHT_MODE': {
      const { exId, mode, customValue } = action;
      const exerciseWeightPrefs = { ...state.exerciseWeightPrefs };
      if (mode === 'custom') {
        exerciseWeightPrefs[exId] = { mode: mode as any, customValue: customValue || state.workoutState[state.activeWorkout]?.highWeight || 35 };
      } else {
        exerciseWeightPrefs[exId] = { mode: mode as any };
      }
      return { ...state, exerciseWeightPrefs };
    }

    case 'SET_EXERCISE_CUSTOM_VALUE': {
      const { exId, value } = action;
      const exerciseWeightPrefs = { ...state.exerciseWeightPrefs };
      exerciseWeightPrefs[exId] = { mode: 'custom', customValue: value };
      return { ...state, exerciseWeightPrefs };
    }

    case 'SET_EXERCISE_TRACK_TYPE': {
      const { exId, trackType } = action;
      const config = { ...state.config };
      const workout = [...(config[state.activeWorkout] || [])];
      const exIdx = workout.findIndex(x => x.id === exId);
      if (exIdx === -1) return state;
      workout[exIdx] = { ...workout[exIdx], trackType };
      config[state.activeWorkout] = workout;

      const exerciseWeightPrefs = { ...state.exerciseWeightPrefs };
      if (trackType !== 'weight') {
        delete exerciseWeightPrefs[exId];
      }

      return { ...state, config, exerciseWeightPrefs };
    }

    case 'SET_SET_TIME': {
      const { exId, setIdx, time } = action;
      const setTargetTimes = { ...state.setTargetTimes };
      if (!setTargetTimes[exId]) setTargetTimes[exId] = [];
      setTargetTimes[exId] = [...(setTargetTimes[exId] || [])];
      setTargetTimes[exId][setIdx] = time;
      return { ...state, setTargetTimes };
    }

    case 'RESET_DAILY_PROGRESS': {
      // Clear completedDate from non-repeating tasks so they reappear
      const tasks = state.tasks.map(t =>
        !t.repeating && t.completedDate ? { ...t, completedDate: undefined } : t
      );
      return { ...state, checkedSets: {}, progressDate: todayKey(), waterChecked: {}, taskChecked: {}, tasks };
    }

    case 'CHECK_DAY_ROLLOVER': {
      if (state.progressDate === todayKey()) return state;
      const newState = {
        ...state,
        checkedSets: {},
        progressDate: todayKey(),
        editMode: false,
        waterChecked: {},
        taskChecked: {},
      };
      const suggested = getSuggestedWorkout(newState.config, newState.workoutDays, newState.lastCompletedByDay);
      newState.activeWorkout = suggested || Object.keys(newState.config)[0] || 'WorkoutA';
      return newState;
    }

    case 'ADVANCE_WORKOUT': {
      const { newReps, newLowWeight, newHighWeight, nonWeightValues } = action;
      const ws = state.workoutState[state.activeWorkout] || { ...DEFAULT_WORKOUT_STATE };
      const workoutState = {
        ...state.workoutState,
        [state.activeWorkout]: {
          ...ws,
          currentReps: newReps ?? ws.currentReps,
          lowWeight: newLowWeight ?? ws.lowWeight,
          highWeight: newHighWeight ?? ws.highWeight,
        },
      };

      let exerciseWeightPrefs = { ...state.exerciseWeightPrefs };
      if (nonWeightValues) {
        for (const [exId, val] of Object.entries(nonWeightValues)) {
          if (exerciseWeightPrefs[exId]) {
            exerciseWeightPrefs = {
              ...exerciseWeightPrefs,
              [exId]: { ...exerciseWeightPrefs[exId], customValue: val },
            };
          } else {
            exerciseWeightPrefs = {
              ...exerciseWeightPrefs,
              [exId]: { mode: 'custom', customValue: val },
            };
          }
        }
      }

      return { ...state, workoutState, exerciseWeightPrefs };
    }

    case 'ADD_EXERCISE': {
      const { name, sets, desc, trackType, defaultTarget } = action;
      const config = { ...state.config };
      const workout = [...(config[state.activeWorkout] || [])];
      const newEx = {
        id: generateId(),
        name,
        sets,
        target: '12-15',
        trackType,
        defaultTarget: trackType !== 'weight' ? defaultTarget : 0,
        desc,
      };
      workout.push(newEx);
      config[state.activeWorkout] = workout;
      return { ...state, config };
    }

    case 'DELETE_EXERCISE': {
      const { exId } = action;
      const config = { ...state.config };
      const workout = (config[state.activeWorkout] || []).filter(e => e.id !== exId);
      config[state.activeWorkout] = workout;
      const checkedSets = { ...state.checkedSets };
      delete checkedSets[exId];
      const setTargetTimes = { ...state.setTargetTimes };
      delete setTargetTimes[exId];
      return { ...state, config, checkedSets, setTargetTimes };
    }

    case 'MOVE_EXERCISE': {
      const { exId, direction } = action;
      const config = { ...state.config };
      const workout = [...(config[state.activeWorkout] || [])];
      const idx = workout.findIndex(e => e.id === exId);
      if (idx === -1) return state;
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= workout.length) return state;
      [workout[idx], workout[newIdx]] = [workout[newIdx], workout[idx]];
      config[state.activeWorkout] = workout;
      return { ...state, config };
    }

    case 'CREATE_WORKOUT': {
      const { name } = action;
      if (state.config[name]) return state;
      const config = { ...state.config, [name]: [] };
      const workoutState = { ...state.workoutState, [name]: { ...DEFAULT_WORKOUT_STATE } };
      const workoutDays = { ...state.workoutDays, [name]: [] };
      const workoutIcons = { ...state.workoutIcons, [name]: '🏃' };
      return { ...state, config, workoutState, workoutDays, workoutIcons, activeWorkout: name };
    }

    case 'TOGGLE_WORKOUT_DAY': {
      const { day } = action;
      const currentDays = state.workoutDays[state.activeWorkout] || [];
      const workoutDays = { ...state.workoutDays };
      if (currentDays.includes(day)) {
        workoutDays[state.activeWorkout] = currentDays.filter(d => d !== day);
      } else {
        workoutDays[state.activeWorkout] = [...currentDays, day];
      }
      return { ...state, workoutDays };
    }

    case 'IMPORT_CONFIG': {
      const { parsed } = action;
      const keys = Object.keys(parsed);
      const newWorkoutState = {};
      const newWorkoutDays = {};
      const newWorkoutIcons = { ...state.workoutIcons };
      for (const key of keys) {
        newWorkoutState[key] = state.workoutState[key]
          ? { ...state.workoutState[key] }
          : { ...DEFAULT_WORKOUT_STATE };
        newWorkoutDays[key] = state.workoutDays[key] || [];
        if (!newWorkoutIcons[key]) newWorkoutIcons[key] = '🏃';
      }
      return {
        ...state,
        config: parsed,
        checkedSets: {},
        workoutState: newWorkoutState,
        workoutDays: newWorkoutDays,
        workoutIcons: newWorkoutIcons,
        exerciseWeightPrefs: {},
        setTargetTimes: buildDefaultSetTimes(parsed),
        activeWorkout: (state.activeWorkout !== '__today__' && state.activeWorkout !== '__charts__' && !parsed[state.activeWorkout]) ? keys[0] : state.activeWorkout,
      };
    }

    case 'CLEAR_HISTORY': {
      return { ...state, workoutHistory: [], lastCompressMonth: '' };
    }

    case 'ADD_WATER_SCHEDULE': {
      // Validate no day overlap with existing schedules
      const newDays = action.schedule.days;
      const hasOverlap = state.waterSchedules.some(s =>
        s.id !== action.schedule.id && s.days.some(d => newDays.includes(d))
      );
      if (hasOverlap) return state; // silently reject overlapping schedules
      return { ...state, waterSchedules: [...state.waterSchedules, action.schedule] };
    }

    case 'UPDATE_WATER_SCHEDULE': {
      const newDays = action.schedule.days;
      const hasOverlap = state.waterSchedules.some(s =>
        s.id !== action.schedule.id && s.days.some(d => newDays.includes(d))
      );
      if (hasOverlap) return state;
      return {
        ...state,
        waterSchedules: state.waterSchedules.map(s =>
          s.id === action.schedule.id ? action.schedule : s
        ),
      };
    }

    case 'DELETE_WATER_SCHEDULE': {
      return {
        ...state,
        waterSchedules: state.waterSchedules.filter(s => s.id !== action.scheduleId),
      };
    }

    case 'TOGGLE_WATER_CARD': {
      const { scheduleId, cardIdx } = action;
      const dateKey = todayKey();
      const waterChecked = { ...state.waterChecked };
      if (!waterChecked[dateKey]) waterChecked[dateKey] = {};
      if (!waterChecked[dateKey][scheduleId]) waterChecked[dateKey][scheduleId] = {};
      waterChecked[dateKey] = {
        ...waterChecked[dateKey],
        [scheduleId]: {
          ...waterChecked[dateKey][scheduleId],
          [cardIdx]: !(waterChecked[dateKey][scheduleId] && waterChecked[dateKey][scheduleId][cardIdx]),
        },
      };
      return { ...state, waterChecked };
    }

    case 'ADD_TASK': {
      return { ...state, tasks: [...state.tasks, action.task] };
    }

    case 'UPDATE_TASK': {
      return {
        ...state,
        tasks: state.tasks.map(t => t.id === action.task.id ? action.task : t),
      };
    }

    case 'DELETE_TASK': {
      return {
        ...state,
        tasks: state.tasks.filter(t => t.id !== action.taskId),
      };
    }

    case 'TOGGLE_TASK_COMPLETE': {
      const { taskId } = action;
      const dateKey = todayKey();
      const task = state.tasks.find(t => t.id === taskId);
      const taskChecked = { ...state.taskChecked };
      if (!taskChecked[dateKey]) taskChecked[dateKey] = {};

      // For 'list' tasks, toggle all sub-items at once
      if (task && task.taskType === 'list' && task.items && task.items.length > 0) {
        const current = taskChecked[dateKey][taskId];
        const allChecked = typeof current === 'object' && current !== null
          ? task.items!.every(item => (current as { [itemId: string]: boolean })[item.id] === true)
          : false;
        const newItems: { [itemId: string]: boolean } = {};
        for (const item of task.items) {
          newItems[item.id] = !allChecked;
        }
        taskChecked[dateKey] = {
          ...taskChecked[dateKey],
          [taskId]: newItems,
        };
      } else {
        // For 'item' tasks, toggle the simple boolean
        const prev = taskChecked[dateKey][taskId];
        taskChecked[dateKey] = {
          ...taskChecked[dateKey],
          [taskId]: !(prev === true),
        };
      }

      // If marking complete and task is non-repeating, set completedDate
      // If unchecking a completed non-repeating task, clear completedDate
      const checkVal = taskChecked[dateKey][taskId];
      const isNowComplete = task && task.taskType === 'list' && task.items && task.items.length > 0
        ? (typeof checkVal === 'object' && checkVal !== null
            ? task.items.every(item => (checkVal as { [itemId: string]: boolean })[item.id] === true)
            : false)
        : checkVal === true;
      let tasks = state.tasks;
      if (task && !task.repeating) {
        if (isNowComplete && !task.completedDate) {
          tasks = state.tasks.map(t =>
            t.id === taskId ? { ...t, completedDate: dateKey } : t
          );
        } else if (!isNowComplete && task.completedDate) {
          tasks = state.tasks.map(t =>
            t.id === taskId ? { ...t, completedDate: undefined } : t
          );
        }
      }

      return { ...state, taskChecked, tasks };
    }

    case 'TOGGLE_TASK_LIST_ITEM': {
      const { taskId, itemId } = action;
      const dateKey = todayKey();
      const task = state.tasks.find(t => t.id === taskId);
      const taskChecked = { ...state.taskChecked };
      if (!taskChecked[dateKey]) taskChecked[dateKey] = {};

      const current = taskChecked[dateKey][taskId];
      const existing: { [itemId: string]: boolean } =
        typeof current === 'object' && current !== null ? { ...current } : {};
      existing[itemId] = !existing[itemId];

      taskChecked[dateKey] = {
        ...taskChecked[dateKey],
        [taskId]: existing,
      };

      // Auto-complete: cross-reference against task.items (not just toggled keys)
      const allChecked = task && task.items && task.items.length > 0
        ? task.items.every(item => existing[item.id] === true)
        : false;
      let tasks = state.tasks;
      if (task && !task.repeating) {
        if (allChecked && !task.completedDate) {
          tasks = state.tasks.map(t =>
            t.id === taskId ? { ...t, completedDate: dateKey } : t
          );
        } else if (!allChecked && task.completedDate) {
          tasks = state.tasks.map(t =>
            t.id === taskId ? { ...t, completedDate: undefined } : t
          );
        }
      }

      return { ...state, taskChecked, tasks };
    }

    case 'ADD_TASK_LIST_ITEM': {
      const { taskId, text } = action;
      if (!text.trim()) return state;
      const newItem = { id: generateId(), text: text.trim() };
      const tasks = state.tasks.map(t =>
        t.id === taskId && t.taskType === 'list'
          ? { ...t, items: [...(t.items || []), newItem] }
          : t
      );
      return { ...state, tasks };
    }

    case 'SET_WORKOUT_ICON': {
      const { workout, icon } = action;
      const workoutIcons = { ...state.workoutIcons, [workout]: icon };
      return { ...state, workoutIcons };
    }

    case 'RELOAD_FROM_REMOTE': {
      // Reuse INIT logic for remote reload but preserve editMode and checkedSets
      const reloaded = reducer(state, { type: 'INIT', stored: action.stored } as any);
      return {
        ...reloaded,
        editMode: state.editMode,
        checkedSets: state.checkedSets,
        waterChecked: state.waterChecked,
        taskChecked: state.taskChecked,
      };
    }

    default:
      return state;
  }
}

// ── Provider ───────────────────────────────────────────────

export function SnackFitProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [state, dispatch] = useReducer(reducer, null, () =>
    reducer(createInitialState(), { type: 'INIT', stored: null })
  );

  const stateRef = useRef(state);
  stateRef.current = state;

  // Async initial load from Supabase (with localStorage migration as fallback)
  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        // Load from Supabase first — it's the source of truth
        const stored = await loadState();
        if (!cancelled) {
          if (stored) {
            // Supabase has data: use it, skip migration
            dispatch({ type: 'INIT', stored });
          } else {
            // No Supabase data: try migrating from localStorage, then fall back to defaults
            const migrated = await migrateFromLocalStorage();
            if (!cancelled) {
              if (migrated) {
                // Re-load after migration to get the freshly saved data
                const afterMigrate = await loadState();
                dispatch({ type: 'INIT', stored: afterMigrate });
              } else {
                // Nothing in Supabase, nothing in localStorage — use defaults
                dispatch({ type: 'INIT', stored: null });
              }
            }
          }
          if (!cancelled) setLoading(false);
        }
      } catch (e) {
        console.warn('SnackFit: init load failed, using defaults', e);
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    init();
    return () => { cancelled = true; };
  }, []);

  // ── Explicit save helper (only called on task completion / done editing) ──
  const markSavedRef = useRef<() => void>(() => {});

  const triggerSave = useCallback(() => {
    if (loading) return;
    // Use setTimeout to let the reducer update stateRef before we read it
    setTimeout(() => {
      console.log('SnackFit: saving...');
      saveState(stateRef.current).then(() => {
        markSavedRef.current();
        console.log('SnackFit: save complete');
      }).catch((e) => {
        console.error('SnackFit: save error', e);
      });
    }, 0);
  }, [loading]);

  // ── Cross-device realtime sync ──────────────────────────
  const handleRemoteChange = useCallback((stored: StoredData | null) => {
    dispatch({ type: 'RELOAD_FROM_REMOTE', stored });
  }, []);

  // Save-before-refresh callback: flush current state to Supabase before pulling remote data
  const saveBeforeRefresh = useCallback(async () => {
    await saveState(stateRef.current);
    markSavedRef.current();
  }, []);

  // Track auth state version to force realtime subscription rebuild on sign-in/out
  const [authVersion, setAuthVersion] = useState(0);

  const { syncState, markSaved, refreshNow } = useRealtimeSync(
    handleRemoteChange,
    !loading,
    saveBeforeRefresh,
    authVersion,
  );
  markSavedRef.current = markSaved;

  // ── Reload from Supabase when auth state changes ──────────
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event) => {
      console.log('SnackFit: auth state changed', event);
      setAuthVersion(v => v + 1);

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') {
        // Give linkDeviceData time to complete before reloading
        await new Promise(r => setTimeout(r, 800));
        const stored = await loadState();
        if (stored) {
          dispatch({ type: 'RELOAD_FROM_REMOTE', stored });
          console.log('SnackFit: reloaded state after sign-in');
        }
      }
      if (event === 'SIGNED_OUT') {
        // Reload by device_id (unauthenticated)
        const stored = await loadState();
        dispatch({ type: 'RELOAD_FROM_REMOTE', stored });
        console.log('SnackFit: reloaded state after sign-out');
      }
    });
    return () => { subscription.unsubscribe(); };
  }, []);

  // Day rollover check
  useEffect(() => {
    const check = () => dispatch({ type: 'CHECK_DAY_ROLLOVER' });
    const interval = setInterval(check, 60000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const getWorkoutState = useCallback((): WorkoutState => {
    const s = stateRef.current;
    return s.workoutState[s.activeWorkout] ?? { ...DEFAULT_WORKOUT_STATE };
  }, []);

  const actions = {
    setActiveWorkout: useCallback((workout) => dispatch({ type: 'SET_ACTIVE_WORKOUT', workout }), []),
    toggleSet: useCallback((exId, setIdx, workoutKey) => {
      dispatch({ type: 'TOGGLE_SET', exId, setIdx, workoutKey });
      triggerSave();
    }, [triggerSave]),
    toggleTheme: useCallback(() => dispatch({ type: 'TOGGLE_THEME' }), []),
    toggleEditMode: useCallback(() => {
      dispatch({ type: 'TOGGLE_EDIT_MODE' });
      // Save when exiting edit mode (editMode flips from true to false)
      // stateRef isn't updated yet, so check the pre-dispatch value
      if (stateRef.current.editMode) {
        triggerSave();
      }
    }, [triggerSave]),
    setWeight: useCallback((field, value) => dispatch({ type: 'SET_WEIGHT', field, value }), []),
    setReps: useCallback((value) => dispatch({ type: 'SET_REPS', value }), []),
    setAdvancement: useCallback((field, value) => dispatch({ type: 'SET_ADVANCEMENT', field, value }), []),
    setExerciseWeightMode: useCallback((exId, mode, customValue) => dispatch({ type: 'SET_EXERCISE_WEIGHT_MODE', exId, mode, customValue }), []),
    setExerciseCustomValue: useCallback((exId, value) => dispatch({ type: 'SET_EXERCISE_CUSTOM_VALUE', exId, value }), []),
    setExerciseTrackType: useCallback((exId, trackType) => dispatch({ type: 'SET_EXERCISE_TRACK_TYPE', exId, trackType }), []),
    setSetTime: useCallback((exId, setIdx, time) => dispatch({ type: 'SET_SET_TIME', exId, setIdx, time }), []),
    resetDailyProgress: useCallback(() => {
      dispatch({ type: 'RESET_DAILY_PROGRESS' });
      triggerSave();
    }, [triggerSave]),
    advanceWorkout: useCallback((newReps, newLowWeight, newHighWeight, nonWeightValues) => {
      dispatch({ type: 'ADVANCE_WORKOUT', newReps, newLowWeight, newHighWeight, nonWeightValues });
      triggerSave();
    }, [triggerSave]),
    addExercise: useCallback((name, sets, desc, trackType, defaultTarget) =>
      dispatch({ type: 'ADD_EXERCISE', name, sets, desc, trackType, defaultTarget }), []),
    deleteExercise: useCallback((exId) => dispatch({ type: 'DELETE_EXERCISE', exId }), []),
    moveExercise: useCallback((exId, direction) => dispatch({ type: 'MOVE_EXERCISE', exId, direction }), []),
    createWorkout: useCallback((name) => dispatch({ type: 'CREATE_WORKOUT', name }), []),
    toggleWorkoutDay: useCallback((day) => dispatch({ type: 'TOGGLE_WORKOUT_DAY', day }), []),
    importConfig: useCallback((parsed) => dispatch({ type: 'IMPORT_CONFIG', parsed }), []),
    clearHistory: useCallback(() => dispatch({ type: 'CLEAR_HISTORY' }), []),
    addWaterSchedule: useCallback((schedule) => dispatch({ type: 'ADD_WATER_SCHEDULE', schedule }), []),
    updateWaterSchedule: useCallback((schedule) => dispatch({ type: 'UPDATE_WATER_SCHEDULE', schedule }), []),
    deleteWaterSchedule: useCallback((scheduleId) => dispatch({ type: 'DELETE_WATER_SCHEDULE', scheduleId }), []),
    toggleWaterCard: useCallback((scheduleId, cardIdx) => {
      dispatch({ type: 'TOGGLE_WATER_CARD', scheduleId, cardIdx });
      triggerSave();
    }, [triggerSave]),
    setWorkoutIcon: useCallback((workout, icon) => dispatch({ type: 'SET_WORKOUT_ICON', workout, icon }), []),
    addTask: useCallback((task) => {
      dispatch({ type: 'ADD_TASK', task });
      triggerSave();
    }, [triggerSave]),
    updateTask: useCallback((task) => {
      dispatch({ type: 'UPDATE_TASK', task });
      triggerSave();
    }, [triggerSave]),
    deleteTask: useCallback((taskId) => {
      dispatch({ type: 'DELETE_TASK', taskId });
      triggerSave();
    }, [triggerSave]),
    toggleTaskComplete: useCallback((taskId) => {
      dispatch({ type: 'TOGGLE_TASK_COMPLETE', taskId });
      triggerSave();
    }, [triggerSave]),
    toggleTaskListItem: useCallback((taskId, itemId) => {
      dispatch({ type: 'TOGGLE_TASK_LIST_ITEM', taskId, itemId });
      triggerSave();
    }, [triggerSave]),
    addTaskListItem: useCallback((taskId, text) => {
      dispatch({ type: 'ADD_TASK_LIST_ITEM', taskId, text });
      triggerSave();
    }, [triggerSave]),
  };

  return (
    <SnackFitContext.Provider value={{ state, loading, getWorkoutState, syncState, refreshNow, supabaseConfigured: isSupabaseConfigured(), ...actions }}>
      {children}
    </SnackFitContext.Provider>
  );
}

export function useSnackFit() {
  const ctx = useContext(SnackFitContext);
  if (!ctx) throw new Error('useSnackFit must be used within SnackFitProvider');
  return ctx;
}
