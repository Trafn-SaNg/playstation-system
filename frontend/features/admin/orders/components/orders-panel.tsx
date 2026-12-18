'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { money } from '@/lib/format';
import type { Order, OrderStatus } from '@/types';
import { StatusBadge, statusLabel } from '../../shared/components/order-status';

export function OrdersPanel({
  orders,
  onStatusChange,
}: {
  orders: Order[];
  onStatusChange: (order: Order, status: OrderStatus) => void;
}) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'ALL' | OrderStatus>('ALL');
  const filtered = orders.filter((order) => {
    const keyword = query.trim().toLowerCase();
    const matchesQuery = !keyword || [order.code, order.customerName, order.phone, order.email, ...order.items.map((item) => `${item.productName} ${item.sku}`)]
      .join(' ').toLowerCase().includes(keyword);
    return matchesQuery && (status === 'ALL' || order.status === status);
  });
  const actions = (order: Order): Array<{ label: string; status: OrderStatus; danger?: boolean }> => {
    if (order.status === 'PENDING') return [{ label: 'Xác nhận đơn', status: 'CONFIRMED' }, { label: 'Hủy đơn', status: 'CANCELLED', danger: true }];
    if (order.status === 'CONFIRMED') return [{ label: 'Bắt đầu đóng gói', status: 'PACKING' }, { label: 'Hủy đơn', status: 'CANCELLED', danger: true }];
    if (order.status === 'PACKING') return [{ label: 'Bàn giao vận chuyển', status: 'SHIPPING' }, { label: 'Hủy đơn', status: 'CANCELLED', danger: true }];
    if (order.status === 'SHIPPING') return [{ label: 'Xác nhận đã giao', status: 'DELIVERED' }];
    if (order.status === 'DELIVERED') return [{ label: 'Hoàn tất đơn', status: 'COMPLETED' }];
    return [];
  };

  return (
    <section data-reveal="up">
      <p className="text-sm text-muted-foreground">Tiếp nhận, xem chi tiết và điều phối đơn hàng</p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">Quản lý đơn hàng</h2>
      <div className="motion-border-flow mt-6 grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-[1fr_230px]">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm mã đơn, khách hàng, SKU hoặc sản phẩm..." aria-label="Tìm đơn hàng" />
        <select value={status} onChange={(event) => setStatus(event.target.value as 'ALL' | OrderStatus)} className="h-10 rounded-lg border bg-white px-3 text-sm" aria-label="Lọc trạng thái đơn hàng">
          <option value="ALL">Tất cả trạng thái ({orders.length})</option>
          {Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div className="motion-stagger mt-5 space-y-4">
        {filtered.map((order) => (
          <article key={order.id} data-spotlight className="motion-lift overflow-hidden rounded-3xl border bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b bg-muted/25 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2"><strong>{order.code}</strong><StatusBadge status={order.status} /></div>
                <p className="mt-1 text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleString('vi-VN')} • {order.paymentMethod === 'COD' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản'}</p>
              </div>
              <div className="text-right"><strong className="text-lg text-primary">{money.format(order.total)}</strong><p className="mt-1 text-xs text-muted-foreground">{order.items.reduce((sum, item) => sum + item.quantity, 0)} sản phẩm</p></div>
            </div>
            <div className="grid lg:grid-cols-[1.2fr_.8fr]">
              <div className="divide-y p-5">
                {order.items.map((item) => (
                  <div key={`${order.id}-${item.sku}`} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div><strong className="text-sm">{item.productName}</strong><p className="mt-1 text-xs text-muted-foreground">{item.variantName} • SKU {item.sku}</p>{item.serialNumbers?.length ? <p className="mt-1 font-mono text-[11px] text-primary">Serial: {item.serialNumbers.join(', ')}</p> : null}</div>
                    <div className="text-right text-sm"><strong>x{item.quantity}</strong><p className="mt-1 text-xs text-muted-foreground">{money.format(item.lineTotal)}</p></div>
                  </div>
                ))}
              </div>
              <div className="border-t bg-slate-50 p-5 lg:border-l lg:border-t-0">
                <h3 className="text-sm font-bold">Thông tin giao hàng</h3>
                <p className="mt-3 text-sm font-medium">{order.customerName}</p>
                <p className="mt-1 text-xs text-muted-foreground">{order.phone} • {order.email}</p>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">{order.shippingAddress}</p>
                {order.customerNote && <p className="mt-3 rounded-lg bg-white p-3 text-xs"><strong>Ghi chú:</strong> {order.customerNote}</p>}
                <div className="mt-5 flex flex-wrap gap-2">
                  {actions(order).map((action) => <Button key={action.status} size="sm" variant={action.danger ? 'outline' : 'default'} className={action.danger ? 'border-rose-200 text-rose-700 hover:bg-rose-50' : ''} onClick={() => onStatusChange(order, action.status)}>{action.label}</Button>)}
                </div>
              </div>
            </div>
          </article>
        ))}
        {!filtered.length && <div className="rounded-3xl border border-dashed bg-white p-12 text-center text-sm text-muted-foreground">Không tìm thấy đơn hàng phù hợp.</div>}
      </div>
    </section>
  );
}
