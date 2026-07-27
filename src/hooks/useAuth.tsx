import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import {
  signInWithGoogle,
  signOut as authSignOut,
  getCurrentUser,
  getCurrentSession,
  onAuthStateChange,
  linkDeviceData,
} from '../data/auth';
import { setCachedUser } from '../data/supabase';

// ── Context Type ───────────────────────────────────────────

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ── Provider ───────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize auth state
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const [currentUser, currentSession] = await Promise.all([
          getCurrentUser(),
          getCurrentSession(),
        ]);

        if (!cancelled) {
          setUser(currentUser);
          setSession(currentSession);

          // Update the cached user ID for storage layer
          if (currentUser) {
            setCachedUser(currentUser.id);
            // Link device data on first sign-in
            await linkDeviceData(currentUser.id);
          } else {
            setCachedUser(null);
          }

          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setCachedUser(null);
          setLoading(false);
        }
      }
    }

    init();

    // Listen for auth changes
    const subscription = onAuthStateChange(async (event, newSession) => {
      if (cancelled) return;

      const newUser = newSession?.user ?? null;
      setUser(newUser);
      setSession(newSession);

      if (event === 'SIGNED_IN' && newUser) {
        setCachedUser(newUser.id);
        await linkDeviceData(newUser.id);
      } else if (event === 'SIGNED_OUT') {
        setCachedUser(null);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const handleSignOut = useCallback(async () => {
    await authSignOut();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        signInWithGoogle: handleSignIn,
        signOut: handleSignOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook ───────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
