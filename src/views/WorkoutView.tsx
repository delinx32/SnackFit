import { useSnackFit } from '../hooks/useSnackFit';
import ExerciseCard from '../components/ExerciseCard';

export default function WorkoutView() {
  const { state } = useSnackFit();

  const exercises = state.config[state.activeWorkout] || [];

  // Sort by earliest set time when not in edit mode
  const sorted = state.editMode ? exercises : [...exercises].sort((a, b) => {
    const ta = (state.setTargetTimes[a.id] || ['23:59']).reduce((min, t) => t < min ? t : min, '23:59');
    const tb = (state.setTargetTimes[b.id] || ['23:59']).reduce((min, t) => t < min ? t : min, '23:59');
    return ta.localeCompare(tb);
  });

  if (exercises.length === 0 && !state.editMode) {
    return (
      <div className="exercise-list">
        <div className="empty-state">
          <div className="emoji">🏋️</div>
          <p>No exercises configured for this workout.<br />Use the Import modal or Edit mode to add exercises.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="exercise-list">
      {sorted.map((ex, idx) => (
        <ExerciseCard
          key={ex.id}
          exercise={ex}
          workoutKey={state.activeWorkout}
          index={idx}
          isFirst={idx === 0}
          isLast={idx === sorted.length - 1}
          isTodayView={false}
        />
      ))}
    </div>
  );
}
