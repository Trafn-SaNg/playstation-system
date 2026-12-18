import { request } from '@/lib/http/client';
import type { NewsArticle, NewsArticlePayload } from './types';

const authHeaders = (token: string) => ({ Authorization: `Bearer ${token}` });

export const newsApi = {
  published: (limit = 3) => request<NewsArticle[]>(`/news?limit=${limit}`),
  adminList: (token: string) => request<NewsArticle[]>('/admin/news', { headers: authHeaders(token) }),
  create: (token: string, payload: NewsArticlePayload) => request<NewsArticle>('/admin/news', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  }),
  update: (token: string, id: string, payload: NewsArticlePayload) => request<NewsArticle>(`/admin/news/${id}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  }),
  setPublished: (token: string, id: string, published: boolean) => request<NewsArticle>(`/admin/news/${id}/published`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ published }),
  }),
  remove: (token: string, id: string) => request<void>(`/admin/news/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  }),
};
