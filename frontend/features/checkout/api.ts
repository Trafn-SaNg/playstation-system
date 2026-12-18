import { request } from '@/lib/http/client';
import { authed } from '@/lib/http/authed';
import type { CouponQuote, CustomerProfile, Order, Product } from '@/types';
import type { CreateOrderPayload } from './types';

export const checkoutApi = {
  products: () => request<Product[]>('/products'),
  profile: (token: string) => authed(token).get<CustomerProfile>('/customer/profile'),
  validateCoupon: (code: string, subtotal: number) => request<CouponQuote>('/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  }),
  createOrder: (payload: CreateOrderPayload, token: string) =>
    authed(token).post<Order>('/orders', payload),
};
