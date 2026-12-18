import { request } from '@/lib/http/client';
import type { AuthSession } from './session';

export const authApi = {
  login: (email: string, password: string) => request<AuthSession>('/auth/login', {
    method: 'POST', body: JSON.stringify({ email, password }),
  }),
  register: (payload: { fullName: string; email: string; password: string; phone: string }) => request<AuthSession>('/auth/register', {
    method: 'POST', body: JSON.stringify(payload),
  }),
};
