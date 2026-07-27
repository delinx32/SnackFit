import { useState, useEffect } from 'react';
import Modal from './Modal';
import type { User } from '@supabase/supabase-js';
import { signInWithGoogle, signOut, onAuthStateChange, getCurrentUser } from '../data/auth';

export default function AuthModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Listen to auth state changes
  useEffect(() => {
    const subscription = onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Check initial session
    getCurrentUser().then((u) => {
      setUser(u);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleGoogleSignIn = async () => {
    setActionLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      // Page will redirect to Google, so we won't reach here on success
    } catch (e: any) {
      setError(e.message || 'Failed to sign in with Google');
      setActionLoading(false);
    }
  };

  const handleSignOut = async () => {
    setActionLoading(true);
    setError(null);
    try {
      await signOut();
      setUser(null);
    } catch (e: any) {
      setError(e.message || 'Failed to sign out');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Modal open={isOpen} onClose={onClose} maxWidth="380px">
      <div className="auth-modal">
        <h2 className="auth-modal-title">Account</h2>

        {loading ? (
          <div className="auth-loading">
            <div className="auth-spinner" />
            <p>Loading…</p>
          </div>
        ) : user ? (
          /* ── Signed In ──────────────────────────────────── */
          <div className="auth-user-info">
            <div className="auth-user-avatar">
              {user.user_metadata?.avatar_url ? (
                <img
                  src={user.user_metadata.avatar_url}
                  alt={user.user_metadata?.full_name || user.email || 'User'}
                  className="auth-avatar-img"
                />
              ) : (
                <div className="auth-avatar-fallback">
                  {(user.user_metadata?.full_name || user.email || 'U')[0].toUpperCase()}
                </div>
              )}
            </div>
            <div className="auth-user-details">
              {user.user_metadata?.full_name && (
                <p className="auth-user-name">{user.user_metadata.full_name}</p>
              )}
              <p className="auth-user-email">{user.email}</p>
            </div>
            <button
              className="auth-btn auth-signout-btn"
              onClick={handleSignOut}
              disabled={actionLoading}
            >
              {actionLoading ? 'Signing out…' : 'Sign Out'}
            </button>
          </div>
        ) : (
          /* ── Signed Out ─────────────────────────────────── */
          <div className="auth-signin">
            <p className="auth-description">
              Sign in to sync your data across devices and back it up securely.
            </p>
            <button
              className="auth-btn auth-google-btn"
              onClick={handleGoogleSignIn}
              disabled={actionLoading}
            >
              <svg className="auth-google-icon" viewBox="0 0 24 24" width="20" height="20">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              {actionLoading ? 'Signing in…' : 'Sign in with Google'}
            </button>
            {error && <p className="auth-error">{error}</p>}
          </div>
        )}

        <button className="auth-close-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
