import { useState, useEffect } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import { todayKey } from '../utils/dates';
import Modal from './Modal';

export default function ImportExportModal({ isOpen, onClose }) {
  const { state, importConfig } = useSnackFit();
  const [textarea, setTextarea] = useState('');
  const [status, setStatus] = useState({ msg: '', type: '' });

  useEffect(() => {
    if (isOpen) {
      setTextarea(JSON.stringify(state.config, null, 2));
      setStatus({ msg: '', type: '' });
    }
  }, [isOpen, state.config]);

  const handleClose = () => {
    onClose();
    setStatus({ msg: '', type: '' });
  };

  const handleImport = () => {
    const raw = textarea.trim();
    if (!raw) {
      setStatus({ msg: 'Please paste a valid JSON config.', type: 'error' });
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        throw new Error('Config must be a JSON object with workout keys (e.g., {"WorkoutA": [...]})');
      }
      const keys = Object.keys(parsed);
      if (keys.length === 0) {
        throw new Error('Config must have at least one workout key.');
      }
      for (const key of keys) {
        if (!Array.isArray(parsed[key])) {
          throw new Error(`Workout "${key}" must be an array of exercises.`);
        }
        for (const ex of parsed[key]) {
          if (!ex.id || !ex.name) {
            throw new Error(`Each exercise in "${key}" must have at least "id" and "name" fields.`);
          }
        }
      }
      importConfig(parsed);
      setStatus({ msg: '✅ Config imported successfully!', type: 'success' });
      setTimeout(handleClose, 1200);
    } catch (e) {
      setStatus({ msg: `❌ Invalid JSON: ${e.message}`, type: 'error' });
    }
  };

  const handleExportConfig = () => {
    const json = JSON.stringify(state.config, null, 2);
    downloadJSON(json, 'snackfit-config.json');
    setStatus({ msg: '📤 Config exported!', type: 'success' });
  };

  const handleExportFull = () => {
    const backup = {
      config: state.config,
      workoutState: state.workoutState,
      workoutDays: state.workoutDays,
      exerciseWeightPrefs: state.exerciseWeightPrefs,
      setTargetTimes: state.setTargetTimes,
      lastCompletedByDay: state.lastCompletedByDay,
      checkedSets: state.checkedSets,
      activeWorkout: state.activeWorkout,
      theme: state.theme,
      progressDate: state.progressDate,
      workoutHistory: state.workoutHistory,
      lastCompressMonth: state.lastCompressMonth,
      exportedAt: new Date().toISOString(),
      version: 4,
    };
    const json = JSON.stringify(backup, null, 2);
    downloadJSON(json, `snackfit-full-backup-${todayKey()}.json`);
    setStatus({ msg: '📦 Full backup exported!', type: 'success' });
  };

  const handleExportCSV = () => {
    const history = state.workoutHistory || [];
    const rows: string[][] = [['Date', 'Granularity', 'Workout', 'Reps', 'Low Weight', 'High Weight',
      'Sets Completed', 'Sets Total', 'Exercise', 'Exercise Sets Completed', 'Exercise Sets Total']];
    const sorted = [...history].sort((a, b) => (a.date || a.isoWeek || a.month || '').localeCompare(b.date || b.isoWeek || b.month || ''));
    for (const entry of sorted) {
      const dateLabel = entry.date || entry.isoWeek || entry.month || '';
      const granularity = entry.granularity;
      for (const sess of (entry.workoutSessions || [])) {
        if (sess.exerciseDetails && sess.exerciseDetails.length > 0) {
          for (const ex of sess.exerciseDetails) {
            rows.push([dateLabel, granularity, String(sess.workoutKey), String(sess.reps ?? ''),
              String(sess.lowWeight ?? ''), String(sess.highWeight ?? ''),
              String(sess.setsCompleted ?? ''), String(sess.setsTotal ?? ''), String(ex.name),
              String(ex.setsCompleted), String(ex.setsTotal)]);
          }
        } else {
          rows.push([dateLabel, granularity, String(sess.workoutKey),
            String(sess.endReps ?? sess.reps ?? ''), String(sess.endLowWeight ?? sess.lowWeight ?? ''),
            String(sess.endHighWeight ?? sess.highWeight ?? ''),
            String(sess.totalSetsCompleted ?? sess.setsCompleted ?? ''), '', '', '', '']);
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
    setStatus({ msg: '📊 CSV exported!', type: 'success' });
  };

  return (
    <Modal open={isOpen} onClose={handleClose} maxWidth="560px">
      <h2>📋 Import / Export Data</h2>
      <textarea
        value={textarea}
        onChange={(e) => setTextarea(e.target.value)}
        placeholder="Paste your JSON workout config here..."
      />
      <div className="modal-actions">
        <button className="btn primary" onClick={handleImport}>✅ Apply Import</button>
        <button className="btn" onClick={handleExportConfig}>📤 Export Config</button>
        <button className="btn" onClick={handleExportFull}>📦 Export Full Backup</button>
        <button className="btn" onClick={handleExportCSV}>📊 Export CSV</button>
        <button className="btn" onClick={handleClose}>Close</button>
      </div>
      {status.msg && (
        <div className={`modal-status show ${status.type}`}>{status.msg}</div>
      )}
    </Modal>
  );
}

function downloadJSON(jsonString, filename) {
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
