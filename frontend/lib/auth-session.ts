export type AuthSession = {
  accessToken: string;
  fullName: string;
  roles: string[];
};

const STORAGE_KEY = 'playstation-system-auth-session';
export const AUTH_SESSION_EVENT = 'playstation-system-auth-session-change';

export function readAuthSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as AuthSession | null;
    return value?.accessToken && Array.isArray(value.roles) ? value : null;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function saveAuthSession(session: AuthSession) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(AUTH_SESSION_EVENT));
}

export function clearAuthSession() {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_SESSION_EVENT));
}
