import { useState, useEffect, useCallback, useRef } from 'react';

interface RestTimerProps {
  defaultSeconds?: number;
}

export default function RestTimer({ defaultSeconds = 60 }: RestTimerProps) {
  const [active, setActive] = useState(false);
  const [seconds, setSeconds] = useState(defaultSeconds);
  const [customSeconds, setCustomSeconds] = useState(defaultSeconds);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const start = useCallback((secs?: number) => {
    const s = secs ?? customSeconds;
    setSeconds(s);
    setActive(true);
  }, [customSeconds]);

  const stop = useCallback(() => {
    setActive(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (active && seconds > 0) {
      intervalRef.current = setInterval(() => {
        setSeconds((prev) => {
          if (prev <= 1) {
            setActive(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [active]);

  // Expose start/stop globally via custom event
  useEffect(() => {
    const onStart = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      start(detail?.seconds);
    };
    const onStop = () => stop();
    window.addEventListener('resttimer:start', onStart);
    window.addEventListener('resttimer:stop', onStop);
    return () => {
      window.removeEventListener('resttimer:start', onStart);
      window.removeEventListener('resttimer:stop', onStop);
    };
  }, [start, stop]);

  if (!active) return null;

  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const display = `${minutes}:${String(secs).padStart(2, '0')}`;
  const pct = ((customSeconds - seconds) / customSeconds) * 100;

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 90,
      background: 'var(--bg-card)',
      border: '2px solid var(--accent)',
      borderRadius: 'var(--radius)',
      padding: '12px 24px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      minWidth: '280px',
    }}>
      <span style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--accent)', minWidth: '60px', textAlign: 'center' }}>
        {display}
      </span>
      <div style={{ flex: 1, height: '6px', background: 'var(--progress-bg)', borderRadius: '3px', overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: 'linear-gradient(90deg, var(--accent), #a29bfe)',
          borderRadius: '3px',
          transition: 'width 1s linear',
        }} />
      </div>
      <div style={{ display: 'flex', gap: '4px' }}>
        <button
          className="btn-sm"
          onClick={() => start(customSeconds)}
          title="Restart timer"
        >🔄</button>
        <button
          className="btn-sm"
          onClick={stop}
          title="Dismiss timer"
        >✕</button>
      </div>
      <select
        value={customSeconds}
        onChange={(e) => setCustomSeconds(Number(e.target.value))}
        style={{
          background: 'var(--bg-input)',
          border: '1px solid var(--border)',
          borderRadius: '6px',
          color: 'var(--text)',
          padding: '2px 4px',
          fontSize: '0.7rem',
          fontFamily: 'var(--font)',
        }}
      >
        <option value={30}>30s</option>
        <option value={60}>60s</option>
        <option value={90}>90s</option>
        <option value={120}>2m</option>
        <option value={180}>3m</option>
        <option value={300}>5m</option>
      </select>
    </div>
  );
}

// Helper to trigger the timer from anywhere
export function triggerRestTimer(seconds?: number) {
  window.dispatchEvent(new CustomEvent('resttimer:start', { detail: { seconds } }));
}

export function stopRestTimer() {
  window.dispatchEvent(new CustomEvent('resttimer:stop'));
}
