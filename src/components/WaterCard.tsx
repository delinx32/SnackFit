import { useSnackFit } from '../hooks/useSnackFit';
import { todayKey } from '../utils/dates';

interface WaterCardProps {
  scheduleId: string;
  index: number;
  time: string;
}

function formatTime12h(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  const ampm = h < 12 ? 'AM' : 'PM';
  return `${hour12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export default function WaterCard({ scheduleId, index, time }: WaterCardProps) {
  const { state, toggleWaterCard } = useSnackFit();
  const dateKey = todayKey();
  const checked = !!(state.waterChecked[dateKey] && state.waterChecked[dateKey][scheduleId] && state.waterChecked[dateKey][scheduleId][index]);

  return (
    <div className={`water-card${checked ? ' completed' : ''}`}>
      <div className="water-card-content">
        <div className="water-card-info">
          <span className="water-card-emoji">💧</span>
          <div>
            <div className="water-card-title">Drink Water</div>
            <div className="water-card-time">⏰ {formatTime12h(time)}</div>
          </div>
        </div>
        <button
          className={`water-card-check${checked ? ' done' : ''}`}
          onClick={() => toggleWaterCard(scheduleId, index)}
          aria-label={checked ? 'Mark water as not done' : 'Mark water as done'}
        >
          {checked ? '✅' : '⬜'}
        </button>
      </div>
    </div>
  );
}
