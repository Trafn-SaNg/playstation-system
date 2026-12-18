import { request } from '@/lib/http/client';
import type { AffiliateQuote, Product, Review } from '@/types';

export const productApi = {
  get: (slug: string) => request<Product>(`/products/${encodeURIComponent(slug)}`),
  reviews: (slug: string) => request<Review[]>(`/products/${encodeURIComponent(slug)}/reviews`),
  affiliateQuote: (productId: string, price: number, signal?: AbortSignal) => request<AffiliateQuote>(
    `/affiliates/products/${encodeURIComponent(productId)}/quote?price=${encodeURIComponent(String(price))}`,
    { signal },
  ),
};
