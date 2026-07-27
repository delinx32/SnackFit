import { useState, useEffect, useRef } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import { todayKey, getISOWeeks } from '../utils/dates';

export default function ChartsView() {
  const { state, clearHistory } = useSnackFit();
  const canvasRefs = useRef({});

  const history = state.workoutHistory || [];

  const streak = calculateStreak(history);
  const weeklyData = calculateWeeklyCompletions(history);
  const weightData = calculateWeightProgression(history);

  useEffect(() => {
    // Draw weight charts after render
    requestAnimationFrame(() => {
      for (const [wk, points] of Object.entries(weightData as Record<string, any[]>)) {
        const canvas = canvasRefs.current[wk];
        if (canvas && points.length >= 2) {
          renderWeightChart(canvas, points);
        }
      }
    });
  }, [state.workoutHistory]);

  const weightWorkouts = Object.keys(weightData as any).filter((wk: string) => (weightData as any)[wk].length >= 2);

  // History panel rendering
  const sorted = [...history].sort((a, b) =>
    (b.date || b.isoWeek || b.month || '').localeCompare(a.date || a.isoWeek || a.month || '')
  );

  return (
    <div className="charts-section">
      {/* Streak card */}
      <div className="streak-container">
        <div className="streak-number">{streak}</div>
        <div className="streak-label">
          <strong>Day Streak</strong>
          Consecutive days with completed workouts
        </div>
      </div>

      {/* Weekly completions */}
      {weeklyData.labels.length > 0 ? (
        <div className="chart-card">
          <div className="chart-title">📆 Weekly Workout Days (Last 12 Weeks)</div>
          <div className="chart-bars">
            {(() => {
              const maxVal = Math.max(...weeklyData.values, 1);
              return weeklyData.labels.map((label, i) => (
                <div key={label} className="chart-bar-wrap">
                  <div className="chart-bar-value">{weeklyData.values[i]}</div>
                  <div className="chart-bar" style={{ height: `${Math.max((weeklyData.values[i] / maxVal) * 100, 2)}%` }}></div>
                  <div className="chart-bar-label">{label}</div>
                </div>
              ));
            })()}
          </div>
        </div>
      ) : (
        <div className="chart-card">
          <div className="chart-title">📆 Weekly Workout Days</div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>No data yet. Start working out to see your weekly progress!</p>
        </div>
      )}

      {/* Weight progression charts */}
      {weightWorkouts.map(wk => (
        <div key={wk} className="chart-card">
          <div className="chart-title">🏋️ {wk} — High Weight Progression</div>
          <div className="chart-canvas-wrap">
            <canvas
              ref={(el) => { if (el) canvasRefs.current[wk] = el; }}
              className="weight-chart-canvas"
              width="600"
              height="200"
            ></canvas>
          </div>
        </div>
      ))}

      {/* History section */}
      <div className="chart-card" style={{ marginTop: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          <div className="chart-title" style={{ marginBottom: 0 }}>📋 Workout History</div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button className="btn-sm" onClick={() => exportHistoryCSV(history)}>📊 Export CSV</button>
            <button className="btn-sm danger" onClick={() => { if (confirm('Clear all workout history? This cannot be undone.')) clearHistory(); }}>🗑️ Clear History</button>
          </div>
        </div>
        <HistoryPanel history={history} />
      </div>
    </div>
  );
}

function HistoryPanel({ history }) {
  const [openEntries, setOpenEntries] = useState({});

  const sorted = [...history].sort((a, b) =>
    (b.date || b.isoWeek || b.month || '').localeCompare(a.date || a.isoWeek || a.month || '')
  );

  if (sorted.length === 0) {
    return (
      <div className="history-panel-empty">
        <div className="emoji">📭</div>
        <p>No workout history yet.<br />Start checking sets to build your history!</p>
      </div>
    );
  }

  return (
    <div className="history-panel">
      {sorted.map((entry, idx) => {
        const dateLabel = entry.date || entry.isoWeek || entry.month || '';
        const granularityIcon = entry.granularity === 'daily' ? '📅' : entry.granularity === 'weekly' ? '📆' : '📅';
        const sessionSummaries = (entry.workoutSessions || []).map(s => {
          const short = s.workoutKey.replace('Workout', 'W');
          const pct = s.setsTotal > 0 ? Math.round((s.setsCompleted / s.setsTotal) * 100) : 0;
          return `${short}: ${s.setsCompleted}/${s.setsTotal} (${pct}%)`;
        }).join(' · ');

        const isOpen = openEntries[idx] || false;

        return (
          <div key={entry.id || idx} className={`history-entry${isOpen ? ' open' : ''}`}>
            <div className="history-entry-header" onClick={() => setOpenEntries(prev => ({ ...prev, [idx]: !prev[idx] }))}>
              <span className="history-entry-date">{granularityIcon} {dateLabel}</span>
              <span className="history-entry-summary">{sessionSummaries}</span>
              <span className="history-entry-toggle">▼</span>
            </div>
            <div className="history-entry-detail">
              {(entry.workoutSessions || []).map((s, si) => {
                const short = s.workoutKey.replace('Workout', 'Workout ');
                return (
                  <div key={si} className="history-session">
                    <div className="history-session-header">{short} — {s.setsCompleted}/{s.setsTotal} sets @ {s.reps ?? '?'} reps</div>
                    <div className="history-session-stats">Low: {s.lowWeight ?? '-'} lbs · High: {s.highWeight ?? '-'} lbs</div>
                    {(s.exerciseDetails || []).map((ex, ei) => (
                      <div key={ei} className="history-ex-detail">• {ex.name}: {ex.setsCompleted}/{ex.setsTotal} sets</div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Chart calculations ─────────────────────────────────────

function calculateStreak(history) {
  const dailyEntries = history
    .filter(e => e.granularity === 'daily')
    .sort((a, b) => b.date.localeCompare(a.date));
  if (dailyEntries.length === 0) return 0;

  let streak = 0;
  const today = todayKey();
  const checkDate = new Date(today + 'T00:00:00');

  for (let i = 0; i < 365; i++) {
    const dateStr = checkDate.getFullYear() + '-' + String(checkDate.getMonth() + 1).padStart(2, '0') + '-' + String(checkDate.getDate()).padStart(2, '0');
    const hasEntry = dailyEntries.some(e => e.date === dateStr && (e.workoutSessions || []).some(s => s.setsCompleted > 0));
    if (hasEntry) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      if (i > 0) break;
      checkDate.setDate(checkDate.getDate() - 1);
    }
  }
  return streak;
}

function calculateWeeklyCompletions(history) {
  const labels = [];
  const values = [];
  const now = new Date();
  for (let w = 11; w >= 0; w--) {
    const d = new Date(now);
    d.setDate(d.getDate() - w * 7);
    const dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const wk = getISOWeeks(dateStr);
    const shortLabel = wk.isoWeek.replace('W', '');
    labels.push(shortLabel);
    let count = 0;
    for (const entry of history) {
      if (entry.granularity === 'daily' && entry.date >= wk.weekStart && entry.date <= wk.weekEnd) {
        count++;
      }
    }
    values.push(count);
  }
  return { labels, values };
}

function calculateWeightProgression(history) {
  const result = {};
  const dailyEntries = history
    .filter(e => e.granularity === 'daily')
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const day of dailyEntries) {
    for (const sess of (day.workoutSessions || [])) {
      if (!result[sess.workoutKey]) result[sess.workoutKey] = [];
      if (sess.setsCompleted > 0 && sess.highWeight > 0) {
        result[sess.workoutKey].push({ date: day.date, weight: sess.highWeight });
      }
    }
  }
  return result;
}

function renderWeightChart(canvas, points) {
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  const w = rect.width;
  const h = rect.height;
  const pad = { top: 20, bottom: 24, left: 36, right: 16 };
  const chartW = w - pad.left - pad.right;
  const chartH = h - pad.top - pad.bottom;

  ctx.clearRect(0, 0, w, h);

  if (points.length < 2) {
    ctx.fillStyle = '#8b8fa3';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Not enough data points', w / 2, h / 2);
    return;
  }

  const weights = points.map(p => p.weight);
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const range = maxW - minW || 1;

  ctx.strokeStyle = '#2e3140';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();
    const val = maxW - (range / 4) * i;
    ctx.fillStyle = '#8b8fa3';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(val).toString(), pad.left - 4, y + 3);
  }

  const xStep = chartW / (points.length - 1);
  ctx.beginPath();
  ctx.strokeStyle = '#6c5ce7';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  for (let i = 0; i < points.length; i++) {
    const x = pad.left + i * xStep;
    const y = pad.top + chartH - ((points[i].weight - minW) / range) * chartH;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  for (let i = 0; i < points.length; i++) {
    const x = pad.left + i * xStep;
    const y = pad.top + chartH - ((points[i].weight - minW) / range) * chartH;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#6c5ce7';
    ctx.fill();
  }

  const labelStep = Math.max(1, Math.floor(points.length / 6));
  ctx.fillStyle = '#8b8fa3';
  ctx.font = '9px sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < points.length; i += labelStep) {
    const x = pad.left + i * xStep;
    const label = points[i].date.slice(5);
    ctx.fillText(label, x, h - 4);
  }
  if ((points.length - 1) % labelStep !== 0) {
    const x = pad.left + (points.length - 1) * xStep;
    ctx.fillText(points[points.length - 1].date.slice(5), x, h - 4);
  }
}

// ── CSV Export ─────────────────────────────────────────────

function exportHistoryCSV(history) {
  if (!history || history.length === 0) return;

  const rows = [['Date', 'Granularity', 'Workout', 'Reps', 'Low Weight', 'High Weight',
    'Sets Completed', 'Sets Total', 'Exercise', 'Exercise Sets Completed', 'Exercise Sets Total']];
  const sorted = [...history].sort((a, b) => (a.date || a.isoWeek || a.month || '').localeCompare(b.date || b.isoWeek || b.month || ''));
  for (const entry of sorted) {
    const dateLabel = entry.date || entry.isoWeek || entry.month || '';
    const granularity = entry.granularity;
    for (const sess of (entry.workoutSessions || [])) {
      if (sess.exerciseDetails && sess.exerciseDetails.length > 0) {
        for (const ex of sess.exerciseDetails) {
          rows.push([dateLabel, granularity, sess.workoutKey, sess.reps ?? '', sess.lowWeight ?? '',
            sess.highWeight ?? '', sess.setsCompleted ?? '', sess.setsTotal ?? '', ex.name,
            ex.setsCompleted, ex.setsTotal]);
        }
      } else {
        rows.push([dateLabel, granularity, sess.workoutKey, sess.endReps ?? sess.reps ?? '',
          sess.endLowWeight ?? sess.lowWeight ?? '', sess.endHighWeight ?? sess.highWeight ?? '',
          sess.totalSetsCompleted ?? sess.setsCompleted ?? '', '', '', '', '']);
      }
    }
  }
  const csv = rows.map(r => r.map(c => {
    const s = String(c);
    return s.includes(',') || s.includes('"') || s.includes('\n') ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'snackfit-history-' + todayKey() + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
