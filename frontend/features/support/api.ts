import { authed } from '@/lib/http/authed';
import { request } from '@/lib/http/client';
import type { SupportTicket, WarrantyClaim, WarrantyLookup } from '@/types';

export const supportApi = {
  lookupWarranty: (serial: string) => request<WarrantyLookup>(`/warranty/${encodeURIComponent(serial)}`),
  createWarrantyClaim: (payload: unknown, token?: string) => token
    ? authed(token).post<WarrantyClaim>('/warranty/claims', payload)
    : request<WarrantyClaim>('/warranty/claims', { method: 'POST', body: JSON.stringify(payload) }),
  createTicket: (payload: unknown, token?: string) => token
    ? authed(token).post<SupportTicket>('/support/tickets', payload)
    : request<SupportTicket>('/support/tickets', { method: 'POST', body: JSON.stringify(payload) }),
  lookupTicket: (code: string, email: string) => request<SupportTicket>(
    `/support/tickets/${encodeURIComponent(code)}?email=${encodeURIComponent(email)}`,
  ),
};
