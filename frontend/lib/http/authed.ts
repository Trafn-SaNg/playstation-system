import { request } from './client';

export function authed(token: string) {
  const withAuth = (init?: RequestInit): RequestInit => ({
    ...init,
    headers: {
      ...Object.fromEntries(new Headers(init?.headers).entries()),
      Authorization: `Bearer ${token}`,
    },
  });

  return {
    get: <T>(path: string, init?: RequestInit) => request<T>(path, withAuth(init)),
    post: <T>(path: string, body?: unknown, init?: RequestInit) => request<T>(path, withAuth({
      ...init,
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    })),
    put: <T>(path: string, body?: unknown, init?: RequestInit) => request<T>(path, withAuth({
      ...init,
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
    })),
    patch: <T>(path: string, body?: unknown, init?: RequestInit) => request<T>(path, withAuth({
      ...init,
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body),
    })),
    delete: <T>(path: string, init?: RequestInit) => request<T>(path, withAuth({ ...init, method: 'DELETE' })),
  };
}
