import { request } from '@/lib/http/client';
import type { Order } from '@/types';

export const ordersApi = {
  track: (code: string, email: string) => request<Order>(
    `/orders/${encodeURIComponent(code)}?email=${encodeURIComponent(email)}`,
  ),
};
