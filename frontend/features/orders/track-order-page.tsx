'use client';

import { type SyntheticEvent, useEffect, useState } from 'react';
import Link from '@/components/app-link';
import {
  Check,
  ClipboardCheck,
  Gamepad2,
  MapPin,
  Package,
  Search,
  Truck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ordersApi } from '@/features/orders/api';
import type { Order, OrderStatus } from '@/types';

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});
const steps: Array<{
  status: OrderStatus;
  label: string;
  icon: typeof ClipboardCheck;
}> = [
  { status: 'PENDING', label: 'Đã tiếp nhận', icon: ClipboardCheck },
  { status: 'CONFIRMED', label: 'Đã xác nhận', icon: Check },
  { status: 'PACKING', label: 'Đang đóng gói', icon: Package },
  { status: 'SHIPPING', label: 'Đang vận chuyển', icon: Truck },
  { status: 'DELIVERED', label: 'Đã giao hàng', icon: MapPin },
];
const statusLabels: Record<OrderStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PACKING: 'Đang đóng gói',
  SHIPPING: 'Đang vận chuyển',
  DELIVERED: 'Đã giao hàng',
  COMPLETED: 'Đã hoàn tất',
  CANCELLED: 'Đơn đã hủy',
};

export default function TrackOrderPage() {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const queryCode = search.get('code');
    const queryEmail = search.get('email');
    const frame = window.requestAnimationFrame(() => {
      if (queryCode) setCode(queryCode.trim().toUpperCase());
      if (queryEmail) setEmail(queryEmail.trim());
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      setOrder(await ordersApi.track(code.trim().toUpperCase(), email.trim()));
    } catch (caught) {
      setOrder(null);
      setError(caught instanceof Error ? caught.message : 'Không thể tra cứu đơn hàng');
    } finally {
      setBusy(false);
    }
  };
  const currentIndex = order
    ? order.status === 'COMPLETED'
      ? steps.length - 1
      : order.status === 'CANCELLED'
        ? -1
        : steps.findIndex((step) => step.status === order.status)
    : -1;
  return (
    <main className="min-h-screen bg-muted/30">
      <section className="tech-surface relative bg-[#07132f] px-5 py-14 text-white">
        <div data-reveal="scale" className="relative z-10 mx-auto max-w-3xl text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-blue-600">
            <Search />
          </span>
          <h1 className="mt-5 text-4xl font-black tracking-[-.045em]">
            Đơn hàng của bạn đang ở đâu?
          </h1>
          <p className="mt-3 text-blue-100/70">
            Nhập mã đơn và email đặt hàng để xem tiến trình xử lý, vận chuyển và serial bảo hành.
          </p>
          <form
            onSubmit={submit}
            className="tech-frame mx-auto mt-7 grid max-w-2xl gap-2 rounded-2xl bg-white p-2 sm:grid-cols-[1fr_1fr_auto]"
          >
            <Input
              name="code"
              required
              aria-label="Mã đơn hàng"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              className="h-11 border-0 bg-transparent text-[#12213d] shadow-none"
              placeholder="Ví dụ: PS260902100501"
            />
            <Input
              name="email"
              required
              type="email"
              aria-label="Email đặt hàng"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 border-0 bg-transparent text-[#12213d] shadow-none"
              placeholder="Email đặt hàng"
            />
            <Button type="submit" disabled={busy} className="h-11 px-6">
              {busy ? 'Đang tìm...' : 'Tra cứu'}
            </Button>
          </form>
          {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        {order ? (
          <>
            <section data-reveal="up" data-spotlight className="tech-card relative rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">
                    Mã đơn {order.code}
                  </p>
                  <h2 className="mt-2 text-2xl font-black">
                    Xin chào, {order.customerName}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Đặt ngày {new Date(order.createdAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                <Badge
                  className={
                    order.status === 'CANCELLED'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }
                >
                  {statusLabels[order.status]}
                </Badge>
              </div>
              <div className="mt-8 grid grid-cols-5 gap-2">
                {steps.map((step, index) => {
                  const Icon = step.icon;
                  const done = currentIndex >= 0 && index <= currentIndex;
                  return (
                    <div key={step.status} className="relative text-center">
                      <div
                        className={`relative z-10 mx-auto grid size-10 place-items-center rounded-full ${done ? 'tech-chip bg-primary text-white' : 'bg-muted text-muted-foreground'}`}
                      >
                        <Icon className="size-4" />
                      </div>
                      <p
                        className={`mt-2 text-[10px] font-semibold sm:text-xs ${done ? 'text-foreground' : 'text-muted-foreground'}`}
                      >
                        {step.label}
                      </p>
                      {index < steps.length - 1 && (
                        <span
                          className={`absolute left-[60%] top-5 h-0.5 w-[80%] ${currentIndex >= 0 && index < currentIndex ? 'bg-primary' : 'bg-muted'}`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
            <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
              <section data-reveal="left" data-spotlight className="tech-card relative rounded-3xl border bg-card p-6">
                <h3 className="font-bold">Sản phẩm</h3>
                {order.items.length ? (
                  <div className="mt-4 divide-y">
                    {order.items.map((item) => (
                      <div
                        key={item.sku}
                        className="flex justify-between gap-3 py-3 text-sm"
                      >
                        <div>
                          <strong>{item.productName}</strong>
                          <p className="text-xs text-muted-foreground">
                            {item.variantName} × {item.quantity}
                          </p>
                          {item.serialNumbers?.length ? (
                            <p className="mt-1 text-xs text-primary">
                              Serial: {item.serialNumbers.join(', ')}
                            </p>
                          ) : null}
                        </div>
                        <strong>{money.format(item.lineTotal)}</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Đơn hàng này chưa có dữ liệu sản phẩm. Vui lòng liên hệ cửa hàng để được kiểm tra.
                  </p>
                )}
              </section>
              <aside data-reveal="right" data-spotlight className="tech-card relative rounded-3xl border bg-card p-6">
                <h3 className="font-bold">Giao đến</h3>
                <p className="mt-3 text-sm">{order.shippingAddress}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {order.phone} • {order.email}
                </p>
                <div className="mt-5 border-t pt-4">
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex justify-between"><span>Tạm tính</span><span>{money.format(order.subtotal)}</span></div>
                    <div className="flex justify-between"><span>Phí vận chuyển</span><span>{order.shippingFee > 0 ? money.format(order.shippingFee) : 'Miễn phí'}</span></div>
                    {order.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Giảm giá{order.couponCode ? ` (${order.couponCode})` : ''}</span><span>-{money.format(order.discount)}</span></div>}
                    <div className="flex justify-between"><span>Thanh toán</span><span className="font-medium text-foreground">{order.paymentMethod === 'BANK_TRANSFER' ? 'Chuyển khoản ngân hàng' : 'Thanh toán khi nhận hàng'}</span></div>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Tổng thanh toán</span>
                    <strong className="text-lg text-primary">
                      {money.format(order.total)}
                    </strong>
                  </div>
                </div>
              </aside>
            </div>
          </>
        ) : (
          <section data-reveal="up" className="rounded-3xl border border-dashed bg-card py-16 text-center">
            <Gamepad2 className="mx-auto size-10 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-bold">
              Theo dõi minh bạch từng bước
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Sau khi đặt hàng, mã đơn được gửi trên màn hình xác nhận. Bạn có
              thể quay lại trang này bất cứ lúc nào.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex text-sm font-semibold text-primary"
            >
              Tiếp tục mua sắm
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
