'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { AdminReview } from '@/types';

export function ReviewsPanel({ reviews, onReply }: { reviews: AdminReview[]; onReply: (review: AdminReview, reply: string) => Promise<boolean> }) {
  const groups = Object.entries(
    reviews.reduce<Record<string, AdminReview[]>>((result, review) => {
      const key = review.sku || 'CHUA-XAC-DINH-SKU';
      result[key] = [...(result[key] ?? []), review];
      return result;
    }, {}),
  );

  return (
    <section>
      <p className="text-sm text-muted-foreground">Phản hồi từ các đơn đã giao, phân theo từng mã hàng</p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">Đánh giá sản phẩm</h2>
      <div className="mt-7 grid gap-5 xl:grid-cols-2">
        {groups.length ? groups.map(([sku, items]) => {
          const average = items.reduce((sum, item) => sum + item.rating, 0) / items.length;
          return (
            <article key={sku} className="overflow-hidden rounded-3xl border bg-white shadow-sm">
              <div className="flex items-start justify-between gap-4 border-b bg-muted/30 p-5">
                <div>
                  <Badge variant="outline">SKU {sku}</Badge>
                  <h3 className="mt-2 font-bold">{items[0]?.productName}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{items.length} đánh giá đã ghi nhận</p>
                </div>
                <div className="rounded-2xl bg-amber-50 px-4 py-3 text-center text-amber-600">
                  <strong className="text-xl">{average.toFixed(1)}</strong>
                  <p className="mt-0.5 flex items-center gap-1 text-xs"><Star className="size-3.5 fill-current" /> / 5</p>
                </div>
              </div>
              <div className="max-h-[420px] divide-y overflow-y-auto">
                {items.map((review) => (
                  <div key={review.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <strong className="text-sm">{review.customerName}</strong>
                        <p className="mt-1 text-xs text-muted-foreground">{review.orderCode ? `Đơn ${review.orderCode}` : review.email}</p>
                      </div>
                      <span className="flex text-amber-500" aria-label={`${review.rating} sao`}>
                        {Array.from({ length: review.rating }).map((_, index) => <Star key={index} className="size-4 fill-current" />)}
                      </span>
                    </div>
                    <h4 className="mt-3 text-sm font-semibold">{review.title}</h4>
                    <p className="mt-1 text-sm text-muted-foreground">{review.comment}</p>
                    <p className="mt-3 text-[11px] text-muted-foreground">{new Date(review.createdAt).toLocaleString('vi-VN')} {review.verifiedPurchase && '• Đã mua hàng'}</p>
                    <ReviewReply review={review} onReply={onReply} />
                  </div>
                ))}
              </div>
            </article>
          );
        }) : (
          <div className="rounded-3xl border border-dashed bg-white p-12 text-center text-sm text-muted-foreground xl:col-span-2">Chưa có đánh giá sản phẩm nào.</div>
        )}
      </div>
    </section>
  );
}

function ReviewReply({ review, onReply }: { review: AdminReview; onReply: (review: AdminReview, reply: string) => Promise<boolean> }) {
  const [editing, setEditing] = useState(!review.shopReply);
  const [reply, setReply] = useState(review.shopReply ?? '');
  const [busy, setBusy] = useState(false);

  if (!editing && review.shopReply) {
    return (
      <div className="mt-4 rounded-xl border-l-4 border-primary bg-blue-50 p-4 text-sm">
        <div className="flex items-center justify-between gap-3"><strong className="text-primary">Phản hồi của shop</strong><button type="button" onClick={() => setEditing(true)} className="text-xs font-semibold text-primary">Chỉnh sửa</button></div>
        <p className="mt-2 text-muted-foreground">{review.shopReply}</p>
        <p className="mt-2 text-[11px] text-muted-foreground">{review.shopRepliedBy || 'PlayStation System'} {review.shopRepliedAt && `• ${new Date(review.shopRepliedAt).toLocaleString('vi-VN')}`}</p>
      </div>
    );
  }

  return (
    <form className="mt-4" onSubmit={async (event) => {
      event.preventDefault();
      if (!reply.trim()) return;
      setBusy(true);
      const ok = await onReply(review, reply.trim());
      setBusy(false);
      if (ok) setEditing(false);
    }}>
      <label className="sr-only" htmlFor={`reply-${review.id}`}>Phản hồi đánh giá của {review.customerName}</label>
      <textarea id={`reply-${review.id}`} value={reply} onChange={(event) => setReply(event.target.value)} rows={3} maxLength={1000} placeholder="Nhập phản hồi công khai của shop..." className="w-full rounded-xl border px-3 py-2 text-sm" />
      <div className="mt-2 flex justify-end gap-2">
        {review.shopReply && <Button type="button" size="sm" variant="outline" onClick={() => { setReply(review.shopReply ?? ''); setEditing(false); }}>Hủy</Button>}
        <Button type="submit" size="sm" disabled={busy || !reply.trim()}>{busy ? 'Đang lưu...' : review.shopReply ? 'Cập nhật phản hồi' : 'Trả lời đánh giá'}</Button>
      </div>
    </form>
  );
}
