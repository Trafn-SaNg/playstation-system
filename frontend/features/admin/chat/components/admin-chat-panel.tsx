'use client';

import { type SyntheticEvent, useState } from 'react';
import { Loader2, MessageSquareText, MessagesSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { ChatConversation } from '@/types';

export function AdminChatPanel({
  chats,
  onReply,
  onRead,
  onToggleStatus,
}: {
  chats: ChatConversation[];
  onReply: (conversation: ChatConversation, message: string) => Promise<boolean>;
  onRead: (conversation: ChatConversation) => void;
  onToggleStatus: (conversation: ChatConversation) => void;
}) {
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD' | 'OPEN'>('ALL');
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLocaleLowerCase('vi-VN');
  const filtered = chats.filter((item) => {
    const matchesFilter = filter === 'ALL' || (filter === 'UNREAD' ? item.unreadForAdmin > 0 : item.status === 'OPEN');
    const matchesQuery = !keyword || [item.customerName, item.customerEmail, item.productName, item.messages.at(-1)?.body]
      .filter(Boolean).some((value) => value?.toLocaleLowerCase('vi-VN').includes(keyword));
    return matchesFilter && matchesQuery;
  });
  const active = chats.find((item) => item.id === selectedId) ?? filtered[0];
  const unread = chats.reduce((total, item) => total + item.unreadForAdmin, 0);

  const choose = (conversation: ChatConversation) => {
    setSelectedId(conversation.id);
    setDraft('');
    onRead(conversation);
  };

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!active || !draft.trim()) return;
    setBusy(true);
    const ok = await onReply(active, draft.trim());
    setBusy(false);
    if (ok) setDraft('');
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Hộp thư cửa hàng</p><h2 className="mt-1 text-2xl font-black tracking-tight">Tin nhắn khách hàng</h2><p className="mt-1 text-sm text-muted-foreground">Tư vấn trực tiếp và xem sản phẩm khách đang quan tâm.</p></div>
        <div className="flex gap-2">{([['ALL', `Tất cả (${chats.length})`], ['UNREAD', `Chưa đọc (${unread})`], ['OPEN', 'Đang mở']] as const).map(([value, label]) => <Button key={value} type="button" size="sm" variant={filter === value ? 'default' : 'outline'} onClick={() => setFilter(value)}>{label}</Button>)}</div>
      </div>
      <div className="mt-6 grid min-h-[620px] overflow-hidden rounded-3xl border bg-white lg:grid-cols-[330px_1fr]">
        <aside className="border-b lg:border-b-0 lg:border-r">
          <div className="border-b p-4"><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm tên, email, sản phẩm..." aria-label="Tìm hội thoại" /></div>
          <div className="max-h-[560px] overflow-y-auto p-2">
            {filtered.length ? filtered.map((conversation) => {
              const last = conversation.messages.at(-1);
              return <button key={conversation.id} type="button" onClick={() => choose(conversation)} className={`mb-1 flex w-full gap-3 rounded-2xl p-3 text-left transition ${active?.id === conversation.id ? 'bg-blue-50 ring-1 ring-primary/20' : 'hover:bg-slate-50'}`}><span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#07132f] text-sm font-bold text-white">{conversation.customerName?.slice(0, 1).toUpperCase() || 'K'}</span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><strong className="truncate text-sm">{conversation.customerName}</strong><span className="shrink-0 text-[10px] text-muted-foreground">{new Date(conversation.lastMessageAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span></span><span className="mt-0.5 block truncate text-xs text-primary">{conversation.productName || 'Tư vấn chung'}</span><span className="mt-1 flex items-center gap-2"><span className="block flex-1 truncate text-xs text-muted-foreground">{last?.body}</span>{conversation.unreadForAdmin > 0 && <span className="grid size-5 place-items-center rounded-full bg-rose-500 text-[10px] font-bold text-white">{conversation.unreadForAdmin}</span>}</span></span></button>;
            }) : <div className="p-8 text-center"><MessagesSquare className="mx-auto size-8 text-muted-foreground/40" /><p className="mt-3 text-sm text-muted-foreground">Không có hội thoại phù hợp.</p></div>}
          </div>
        </aside>
        {active ? <div className="flex min-h-[620px] flex-col">
          <header className="flex flex-wrap items-center gap-3 border-b px-5 py-4"><span className="grid size-10 place-items-center rounded-full bg-[#07132f] font-bold text-white">{active.customerName?.slice(0, 1).toUpperCase()}</span><div className="min-w-0 flex-1"><strong className="block">{active.customerName}</strong><p className="truncate text-xs text-muted-foreground">{active.customerEmail}</p></div><Badge className={active.status === 'OPEN' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}>{active.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}</Badge><Button type="button" size="sm" variant="outline" onClick={() => onToggleStatus(active)}>{active.status === 'OPEN' ? 'Đóng hội thoại' : 'Mở lại'}</Button></header>
          {active.productName && <div className="flex items-center justify-between gap-3 border-b bg-blue-50 px-5 py-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-primary">Khách đang hỏi về</p><strong className="text-sm">{active.productName}</strong></div>{active.productSlug && <a href={`/products/${active.productSlug}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-primary">Mở sản phẩm ↗</a>}</div>}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-5">{active.messages.map((message) => <div key={message.id} className={`flex ${message.senderRole === 'ADMIN' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm ${message.senderRole === 'ADMIN' ? 'rounded-br-md bg-primary text-white' : 'rounded-bl-md border bg-white'}`}><p className="leading-6">{message.body}</p><p className={`mt-1 text-[10px] ${message.senderRole === 'ADMIN' ? 'text-blue-100' : 'text-muted-foreground'}`}>{message.senderName} · {new Date(message.createdAt).toLocaleString('vi-VN')}</p></div></div>)}</div>
          <form onSubmit={submit} className="border-t bg-white p-4"><div className="flex items-end gap-3"><Textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} maxLength={2000} placeholder="Nhập phản hồi cho khách hàng..." className="min-h-12 resize-none" /><Button type="submit" disabled={busy || !draft.trim()}>{busy ? <Loader2 className="animate-spin" /> : <MessageSquareText />} Gửi</Button></div><p className="mt-2 text-[11px] text-muted-foreground">Phản hồi sẽ xuất hiện ngay trong khung chat của khách hàng.</p></form>
        </div> : <div className="grid min-h-[620px] place-items-center p-8 text-center"><div><MessagesSquare className="mx-auto size-12 text-muted-foreground/30" /><h3 className="mt-4 font-bold">Chưa có tin nhắn</h3><p className="mt-1 text-sm text-muted-foreground">Hội thoại mới từ khách hàng sẽ hiển thị tại đây.</p></div></div>}
      </div>
    </section>
  );
}

