export type AuthSession = {
  accessToken: string;
  fullName: string;
  roles: string[];
};

const STORAGE_KEY = 'playstation-system-auth-session';
export const AUTH_SESSION_EVENT = 'playstation-system-auth-session-change';

function valid(value: AuthSession | null): value is AuthSession {
  return Boolean(value?.accessToken && Array.isArray(value.roles));
}

export function readAuthSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const current = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as AuthSession | null;
    if (valid(current)) return current;
    const legacy = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as AuthSession | null;
    localStorage.removeItem(STORAGE_KEY);
    if (!valid(legacy)) return null;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(legacy));
    return legacy;
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function saveAuthSession(session: AuthSession) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_SESSION_EVENT));
}

export function clearAuthSession() {
  sessionStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_SESSION_EVENT));
}
