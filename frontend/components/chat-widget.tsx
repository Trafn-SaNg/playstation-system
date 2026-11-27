'use client';

import { type SyntheticEvent, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Headphones, LogIn, MessageCircle, PackageSearch, Send, X } from 'lucide-react';
import { api } from '@/lib/api';
import { AUTH_SESSION_EVENT, type AuthSession, readAuthSession } from '@/lib/auth-session';
import type { ChatConversation } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export type ProductChatContext = {
  productId: string;
  productName: string;
  productSlug: string;
  productImageUrl: string;
  variantName?: string;
  sku?: string;
};

export const CHAT_OPEN_EVENT = 'playstation-system-open-chat';

export function openStoreChat(context?: ProductChatContext) {
  window.dispatchEvent(new CustomEvent<ProductChatContext | undefined>(CHAT_OPEN_EVENT, { detail: context }));
}

const time = (value: string) => new Date(value).toLocaleString('vi-VN', {
  hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit',
});

export function ChatWidget() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [open, setOpen] = useState(false);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeId, setActiveId] = useState('');
  const [context, setContext] = useState<ProductChatContext | null>(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const loadingChatsRef = useRef(false);

  const active = conversations.find((item) => item.id === activeId);
  const unread = conversations.reduce((total, item) => total + item.unreadForCustomer, 0);
  const isCustomer = session?.roles.includes('CUSTOMER') ?? false;

  const loadChats = async (auth: AuthSession, quiet = false) => {
    if (!auth.roles.includes('CUSTOMER') || loadingChatsRef.current) return;
    loadingChatsRef.current = true;
    if (!quiet) setLoading(true);
    try {
      const data = await api.customerChats(auth.accessToken);
      setConversations(data);
      setError('');
    } catch (caught) {
      if (!quiet) setError(caught instanceof Error ? caught.message : 'Không thể tải hội thoại');
    } finally {
      loadingChatsRef.current = false;
      if (!quiet) setLoading(false);
    }
  };

  useEffect(() => {
    const sync = () => {
      const next = readAuthSession();
      setSession(next);
      if (next?.roles.includes('CUSTOMER')) void loadChats(next);
      else setConversations([]);
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener(AUTH_SESSION_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(AUTH_SESSION_EVENT, sync);
    };
  }, []);

  useEffect(() => {
    if (!session || !isCustomer) return;
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void loadChats(session, true);
    };
    const timer = window.setInterval(refreshWhenVisible, open ? 5_000 : 12_000);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [session, isCustomer, open]);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const detail = (event as CustomEvent<ProductChatContext | undefined>).detail;
      setOpen(true);
      setError('');
      if (detail) {
        setContext(detail);
        const existing = conversations.find((item) => item.status === 'OPEN' && item.productId === detail.productId);
        setActiveId(existing?.id ?? '');
      } else {
        setContext(null);
        setActiveId('');
      }
    };
    window.addEventListener(CHAT_OPEN_EVENT, handleOpen);
    return () => window.removeEventListener(CHAT_OPEN_EVENT, handleOpen);
  }, [conversations]);

  useEffect(() => {
    if (!open || !active || !session || active.unreadForCustomer < 1) return;
    void api.readCustomerChat(session.accessToken, active.id).then((updated) => {
      setConversations((current) => current.map((item) => item.id === updated.id ? updated : item));
    }).catch(() => undefined);
  }, [open, active, session]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    endRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [active?.messages.length, open]);

  const suggestions = useMemo(() => context
    ? ['Sản phẩm này còn hàng không?', 'Tư vấn phiên bản phù hợp', 'Chính sách bảo hành thế nào?']
    : ['Tư vấn chọn máy PlayStation', 'Hỏi về đơn hàng', 'Chính sách bảo hành'], [context]);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!session || !draft.trim() || sending) return;
    setSending(true);
    setError('');
    try {
      const updated = active
        ? await api.sendCustomerChatMessage(session.accessToken, active.id, draft.trim())
        : await api.startCustomerChat(session.accessToken, {
            productId: context?.productId,
            productName: context ? `${context.productName}${context.variantName ? ` · ${context.variantName}` : ''}${context.sku ? ` (${context.sku})` : ''}` : undefined,
            productSlug: context?.productSlug,
            productImageUrl: context?.productImageUrl,
            message: draft.trim(),
          });
      setConversations((current) => [updated, ...current.filter((item) => item.id !== updated.id)]);
      setActiveId(updated.id);
      setDraft('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể gửi tin nhắn');
    } finally {
      setSending(false);
    }
  };

  if (session?.roles.includes('ADMIN')) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[120] sm:bottom-7 sm:right-7">
      {open && (
        <section className="chat-panel-enter tech-panel mb-3 flex h-[min(650px,calc(100vh-7rem))] w-[calc(100vw-2.5rem)] max-w-[390px] flex-col overflow-hidden rounded-3xl border bg-background shadow-2xl" aria-label="Chat với PlayStation System">
          <header className="flex items-center gap-3 bg-[#07132f] px-4 py-3.5 text-white">
            {(active || context) && <button type="button" onClick={() => { setActiveId(''); setContext(null); }} className="grid size-8 place-items-center rounded-lg hover:bg-white/10" aria-label="Quay lại danh sách"><ArrowLeft className="size-4" /></button>}
            <span className="grid size-9 place-items-center rounded-xl bg-blue-600"><Headphones className="size-5" /></span>
            <div className="min-w-0 flex-1"><strong className="block text-sm">Chat với cửa hàng</strong><p className="text-[11px] text-blue-200">Hỗ trợ trong giờ 08:00–22:00</p></div>
            <button type="button" onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-lg hover:bg-white/10" aria-label="Đóng chat"><X className="size-4" /></button>
          </header>

          {!isCustomer ? (
            <div className="grid flex-1 place-items-center p-7 text-center">
              <div><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-50 text-primary"><LogIn /></span><h2 className="mt-4 font-bold">Đăng nhập để bắt đầu chat</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Hội thoại sẽ được lưu trong tài khoản để bạn tiếp tục trao đổi trên mọi trang.</p><Link href="/account" className="mt-5 inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white">Đăng nhập / Tạo tài khoản</Link></div>
            </div>
          ) : active ? (
            <>
              {active.productName && <ProductContext name={active.productName} image={active.productImageUrl} slug={active.productSlug} />}
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
                {active.messages.map((message) => <div key={message.id} className={`message-enter flex ${message.senderRole === 'CUSTOMER' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${message.senderRole === 'CUSTOMER' ? 'rounded-br-md bg-primary text-white' : 'rounded-bl-md border bg-white'}`}><p className="leading-5">{message.body}</p><p className={`mt-1 text-[10px] ${message.senderRole === 'CUSTOMER' ? 'text-blue-100' : 'text-muted-foreground'}`}>{message.senderRole === 'ADMIN' ? `${message.senderName} · ` : ''}{time(message.createdAt)}</p></div></div>)}
                <div ref={endRef} />
              </div>
              <ChatComposer draft={draft} setDraft={setDraft} submit={submit} sending={sending} error={error} />
            </>
          ) : context ? (
            <>
              <ProductContext name={`${context.productName}${context.variantName ? ` · ${context.variantName}` : ''}`} image={context.productImageUrl} slug={context.productSlug} />
              <div className="flex-1 overflow-y-auto p-5"><h2 className="font-bold">Bạn muốn hỏi gì về sản phẩm?</h2><p className="mt-1 text-sm text-muted-foreground">Shop sẽ thấy thông tin sản phẩm và phiên bản bạn đang xem.</p><SuggestionList items={suggestions} onPick={setDraft} /></div>
              <ChatComposer draft={draft} setDraft={setDraft} submit={submit} sending={sending} error={error} />
            </>
          ) : (
            <div className="flex-1 overflow-y-auto p-4">
              <div className="rounded-2xl bg-blue-50 p-4"><h2 className="font-bold text-[#07132f]">PlayStation System xin chào!</h2><p className="mt-1 text-sm leading-5 text-muted-foreground">Chọn hội thoại cũ hoặc gửi câu hỏi mới cho cửa hàng.</p></div>
              <button type="button" onClick={() => { setContext(null); setActiveId('new'); }} className="motion-lift mt-3 flex w-full items-center gap-3 rounded-2xl border border-dashed border-primary/40 p-4 text-left hover:bg-blue-50"><span className="grid size-10 place-items-center rounded-xl bg-primary text-white"><MessageCircle className="size-5" /></span><span><strong className="block text-sm">Bắt đầu hội thoại mới</strong><span className="text-xs text-muted-foreground">Tư vấn sản phẩm, đơn hàng, bảo hành</span></span></button>
              {activeId === 'new' && <div className="mt-4"><SuggestionList items={suggestions} onPick={setDraft} /><ChatComposer draft={draft} setDraft={setDraft} submit={submit} sending={sending} error={error} compact /></div>}
              <p className="mb-2 mt-5 text-xs font-bold uppercase tracking-wider text-muted-foreground">Hội thoại gần đây</p>
              {loading ? <p className="py-8 text-center text-sm text-muted-foreground">Đang tải hội thoại...</p> : conversations.length ? conversations.map((item) => <button key={item.id} type="button" onClick={() => { setActiveId(item.id); setContext(null); }} className="motion-lift mb-2 flex w-full items-center gap-3 rounded-2xl border p-3 text-left hover:border-primary/40 hover:bg-blue-50"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100"><PackageSearch className="size-4 text-primary" /></span><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{item.productName || 'Tư vấn chung'}</strong><span className="block truncate text-xs text-muted-foreground">{item.messages.at(-1)?.body}</span></span>{item.unreadForCustomer > 0 && <span className="grid size-5 place-items-center rounded-full bg-rose-500 text-[10px] font-bold text-white">{item.unreadForCustomer}</span>}</button>) : <p className="py-6 text-center text-sm text-muted-foreground">Chưa có hội thoại nào.</p>}
            </div>
          )}
        </section>
      )}
      <button type="button" onClick={() => { setOpen((value) => !value); if (!open) { setContext(null); setActiveId(''); } }} className={`tech-button ml-auto flex h-14 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-primary/90 ${open ? '' : 'motion-glow'}`} aria-expanded={open} aria-label="Chat với cửa hàng"><MessageCircle className="size-5" /><span className="hidden sm:inline">Chat với shop</span>{unread > 0 && <span className="tech-status-pop grid size-5 place-items-center rounded-full bg-rose-500 text-[10px] font-bold">{unread > 9 ? '9+' : unread}</span>}</button>
    </div>
  );
}

function ProductContext({ name, image, slug }: { name: string; image?: string | null; slug?: string | null }) {
  return <div className="flex items-center gap-3 border-b bg-blue-50 px-4 py-3">{image && <div className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-white"><Image unoptimized fill sizes="44px" className="object-contain p-1" src={image} alt="" /></div>}<div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider text-primary">Đang hỏi về sản phẩm</p><strong className="block truncate text-xs">{name}</strong></div>{slug && <a href={`/products/${slug}`} className="text-xs font-semibold text-primary">Xem</a>}</div>;
}

function SuggestionList({ items, onPick }: { items: string[]; onPick: (value: string) => void }) {
  return <div className="mt-4 flex flex-wrap gap-2">{items.map((item) => <button key={item} type="button" onClick={() => onPick(item)} className="rounded-full border px-3 py-1.5 text-xs hover:border-primary hover:text-primary">{item}</button>)}</div>;
}

function ChatComposer({ draft, setDraft, submit, sending, error, compact = false }: { draft: string; setDraft: (value: string) => void; submit: (event: SyntheticEvent) => void; sending: boolean; error: string; compact?: boolean }) {
  return <form onSubmit={submit} className={`${compact ? 'mt-3 rounded-2xl border' : 'border-t'} bg-white p-3`}>{error && <p role="alert" className="mb-2 text-xs text-rose-600">{error}</p>}<div className="flex items-end gap-2"><Textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} rows={2} maxLength={2000} placeholder="Nhập tin nhắn..." className="min-h-11 resize-none" aria-label="Nội dung tin nhắn" /><Button type="submit" size="icon" disabled={sending || !draft.trim()} aria-label="Gửi tin nhắn"><Send /></Button></div><p className="mt-1.5 text-[10px] text-muted-foreground">Enter để gửi · Shift + Enter để xuống dòng</p></form>;
}
