import { describe, it, expect } from 'vitest';
import { todayKey, getWeekNumber, timeToMin, getNextHourTime, buildDefaultSetTimes } from '../utils/dates';

describe('dates', () => {
  describe('todayKey', () => {
    it('returns a YYYY-MM-DD formatted string', () => {
      const key = todayKey();
      expect(key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('getWeekNumber', () => {
    it('returns a positive number', () => {
      const week = getWeekNumber(new Date());
      expect(week).toBeGreaterThan(0);
      expect(week).toBeLessThanOrEqual(53);
    });

    it('returns 1 for January 1st', () => {
      // January 1, 2024 is a Monday
      const d = new Date(2024, 0, 1);
      const week = getWeekNumber(d);
      expect(week).toBe(1);
    });
  });

  describe('timeToMin', () => {
    it('converts HH:MM to minutes', () => {
      expect(timeToMin('08:00')).toBe(480);
      expect(timeToMin('12:30')).toBe(750);
      expect(timeToMin('23:59')).toBe(1439);
    });
  });

  describe('getNextHourTime', () => {
    it('returns time 1 hour later', () => {
      // 08:00 + 1 hour = 09:00
      expect(getNextHourTime('08:00')).toBe('09:00');
    });

    it('wraps around at end of day', () => {
      // 23:00 -> 23:30 (last option)
      const result = getNextHourTime('23:00');
      expect(result).toBe('23:30');
    });
  });

  describe('buildDefaultSetTimes', () => {
    it('generates set times for all exercises', () => {
      const config = {
        WorkoutA: [
          { id: 'a1', name: 'Test', sets: 3, target: '10', trackType: 'weight' as const, desc: '' },
        ],
      };
      const times = buildDefaultSetTimes(config);
      expect(times['a1']).toHaveLength(3);
      expect(times['a1'][0]).toBe('08:00');
      expect(times['a1'][1]).toBe('09:00');
      expect(times['a1'][2]).toBe('10:00');
    });
  });
});
