import { authed } from '@/lib/http/authed';
import { request } from '@/lib/http/client';
import type {
  AdminReview,
  Coupon,
  CustomerProfile,
  LoyaltySummary,
  Order,
  Product,
  SupportTicket,
  WarrantyClaim,
} from '@/types';

export const accountApi = {
  profile: (token: string) => authed(token).get<CustomerProfile>('/customer/profile'),
  updateProfile: (token: string, payload: unknown) => authed(token).patch<CustomerProfile>('/customer/profile', payload),
  loyalty: (token: string) => authed(token).get<LoyaltySummary>('/customer/loyalty'),
  orders: (token: string) => authed(token).get<Order[]>('/customer/orders'),
  cancelOrder: (token: string, id: string) => authed(token).patch<Order>(`/customer/orders/${id}/cancel`),
  reviews: (token: string) => authed(token).get<AdminReview[]>('/customer/reviews'),
  reviewOrder: (token: string, orderId: string, payload: { sku: string; rating: number; title: string; comment: string }) => (
    authed(token).post<AdminReview>(`/customer/orders/${orderId}/reviews`, payload)
  ),
  warrantyClaims: (token: string) => authed(token).get<WarrantyClaim[]>('/customer/warranty-claims'),
  supportTickets: (token: string) => authed(token).get<SupportTicket[]>('/customer/support-tickets'),
  products: () => request<Product[]>('/products'),
  coupons: () => request<Coupon[]>('/coupons'),
};
