import { describe, it, expect } from 'vitest';
import { generateId, getExerciseSets, isSetChecked, isExerciseComplete, countTotalSets, countCompletedSets, getTrackUnit } from '../utils/helpers';
import type { Exercise, CheckedSets } from '../types';

describe('helpers', () => {
  describe('generateId', () => {
    it('generates a unique string starting with ex_', () => {
      const id = generateId();
      expect(id).toMatch(/^ex_/);
    });

    it('generates different IDs on each call', () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(id1).not.toBe(id2);
    });
  });

  describe('getExerciseSets', () => {
    it('returns the sets property if present', () => {
      const ex = { id: '1', name: 'Push-ups', sets: 5, target: '10', trackType: 'weight' as const, desc: '' };
      expect(getExerciseSets(ex as Exercise)).toBe(5);
    });

    it('defaults to 3 if sets is not set', () => {
      const ex = { id: '1', name: 'Push-ups', target: '10', trackType: 'weight' as const, desc: '' } as Exercise;
      expect(getExerciseSets(ex)).toBe(3);
    });
  });

  describe('isSetChecked', () => {
    it('returns true if the set is checked', () => {
      const checked: CheckedSets = { ex1: { 0: true, 1: false } };
      expect(isSetChecked('ex1', 0, checked)).toBe(true);
    });

    it('returns false if the set is not checked', () => {
      const checked: CheckedSets = { ex1: { 0: true } };
      expect(isSetChecked('ex1', 1, checked)).toBe(false);
    });

    it('returns false for unknown exercise', () => {
      expect(isSetChecked('unknown', 0, {})).toBe(false);
    });
  });

  describe('isExerciseComplete', () => {
    it('returns true when all sets are checked', () => {
      const ex = { id: 'ex1', name: 'Push-ups', sets: 3, target: '10', trackType: 'weight' as const, desc: '' };
      const checked: CheckedSets = { ex1: { 0: true, 1: true, 2: true } };
      expect(isExerciseComplete(ex as Exercise, checked)).toBe(true);
    });

    it('returns false when not all sets are checked', () => {
      const ex = { id: 'ex1', name: 'Push-ups', sets: 3, target: '10', trackType: 'weight' as const, desc: '' };
      const checked: CheckedSets = { ex1: { 0: true, 1: true } };
      expect(isExerciseComplete(ex as Exercise, checked)).toBe(false);
    });
  });

  describe('countTotalSets', () => {
    it('counts total sets across all exercises', () => {
      const config = {
        WorkoutA: [
          { id: '1', name: 'A', sets: 3, target: '10', trackType: 'weight' as const, desc: '' },
          { id: '2', name: 'B', sets: 4, target: '10', trackType: 'weight' as const, desc: '' },
        ],
      };
      expect(countTotalSets('WorkoutA', config)).toBe(7);
    });

    it('returns 0 for unknown workout', () => {
      expect(countTotalSets('Unknown', {})).toBe(0);
    });
  });

  describe('countCompletedSets', () => {
    it('counts only checked sets', () => {
      const config = {
        WorkoutA: [
          { id: 'ex1', name: 'A', sets: 3, target: '10', trackType: 'weight' as const, desc: '' },
        ],
      };
      const checked: CheckedSets = { ex1: { 0: true, 2: true } };
      expect(countCompletedSets('WorkoutA', config, checked)).toBe(2);
    });
  });

  describe('getTrackUnit', () => {
    it('returns lbs for weight', () => {
      expect(getTrackUnit('weight')).toBe('lbs');
    });
    it('returns km for kilometers', () => {
      expect(getTrackUnit('kilometers')).toBe('km');
    });
    it('returns mi for miles', () => {
      expect(getTrackUnit('miles')).toBe('mi');
    });
    it('returns min for minutes', () => {
      expect(getTrackUnit('minutes')).toBe('min');
    });
    it('returns sec for seconds', () => {
      expect(getTrackUnit('seconds')).toBe('sec');
    });
    it('returns reps for number', () => {
      expect(getTrackUnit('number')).toBe('reps');
    });
    it('returns empty for unknown', () => {
      expect(getTrackUnit('unknown' as any)).toBe('');
    });
  });
});
