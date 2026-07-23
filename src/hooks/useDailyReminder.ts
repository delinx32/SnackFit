import { useEffect, useRef } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import { DAY_NAMES } from '../data/defaults';
import { getExerciseSets, isSetChecked } from '../utils/helpers';

const REMINDER_CHECK_INTERVAL = 30000; // Check every 30 seconds
const BEHIND_CHECK_INTERVAL = 120000;  // Check every 2 minutes
const BEHIND_THROTTLE_MINUTES = 30;    // Don't re-notify within 30 minutes

export default function useDailyReminder() {
  const { state } = useSnackFit();
  const lastReminderDate = useRef('');
  const lastBehindNotification = useRef(0); // timestamp of last behind notification

  useEffect(() => {
    if (!('Notification' in window)) return;

    const checkReminder = () => {
      // Request permission if not granted
      if (Notification.permission === 'default') {
        Notification.requestPermission();
        return;
      }
      if (Notification.permission !== 'granted') return;

      const now = new Date();
      const today = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

      // Don't remind more than once per day
      if (lastReminderDate.current === today) return;

      const dayName = DAY_NAMES[now.getDay()];
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();
      const nowMinutes = currentHour * 60 + currentMin;

      // Find scheduled workouts for today
      let hasScheduled = false;
      let nextSetTime: string | null = null;

      for (const wk of Object.keys(state.config)) {
        const days = state.workoutDays[wk] || [];
        if (!days.includes(dayName)) continue;

        hasScheduled = true;
        const exercises = state.config[wk] || [];
        for (const ex of exercises) {
          const times = state.setTargetTimes[ex.id] || [];
          for (const t of times) {
            const [h, m] = t.split(':').map(Number);
            const setMinutes = h * 60 + m;
            // Find the next upcoming set time
            if (setMinutes > nowMinutes) {
              if (!nextSetTime || setMinutes < (parseInt(nextSetTime.split(':')[0]) * 60 + parseInt(nextSetTime.split(':')[1]))) {
                nextSetTime = t;
              }
            }
          }
        }
      }

      if (!hasScheduled) return;

      // Show reminder 30 min before first set, or at 9 AM if no sets found
      const reminderMinutes = nowMinutes;
      let shouldNotify = false;
      let message = '';

      if (nextSetTime) {
        const [nh, nm] = nextSetTime.split(':').map(Number);
        const nextMin = nh * 60 + nm;
        if (nextMin - reminderMinutes <= 30 && reminderMinutes < nextMin) {
          shouldNotify = true;
          const timeLabel = `${nh % 12 || 12}:${String(nm).padStart(2, '0')} ${nh >= 12 ? 'PM' : 'AM'}`;
          message = `🏋️ Your next SnackFit set is at ${timeLabel}. Get ready to move!`;
        }
      } else if (currentHour === 9 && currentMin < 30) {
        // Morning prompt if no earlier sets found
        shouldNotify = true;
        message = '🥗 Time for some exercise snacking! Your workout is waiting.';
      }

      if (shouldNotify) {
        lastReminderDate.current = today;
        try {
          new Notification('SnackFit Reminder', {
            body: message,
            icon: '/icon-192.png',
            tag: 'snackfit-reminder',
            requireInteraction: false,
          });
        } catch (e) {
          // Notification might fail in some contexts
        }
      }
    };

    // Initial check
    checkReminder();
    const interval = setInterval(checkReminder, REMINDER_CHECK_INTERVAL);

    return () => clearInterval(interval);
  }, [state.config, state.workoutDays, state.setTargetTimes]);

  // ── Behind-progress check ──────────────────────────────
  useEffect(() => {
    if (!('Notification' in window)) return;

    const checkBehind = () => {
      if (Notification.permission !== 'granted') return;

      // Throttle: don't re-notify within BEHIND_THROTTLE_MINUTES
      const now = Date.now();
      if (now - lastBehindNotification.current < BEHIND_THROTTLE_MINUTES * 60 * 1000) return;

      const d = new Date();
      const dayName = DAY_NAMES[d.getDay()];
      const nowMinutes = d.getHours() * 60 + d.getMinutes();

      let totalDue = 0;
      let completed = 0;
      let lateCount = 0;

      for (const wk of Object.keys(state.config)) {
        const days = state.workoutDays[wk] || [];
        if (!days.includes(dayName)) continue;

        const exercises = state.config[wk] || [];
        for (const ex of exercises) {
          const times = state.setTargetTimes[ex.id] || [];
          for (let i = 0; i < getExerciseSets(ex); i++) {
            const t = times[i] || '23:59';
            const [h, m] = t.split(':').map(Number);
            const setMin = h * 60 + m;

            if (setMin <= nowMinutes) {
              totalDue++;
              if (isSetChecked(ex.id, i, state.checkedSets)) {
                completed++;
              } else {
                lateCount++;
              }
            }
          }
        }
      }

      if (totalDue === 0 || lateCount === 0) return;
      if (lateCount < 2) return; // Only notify if 2+ sets behind

      const pct = Math.round((completed / totalDue) * 100);
      lastBehindNotification.current = now;

      try {
        new Notification('⏰ Falling Behind!', {
          body: `You've completed ${completed}/${totalDue} scheduled sets (${pct}%). ${lateCount} set${lateCount > 1 ? 's are' : ' is'} overdue. Time to catch up!`,
          icon: '/icon.svg',
          tag: 'snackfit-behind',
          requireInteraction: true,
        });
      } catch (e) {
        // Notification might fail
      }
    };

    const interval = setInterval(checkBehind, BEHIND_CHECK_INTERVAL);
    return () => clearInterval(interval);
  }, [state.config, state.workoutDays, state.setTargetTimes, state.checkedSets]);
}
