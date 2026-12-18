import { request } from '@/lib/http/client';
import type { Product } from '@/types';

export const catalogApi = {
  list: () => request<Product[]>('/products'),
};
