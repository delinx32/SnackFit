import { useState, useEffect } from 'react';
import { useSnackFit } from '../hooks/useSnackFit';
import AuthModal from './AuthModal';

interface HeaderProps {
  onImportExport: () => void;
  userInitial?: string;
  userAvatarUrl?: string;
  isSignedIn?: boolean;
}

export default function Header({ onImportExport, userInitial, userAvatarUrl, isSignedIn }: HeaderProps) {
  const { state, toggleTheme, setActiveWorkout, syncState, refreshNow, supabaseConfigured } = useSnackFit();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const syncTitle = syncState.status === 'syncing'
    ? 'Syncing…'
    : syncState.status === 'error'
      ? 'Sync error — click to retry'
      : syncState.lastSyncedAt
        ? `Last synced ${syncState.lastSyncedAt.toLocaleTimeString()}`
        : 'Click to sync now';

  const syncIcon = syncState.status === 'syncing' ? '🔄'
    : syncState.status === 'error' ? '⚠️'
    : '☁️';

  return (
    <header className="header">
      <span className="header-logo">🥗 SnackFit</span>
      <div className="header-spacer"></div>
      {!supabaseConfigured && (
        <span
          className="supabase-warning"
          title="Supabase not configured — cloud sync is disabled. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env"
          aria-label="Supabase not configured"
        >
          🔌 Offline
        </span>
      )}
      {isSignedIn && supabaseConfigured && (
        <button
          className={`icon-btn sync-btn${syncState.status === 'syncing' ? ' spinning' : ''}`}
          onClick={refreshNow}
          title={syncTitle}
          aria-label="Sync data"
        >
          {syncIcon}
        </button>
      )}
      <button className="icon-btn" onClick={() => setActiveWorkout('__charts__')} title="Workout History" aria-label="History">📊</button>
      <button className="icon-btn" onClick={onImportExport} title="Import / Export Data" aria-label="Import/Export">📋</button>
      <button className="icon-btn" onClick={toggleTheme} title="Toggle light/dark theme" aria-label="Toggle theme">
        {state.theme === 'dark' ? '☀️' : '🌙'}
      </button>
      <button
        className={`icon-btn auth-header-btn${isSignedIn ? ' signed-in' : ''}`}
        onClick={() => setAuthModalOpen(true)}
        title={isSignedIn ? 'Account' : 'Sign in'}
        aria-label={isSignedIn ? 'Account' : 'Sign in'}
      >
        {isSignedIn && userAvatarUrl ? (
          <img src={userAvatarUrl} alt="" className="auth-header-avatar" />
        ) : isSignedIn && userInitial ? (
          <span className="auth-header-initial">{userInitial}</span>
        ) : (
          '🔑'
        )}
      </button>
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </header>
  );
}
