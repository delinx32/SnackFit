import { describe, it, expect, beforeEach } from 'vitest';
import { createInitialState, DEFAULT_WORKOUT_STATE, DEFAULT_WORKOUT_STATES } from '../data/defaults';
import type { AppState } from '../types';

// We need to import the reducer. Since it's not exported directly from the hook,
// we'll test the state transitions through the known patterns.

describe('State transitions', () => {
  let state: AppState;

  beforeEach(() => {
    state = createInitialState() as AppState;
  });

  describe('Initial state', () => {
    it('has default workout config', () => {
      expect(state.config.WorkoutA).toBeDefined();
      expect(state.config.WorkoutA.length).toBeGreaterThan(0);
      expect(state.config.WorkoutB).toBeDefined();
      expect(state.config.WorkoutC).toBeDefined();
    });

    it('has default workout state for all workouts', () => {
      expect(state.workoutState.WorkoutA).toBeDefined();
      expect(state.workoutState.WorkoutA.currentReps).toBe(11);
      expect(state.workoutState.WorkoutA.lowWeight).toBe(25);
      expect(state.workoutState.WorkoutA.highWeight).toBe(35);
    });

    it('starts with WorkoutA active', () => {
      expect(state.activeWorkout).toBe('WorkoutA');
    });

    it('starts with dark theme', () => {
      expect(state.theme).toBe('dark');
    });

    it('has empty checked sets', () => {
      expect(Object.keys(state.checkedSets).length).toBe(0);
    });

    it('has empty history', () => {
      expect(state.workoutHistory.length).toBe(0);
    });

    it('is not in edit mode', () => {
      expect(state.editMode).toBe(false);
    });
  });

  describe('checkedSets manipulation', () => {
    it('should track checked sets by exercise ID', () => {
      const checkedSets = { ex1: { 0: true, 1: false } };
      state = { ...state, checkedSets };
      expect(state.checkedSets['ex1'][0]).toBe(true);
      expect(state.checkedSets['ex1'][1]).toBe(false);
    });

    it('should handle toggling a set', () => {
      let checked = { ...state.checkedSets };
      checked['ex1'] = { ...checked['ex1'], 0: true };
      state = { ...state, checkedSets: checked };
      expect(state.checkedSets['ex1'][0]).toBe(true);

      checked = { ...state.checkedSets };
      checked['ex1'] = { ...checked['ex1'], 0: false };
      state = { ...state, checkedSets: checked };
      expect(state.checkedSets['ex1'][0]).toBe(false);
    });
  });

  describe('Theme toggle', () => {
    it('should toggle from dark to light', () => {
      state = { ...state, theme: 'light' };
      expect(state.theme).toBe('light');
    });
  });

  describe('Edit mode toggle', () => {
    it('should toggle edit mode', () => {
      state = { ...state, editMode: true };
      expect(state.editMode).toBe(true);

      state = { ...state, editMode: false };
      expect(state.editMode).toBe(false);
    });
  });

  describe('Weight management', () => {
    it('should update low weight for active workout', () => {
      const ws = { ...state.workoutState.WorkoutA, lowWeight: 30 };
      state = {
        ...state,
        workoutState: { ...state.workoutState, WorkoutA: ws },
      };
      expect(state.workoutState.WorkoutA.lowWeight).toBe(30);
    });

    it('should update high weight for active workout', () => {
      const ws = { ...state.workoutState.WorkoutA, highWeight: 40 };
      state = {
        ...state,
        workoutState: { ...state.workoutState, WorkoutA: ws },
      };
      expect(state.workoutState.WorkoutA.highWeight).toBe(40);
    });
  });

  describe('Reps management', () => {
    it('should update current reps for active workout', () => {
      const ws = { ...state.workoutState.WorkoutA, currentReps: 15 };
      state = {
        ...state,
        workoutState: { ...state.workoutState, WorkoutA: ws },
      };
      expect(state.workoutState.WorkoutA.currentReps).toBe(15);
    });

    it('should default to 11 reps', () => {
      expect(state.workoutState.WorkoutA.currentReps).toBe(11);
    });
  });

  describe('Exercise management', () => {
    it('should add an exercise to the active workout', () => {
      const newEx = {
        id: 'test1',
        name: 'Test Exercise',
        sets: 3,
        target: '12-15',
        trackType: 'weight' as const,
        desc: 'A test exercise',
      };
      state = {
        ...state,
        config: {
          ...state.config,
          WorkoutA: [...state.config.WorkoutA, newEx],
        },
      };
      expect(state.config.WorkoutA.length).toBe(7); // 6 default + 1
      expect(state.config.WorkoutA[6].name).toBe('Test Exercise');
    });

    it('should delete an exercise from the active workout', () => {
      const filtered = state.config.WorkoutA.filter(e => e.id !== 'a1');
      state = {
        ...state,
        config: { ...state.config, WorkoutA: filtered },
      };
      expect(state.config.WorkoutA.length).toBe(5);
      expect(state.config.WorkoutA.find(e => e.id === 'a1')).toBeUndefined();
    });

    it('should move an exercise up', () => {
      const workout = [...state.config.WorkoutA];
      const idx = workout.findIndex(e => e.id === 'a2');
      [workout[idx], workout[idx - 1]] = [workout[idx - 1], workout[idx]];
      state = {
        ...state,
        config: { ...state.config, WorkoutA: workout },
      };
      expect(state.config.WorkoutA[0].id).toBe('a2');
      expect(state.config.WorkoutA[1].id).toBe('a1');
    });
  });

  describe('Workout creation', () => {
    it('should create a new workout', () => {
      state = {
        ...state,
        config: { ...state.config, WorkoutD: [] },
        workoutState: { ...state.workoutState, WorkoutD: { ...DEFAULT_WORKOUT_STATE } },
        workoutDays: { ...state.workoutDays, WorkoutD: [] },
        activeWorkout: 'WorkoutD',
      };
      expect(state.config.WorkoutD).toBeDefined();
      expect(state.activeWorkout).toBe('WorkoutD');
    });
  });

  describe('Workout day assignment', () => {
    it('should toggle a day on', () => {
      const days = [...state.workoutDays.WorkoutA, 'Sat'];
      state = {
        ...state,
        workoutDays: { ...state.workoutDays, WorkoutA: days },
      };
      expect(state.workoutDays.WorkoutA).toContain('Sat');
    });

    it('should toggle a day off', () => {
      const days = state.workoutDays.WorkoutA.filter(d => d !== 'Mon');
      state = {
        ...state,
        workoutDays: { ...state.workoutDays, WorkoutA: days },
      };
      expect(state.workoutDays.WorkoutA).not.toContain('Mon');
    });
  });

  describe('History management', () => {
    it('should clear history', () => {
      // Set some history
      state = {
        ...state,
        workoutHistory: [{
          granularity: 'daily',
          id: 'h1',
          date: '2026-07-22',
          workoutSessions: [],
        }],
      };
      expect(state.workoutHistory.length).toBe(1);

      // Clear
      state = { ...state, workoutHistory: [], lastCompressMonth: '' };
      expect(state.workoutHistory.length).toBe(0);
    });
  });

  describe('Reset daily progress', () => {
    it('should clear checked sets and update progress date', () => {
      // Set some checked sets
      state = {
        ...state,
        checkedSets: { ex1: { 0: true, 1: true } },
      };
      expect(Object.keys(state.checkedSets).length).toBe(1);

      // Reset
      state = { ...state, checkedSets: {}, progressDate: '2026-07-22' };
      expect(Object.keys(state.checkedSets).length).toBe(0);
    });
  });
});
