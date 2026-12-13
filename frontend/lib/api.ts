import type { AdminAnalytics, AdminReview, AffiliateProgram, AffiliateQuote, ChatConversation, Coupon, CouponQuote, CustomerProfile, Dashboard, InventoryItem, InventoryMovement, LoyaltySummary, MarketingCampaign, Order, OrderStatus, Product, PurchaseOrder, Review, SerialNumber, Supplier, SupportTicket, WarrantyClaim } from './types';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type') && !(init?.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      signal: init?.signal ?? AbortSignal.timeout(15_000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new Error('Máy chủ phản hồi quá lâu. Vui lòng thử lại.');
    }
    throw new Error('Không thể kết nối máy chủ PlayStation System tại localhost:8080.');
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
      ? body.message
      : 'Yêu cầu thất bại';
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  products: () => request<Product[]>('/products'),
  product: (slug: string) => request<Product>(`/products/${slug}`),
  reviews: (slug: string) => request<Review[]>(`/products/${slug}/reviews`),
  createReview: (slug: string, payload: unknown) => request<Review>(`/products/${slug}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),
  createOrder: (payload: unknown) => request<Order>('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  order: (code: string, email: string) => request<Order>(`/orders/${encodeURIComponent(code)}?email=${encodeURIComponent(email)}`),
  validateCoupon: (code: string, subtotal: number) => request<CouponQuote>('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, subtotal }) }),
  coupons: () => request<Coupon[]>('/coupons'),
  login: (email: string, password: string) => request<{ accessToken: string; fullName: string; roles: string[] }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (payload: { fullName: string; email: string; password: string; phone: string }) => request<{ accessToken: string; fullName: string; roles: string[] }>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  customerProfile: (token: string) => request<CustomerProfile>('/customer/profile', { headers: { Authorization: `Bearer ${token}` } }),
  customerLoyalty: (token: string) => request<LoyaltySummary>('/customer/loyalty', { headers: { Authorization: `Bearer ${token}` } }),
  updateCustomerProfile: (token: string, payload: unknown) => request<CustomerProfile>('/customer/profile', { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  customerOrders: (token: string) => request<Order[]>('/customer/orders', { headers: { Authorization: `Bearer ${token}` } }),
  customerReviews: (token: string) => request<AdminReview[]>('/customer/reviews', { headers: { Authorization: `Bearer ${token}` } }),
  cancelCustomerOrder: (token: string, id: string) => request<Order>(`/customer/orders/${id}/cancel`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } }),
  createCustomerReview: (token: string, orderId: string, payload: { sku: string; rating: number; title: string; comment: string }) => request<AdminReview>(`/customer/orders/${orderId}/reviews`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  customerClaims: (token: string) => request<WarrantyClaim[]>('/customer/warranty-claims', { headers: { Authorization: `Bearer ${token}` } }),
  customerTickets: (token: string) => request<SupportTicket[]>('/customer/support-tickets', { headers: { Authorization: `Bearer ${token}` } }),
  customerChats: (token: string) => request<ChatConversation[]>('/customer/chats', { headers: { Authorization: `Bearer ${token}` } }),
  startCustomerChat: (token: string, payload: unknown) => request<ChatConversation>('/customer/chats', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  sendCustomerChatMessage: (token: string, id: string, message: string) => request<ChatConversation>(`/customer/chats/${id}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ message }) }),
  readCustomerChat: (token: string, id: string) => request<ChatConversation>(`/customer/chats/${id}/read`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } }),
  lookupWarranty: (serial: string) => request<SerialNumber>(`/warranty/${encodeURIComponent(serial)}`),
  createWarrantyClaim: (payload: unknown) => request<WarrantyClaim>('/warranty/claims', { method: 'POST', body: JSON.stringify(payload) }),
  createSupportTicket: (payload: unknown) => request<SupportTicket>('/support/tickets', { method: 'POST', body: JSON.stringify(payload) }),
  lookupSupportTicket: (code: string, email: string) => request<SupportTicket>(`/support/tickets/${encodeURIComponent(code)}?email=${encodeURIComponent(email)}`),
  dashboard: (token: string) => request<Dashboard>('/admin/dashboard', { headers: { Authorization: `Bearer ${token}` } }),
  analytics: (token: string, days: 1 | 7 | 30 | 60) => request<AdminAnalytics>(`/admin/analytics?days=${days}`, { headers: { Authorization: `Bearer ${token}` } }),
  inventory: (token: string) => request<InventoryItem[]>('/admin/inventory', { headers: { Authorization: `Bearer ${token}` } }),
  inventoryMovements: (token: string, sku = '', warehouseCode = '', limit = 50) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (sku) params.set('sku', sku);
    if (warehouseCode) params.set('warehouseCode', warehouseCode);
    return request<InventoryMovement[]>(`/admin/inventory/movements?${params}`, { headers: { Authorization: `Bearer ${token}` } });
  },
  orders: (token: string) => request<Order[]>('/admin/orders', { headers: { Authorization: `Bearer ${token}` } }),
  adminReviews: (token: string) => request<AdminReview[]>('/admin/reviews', { headers: { Authorization: `Bearer ${token}` } }),
  replyReview: (token: string, id: string, reply: string) => request<AdminReview>(`/admin/reviews/${id}/reply`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ reply }) }),
  adminProducts: (token: string) => request<Product[]>('/admin/products', { headers: { Authorization: `Bearer ${token}` } }),
  createProduct: (token: string, payload: unknown) => request<Product>('/admin/products', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  updateProduct: (token: string, id: string, payload: unknown) => request<Product>(`/admin/products/${id}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  archiveProduct: (token: string, id: string) => request<void>(`/admin/products/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }),
  setProductActive: (token: string, id: string, active: boolean) => request<Product>(`/admin/products/${id}/status`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ active }) }),
  uploadProductImage: (token: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ url: string }>('/admin/media/images', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
  },
  marketingCampaigns: (token: string) => request<MarketingCampaign[]>('/admin/marketing/campaigns', { headers: { Authorization: `Bearer ${token}` } }),
  createMarketingCampaign: (token: string, payload: unknown) => request<MarketingCampaign>('/admin/marketing/campaigns', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  updateMarketingCampaign: (token: string, id: string, payload: unknown) => request<MarketingCampaign>(`/admin/marketing/campaigns/${id}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  archiveMarketingCampaign: (token: string, id: string) => request<void>(`/admin/marketing/campaigns/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }),
  affiliates: (token: string) => request<AffiliateProgram[]>('/admin/affiliates', { headers: { Authorization: `Bearer ${token}` } }),
  createAffiliate: (token: string, payload: unknown) => request<AffiliateProgram>('/admin/affiliates', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  updateAffiliate: (token: string, id: string, payload: unknown) => request<AffiliateProgram>(`/admin/affiliates/${id}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  archiveAffiliate: (token: string, id: string) => request<void>(`/admin/affiliates/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }),
  affiliateQuote: (productId: string, price: number) => request<AffiliateQuote>(`/affiliates/products/${encodeURIComponent(productId)}/quote?price=${encodeURIComponent(String(price))}`),
  serials: (token: string, sku = '') => request<SerialNumber[]>(`/admin/serials${sku ? `?sku=${encodeURIComponent(sku)}` : ''}`, { headers: { Authorization: `Bearer ${token}` } }),
  addSerials: (token: string, payload: { sku: string; warehouseCode: string; serialNumbers: string[] }) => request<SerialNumber[]>('/admin/serials', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  suppliers: (token: string) => request<Supplier[]>('/admin/suppliers', { headers: { Authorization: `Bearer ${token}` } }),
  createSupplier: (token: string, payload: unknown) => request<Supplier>('/admin/suppliers', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  purchaseOrders: (token: string) => request<PurchaseOrder[]>('/admin/purchase-orders', { headers: { Authorization: `Bearer ${token}` } }),
  createPurchaseOrder: (token: string, payload: unknown) => request<PurchaseOrder>('/admin/purchase-orders', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  receivePurchaseOrder: (token: string, id: string, payload: unknown) => request<PurchaseOrder>(`/admin/purchase-orders/${id}/receive`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  adjustInventory: (token: string, payload: { sku: string; warehouseCode: string; quantityChange: number; note: string }) => request('/admin/inventory', { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  updateOrderStatus: (token: string, id: string, status: OrderStatus) => request<Order>(`/admin/orders/${id}/status`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ status }) }),
  customers: (token: string) => request<CustomerProfile[]>('/admin/customer-care/customers', { headers: { Authorization: `Bearer ${token}` } }),
  warrantyClaims: (token: string) => request<WarrantyClaim[]>('/admin/customer-care/warranty-claims', { headers: { Authorization: `Bearer ${token}` } }),
  updateWarrantyClaim: (token: string, id: string, payload: unknown) => request<WarrantyClaim>(`/admin/customer-care/warranty-claims/${id}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  supportTickets: (token: string) => request<SupportTicket[]>('/admin/customer-care/support-tickets', { headers: { Authorization: `Bearer ${token}` } }),
  updateSupportTicket: (token: string, id: string, payload: unknown) => request<SupportTicket>(`/admin/customer-care/support-tickets/${id}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) }),
  adminChats: (token: string) => request<ChatConversation[]>('/admin/chats', { headers: { Authorization: `Bearer ${token}` } }),
  sendAdminChatMessage: (token: string, id: string, message: string) => request<ChatConversation>(`/admin/chats/${id}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ message }) }),
  readAdminChat: (token: string, id: string) => request<ChatConversation>(`/admin/chats/${id}/read`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } }),
  updateChatStatus: (token: string, id: string, status: 'OPEN' | 'CLOSED') => request<ChatConversation>(`/admin/chats/${id}/status`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ status }) }),
};
