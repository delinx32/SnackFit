import { describe, it, expect } from 'vitest';
import { computeNextReps, isRepsCycling } from '../utils/progression';
import type { WorkoutState } from '../types';

const baseState: WorkoutState = {
  currentReps: 11,
  lowWeight: 25,
  highWeight: 35,
  repsMin: 11,
  repsMax: 15,
  repsIncrement: 1,
  weightIncrement: 2.5,
};

describe('progression', () => {
  describe('computeNextReps', () => {
    it('increments reps by the increment amount', () => {
      expect(computeNextReps({ ...baseState, currentReps: 11, repsIncrement: 1 })).toBe(12);
    });

    it('wraps back to min when exceeding max', () => {
      expect(computeNextReps({ ...baseState, currentReps: 15, repsMin: 11, repsMax: 15, repsIncrement: 1 })).toBe(11);
    });

    it('stays at current when min equals max', () => {
      expect(computeNextReps({ ...baseState, currentReps: 12, repsMin: 12, repsMax: 12 })).toBe(12);
    });

    it('stays at current when increment is 0', () => {
      expect(computeNextReps({ ...baseState, currentReps: 12, repsIncrement: 0 })).toBe(12);
    });
  });

  describe('isRepsCycling', () => {
    it('returns true when next would exceed max', () => {
      expect(isRepsCycling({ ...baseState, currentReps: 15, repsMin: 11, repsMax: 15, repsIncrement: 1 })).toBe(true);
    });

    it('returns false when next is within range', () => {
      expect(isRepsCycling({ ...baseState, currentReps: 11, repsIncrement: 1 })).toBe(false);
    });

    it('returns false when min equals max', () => {
      expect(isRepsCycling({ ...baseState, repsMin: 12, repsMax: 12 })).toBe(false);
    });
  });
});
