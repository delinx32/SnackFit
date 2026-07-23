<!-- markdownlint-disable-file -->
# SnackFit — Enhancement Tracking

## Suggested Next Work (from 2026-07-22)

| # | Task | Priority | Status |
|---|------|----------|--------|
| 1 | Workout History & Stats Dashboard | High | 🔲 |
| 2 | PWA Support (Offline + Installable) | High | 🔲 |
| 3 | Rest Timer Between Sets | Medium | 🔲 |
| 4 | Daily Reminder Notification | Medium | 🔲 |
| 5 | Visual Workout Builder (edit/delete/add/reorder) | Medium | ✅ Complete |

## Current Session

- **2026-07-22 A**: Implementing #5 — exercise edit/delete/add/reorder in the workout builder. ✅ Done.
  - Added edit mode toggle button (✏️ Edit Workout / ✅ Done Editing)
  - Added delete button (🗑️) per exercise with confirmation dialog
  - Added reorder buttons (▲ ▼) per exercise with first/last disable
  - Added "➕ Add Exercise" button with inline form (name, sets, target, desc)
  - Edit mode visually distinguishes cards with yellow border
  - Set checkboxes blocked during edit mode to prevent accidental toggling
  - Escape key exits add form, then edit mode, then modal (layered dismiss)
  - Edit mode exits on day rollover

- **2026-07-22 B**: Progressive overload system — per-workout rep/weight tracking with Advance button. ✅ Done.
  - Replaced global weight+rep model with per-workout `workoutState` ({ currentReps, lowWeight, highWeight })
  - Removed per-exercise weight/rep inputs; cards now show workout-level rep target
  - Added "⚡ Advance" button with confirmation dialog
  - Progression: 11→12→...→15 reps, then reset to 11 +5 lbs weight
  - Each workout (A/B/C) tracks independent rep/weight state
  - Backward compatible: v1 localStorage data auto-migrates to v2 format
