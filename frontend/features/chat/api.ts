import { authed } from '@/lib/http/authed';
import type { ChatConversation } from '@/types';

export const chatApi = {
  conversations: (token: string) => authed(token).get<ChatConversation[]>('/customer/chats'),
  start: (token: string, payload: unknown) => authed(token).post<ChatConversation>('/customer/chats', payload),
  send: (token: string, id: string, message: string) => authed(token).post<ChatConversation>(`/customer/chats/${id}/messages`, { message }),
  read: (token: string, id: string) => authed(token).patch<ChatConversation>(`/customer/chats/${id}/read`),
};
