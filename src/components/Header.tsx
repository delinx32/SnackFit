import { useSnackFit } from '../hooks/useSnackFit';

interface HeaderProps {
  onImportExport: () => void;
}

export default function Header({ onImportExport }: HeaderProps) {
  const { state, toggleTheme, setActiveWorkout } = useSnackFit();

  return (
    <header className="header">
      <span className="header-logo">🥗 SnackFit</span>
      <div className="header-spacer"></div>
      <button className="icon-btn" onClick={() => setActiveWorkout('__charts__')} title="Workout History" aria-label="History">📊</button>
      <button className="icon-btn" onClick={onImportExport} title="Import / Export Data" aria-label="Import/Export">📋</button>
      <button className="icon-btn" onClick={toggleTheme} title="Toggle light/dark theme" aria-label="Toggle theme">
        {state.theme === 'dark' ? '☀️' : '🌙'}
      </button>
    </header>
  );
}
