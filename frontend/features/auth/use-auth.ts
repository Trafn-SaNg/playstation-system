'use client';

import { useEffect, useState } from 'react';
import { AUTH_SESSION_EVENT, clearAuthSession, readAuthSession, type AuthSession } from './session';

export function useAuth() {
  const [session, setSession] = useState<AuthSession | null>(null);
  useEffect(() => {
    const sync = () => setSession(readAuthSession());
    sync();
    window.addEventListener(AUTH_SESSION_EVENT, sync);
    return () => window.removeEventListener(AUTH_SESSION_EVENT, sync);
  }, []);
  return { session, logout: clearAuthSession };
}
