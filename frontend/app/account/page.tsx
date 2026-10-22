'use client';

import { type SyntheticEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from '@/components/app-link';
import {
  Award,
  Boxes,
  CheckCircle2,
  CircleUserRound,
  Clock3,
  Gamepad2,
  Headphones,
  Loader2,
  LogOut,
  MapPin,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  TicketCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { StoreHeader } from '@/components/store-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import {
  clearAuthSession,
  readAuthSession,
  saveAuthSession,
} from '@/lib/auth-session';
import type {
  AdminReview,
  CustomerProfile,
  Order,
  SupportTicket,
  WarrantyClaim,
} from '@/lib/types';

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});
const orderLabel: Record<string, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Chờ lấy hàng',
  PACKING: 'Chờ lấy hàng',
  SHIPPING: 'Chờ giao hàng',
  DELIVERED: 'Đánh giá',
  COMPLETED: 'Đánh giá',
  CANCELLED: 'Đã hủy',
};

type OrderStage = 'confirmation' | 'pickup' | 'shipping' | 'review';
const orderStages: Array<{
  value: OrderStage;
  label: string;
  description: string;
  icon: typeof Clock3;
}> = [
  { value: 'confirmation', label: 'Chờ xác nhận', description: 'Có thể hủy đơn', icon: Clock3 },
  { value: 'pickup', label: 'Chờ lấy hàng', description: 'Đơn đã xác nhận', icon: PackageCheck },
  { value: 'shipping', label: 'Chờ giao hàng', description: 'Đang vận chuyển', icon: Truck },
  { value: 'review', label: 'Đánh giá', description: 'Sản phẩm đã nhận', icon: Star },
];
const stageStatuses: Record<OrderStage, Order['status'][]> = {
  confirmation: ['PENDING'],
  pickup: ['CONFIRMED', 'PACKING'],
  shipping: ['SHIPPING'],
  review: ['DELIVERED', 'COMPLETED'],
};

export default function AccountPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [restoring, setRestoring] = useState(true);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [claims, setClaims] = useState<WarrantyClaim[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [sessionToken, setSessionToken] = useState('');
  const [orderStage, setOrderStage] = useState<OrderStage>('confirmation');

  const load = async (accessToken: string) => {
    const [user, orderData, claimData, ticketData, reviewData] = await Promise.all([
      api.customerProfile(accessToken),
      api.customerOrders(accessToken),
      api.customerClaims(accessToken),
      api.customerTickets(accessToken),
      api.customerReviews(accessToken),
    ]);
    setProfile(user);
    setOrders(orderData);
    setClaims(claimData);
    setTickets(ticketData);
    setReviews(reviewData);
  };
  useEffect(() => {
    const session = readAuthSession();
    if (session?.roles.includes('ADMIN')) {
      router.replace('/admin');
      return;
    }
    if (!session?.roles.includes('CUSTOMER')) {
      const frame = requestAnimationFrame(() => setRestoring(false));
      return () => cancelAnimationFrame(frame);
    }
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      setSessionToken(session.accessToken);
      Promise.all([
        api.customerProfile(session.accessToken),
        api.customerOrders(session.accessToken),
        api.customerClaims(session.accessToken),
        api.customerTickets(session.accessToken),
        api.customerReviews(session.accessToken),
      ])
        .then(([user, orderData, claimData, ticketData, reviewData]) => {
          if (cancelled) return;
          setProfile(user);
          setOrders(orderData);
          setClaims(claimData);
          setTickets(ticketData);
          setReviews(reviewData);
        })
        .catch(() => clearAuthSession())
        .finally(() => {
          if (!cancelled) setRestoring(false);
        });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [router]);

  useEffect(() => {
    if (!sessionToken || !profile) return;
    const timer = window.setInterval(() => {
      api.customerOrders(sessionToken).then(setOrders).catch(() => undefined);
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [profile, sessionToken]);
  const authenticate = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const text = (key: string) => {
      const value = form.get(key);
      return typeof value === 'string' ? value : '';
    };
    try {
      const result =
        mode === 'login'
          ? await api.login(text('email'), text('password'))
          : await api.register({
              fullName: text('fullName'),
              email: text('email'),
              password: text('password'),
              phone: text('phone'),
            });
      saveAuthSession(result);
      if (result.roles.includes('ADMIN')) {
        router.push('/admin');
        return;
      }
      if (!result.roles.includes('CUSTOMER'))
        throw new Error('Tài khoản chưa được phân quyền sử dụng hệ thống');
      await load(result.accessToken);
      setSessionToken(result.accessToken);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Không thể đăng nhập',
      );
    } finally {
      setBusy(false);
    }
  };

  const cancelOrder = async (order: Order) => {
    if (!sessionToken || order.status !== 'PENDING') return;
    if (!window.confirm(`Hủy đơn ${order.code}? Thao tác này không thể hoàn tác.`)) return;
    setBusy(true);
    setError('');
    try {
      const updated = await api.cancelCustomerOrder(sessionToken, order.id);
      setOrders((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể hủy đơn hàng');
    } finally {
      setBusy(false);
    }
  };

  if (restoring)
    return (
      <main className="grid min-h-screen place-items-center bg-muted/30">
        <div className="text-center">
          <Loader2 className="mx-auto size-8 animate-spin text-primary" />
          <p className="mt-3 text-sm text-muted-foreground">
            Đang khôi phục phiên đăng nhập...
          </p>
        </div>
      </main>
    );

  if (!profile)
    return (
      <main className="min-h-screen bg-muted/30">
        <StoreHeader />
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 lg:grid-cols-[1fr_.8fr] sm:px-8">
          <section className="relative overflow-hidden rounded-[2rem] bg-[#07132f] p-8 text-white sm:p-12">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(37,99,235,.38),transparent_32%)]" />
            <div className="relative">
              <span className="grid size-12 place-items-center rounded-2xl bg-blue-600">
                <Gamepad2 />
              </span>
              <p className="mt-10 text-xs font-bold uppercase tracking-[.2em] text-blue-300">
                PlayStation System Membership
              </p>
              <h1 className="mt-3 text-5xl font-black leading-tight tracking-[-.055em]">
                Mọi đơn hàng.
                <br />
                Mọi đặc quyền.
                <br />
                Một tài khoản.
              </h1>
              <div className="mt-9 grid gap-4 sm:grid-cols-2">
                {[
                  [Boxes, 'Theo dõi đơn hàng'],
                  [Award, 'Tích điểm thành viên'],
                  [ShieldCheck, 'Quản lý bảo hành'],
                  [Headphones, 'Hỗ trợ ưu tiên'],
                ].map(([Icon, label]) => {
                  const I = Icon as typeof Boxes;
                  return (
                    <div
                      key={label as string}
                      className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm"
                    >
                      <I className="size-5 text-blue-300" />
                      {label as string}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
          <form
            onSubmit={authenticate}
            className="h-fit rounded-[2rem] border bg-card p-7 shadow-xl sm:p-9"
          >
            <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">
              Cổng đăng nhập PlayStation System
            </p>
            <h2 className="mt-2 text-3xl font-black">
              {mode === 'login' ? 'Chào mừng trở lại' : 'Gia nhập PlayStation System'}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {mode === 'login'
                ? 'Một cổng duy nhất dành cho khách hàng và quản trị viên.'
                : 'Tạo tài khoản và nhận ngay 100 điểm.'}
            </p>
            <div className="mt-7 space-y-4">
              {mode === 'register' && (
                <>
                  <Input required name="fullName" placeholder="Họ và tên" />
                  <Input required name="phone" placeholder="Số điện thoại" />
                </>
              )}
              <Input
                required
                name="email"
                type="email"
                placeholder="Email"
              />
              <Input
                required
                name="password"
                type="password"
                minLength={8}
                placeholder="Mật khẩu tối thiểu 8 ký tự"
              />
            </div>
            {error && (
              <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy} className="mt-6 h-11 w-full">
              {busy ? (
                <>
                  <Loader2 className="animate-spin" /> Đang xử lý...
                </>
              ) : mode === 'login' ? (
                'Đăng nhập'
              ) : (
                'Tạo tài khoản'
              )}
            </Button>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              className="mt-5 w-full text-sm font-medium text-primary"
            >
              {mode === 'login'
                ? 'Chưa có tài khoản? Đăng ký'
                : 'Đã có tài khoản? Đăng nhập'}
            </button>
          </form>
        </div>
      </main>
    );

  return (
    <main className="min-h-screen bg-muted/30">
      <StoreHeader />
      <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">
              Member dashboard
            </p>
            <h1 className="mt-2 text-4xl font-black tracking-[-.045em]">
              Xin chào, {profile.fullName}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Quản lý mua sắm và dịch vụ hậu mãi của bạn.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              clearAuthSession();
              setProfile(null);
              setOrders([]);
              setClaims([]);
              setTickets([]);
              setReviews([]);
              setSessionToken('');
            }}
          >
            <LogOut /> Đăng xuất
          </Button>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            icon={Award}
            label="Hạng thành viên"
            value={profile.customerTier}
            note={`${profile.loyaltyPoints.toLocaleString('vi-VN')} điểm`}
          />
          <Metric
            icon={Boxes}
            label="Đơn hàng"
            value={String(orders.length)}
            note="Tất cả đơn đã đặt"
          />
          <Metric
            icon={ShieldCheck}
            label="Bảo hành"
            value={String(claims.length)}
            note="Yêu cầu đang theo dõi"
          />
          <Metric
            icon={TicketCheck}
            label="Phiếu hỗ trợ"
            value={String(tickets.length)}
            note="Kết nối cùng CSKH"
          />
        </div>
        <Tabs defaultValue="orders" className="mt-7">
          <TabsList className="h-10">
            <TabsTrigger value="orders">Đơn hàng</TabsTrigger>
            <TabsTrigger value="warranty">Bảo hành</TabsTrigger>
            <TabsTrigger value="support">Hỗ trợ</TabsTrigger>
            <TabsTrigger value="profile">Hồ sơ</TabsTrigger>
          </TabsList>
          <TabsContent value="orders" className="mt-5">
            <div className="grid gap-3 md:grid-cols-4">
              {orderStages.map(({ value, label, description, icon: Icon }) => {
                const count = orders.filter((order) => stageStatuses[value].includes(order.status)).length;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setOrderStage(value)}
                    className={`rounded-2xl border p-4 text-left transition ${orderStage === value ? 'border-primary bg-blue-50 shadow-sm' : 'bg-card hover:border-blue-200'}`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className={`grid size-10 place-items-center rounded-xl ${orderStage === value ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
                        <Icon className="size-5" />
                      </span>
                      <strong className="text-2xl">{count}</strong>
                    </span>
                    <strong className="mt-3 block text-sm">{label}</strong>
                    <span className="mt-1 block text-xs text-muted-foreground">{description}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold">{orderStages.find((stage) => stage.value === orderStage)?.label}</h3>
                <p className="text-xs text-muted-foreground">Trạng thái được đồng bộ tự động với trung tâm quản trị.</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => sessionToken && api.customerOrders(sessionToken).then(setOrders).catch((caught) => setError(caught instanceof Error ? caught.message : 'Không thể làm mới đơn hàng'))}
              >
                <RefreshCw /> Làm mới
              </Button>
            </div>

            <div className="mt-4 space-y-4">
              {orders.filter((order) => stageStatuses[orderStage].includes(order.status)).length ? (
                orders
                  .filter((order) => stageStatuses[orderStage].includes(order.status))
                  .map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      token={sessionToken}
                      busy={busy}
                      reviews={reviews}
                      onCancel={cancelOrder}
                      onReviewSaved={(saved) => setReviews((current) => [saved, ...current.filter((review) => review.id !== saved.id)])}
                    />
                  ))
              ) : (
                <Empty
                  text={`Không có đơn ở trạng thái ${orderStages.find((stage) => stage.value === orderStage)?.label.toLowerCase()}.`}
                  href="/catalog"
                  action="Tiếp tục mua sắm"
                />
              )}
              {orders.some((order) => order.status === 'CANCELLED') && orderStage === 'confirmation' && (
                <details className="rounded-2xl border bg-card p-5">
                  <summary className="cursor-pointer text-sm font-semibold text-muted-foreground">
                    Đơn đã hủy ({orders.filter((order) => order.status === 'CANCELLED').length})
                  </summary>
                  <div className="mt-4 space-y-2">
                    {orders.filter((order) => order.status === 'CANCELLED').map((order) => (
                      <div key={order.id} className="flex items-center justify-between rounded-xl bg-muted/60 p-3 text-sm">
                        <span><strong>{order.code}</strong><span className="ml-2 text-muted-foreground">{new Date(order.createdAt).toLocaleDateString('vi-VN')}</span></span>
                        <Badge className="bg-rose-100 text-rose-700">Đã hủy</Badge>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </TabsContent>
          <TabsContent value="warranty" className="mt-5 space-y-3">
            {claims.length ? (
              claims.map((claim) => (
                <article
                  key={claim.id}
                  className="rounded-2xl border bg-card p-5"
                >
                  <div className="flex justify-between gap-3">
                    <div>
                      <strong>{claim.code}</strong>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {claim.serialNumber}
                      </p>
                    </div>
                    <Badge className="bg-amber-100 text-amber-700">
                      {claim.status}
                    </Badge>
                  </div>
                  <p className="mt-4 text-sm">{claim.issueDescription}</p>
                  <p className="mt-2 text-xs text-primary">
                    {claim.technicianNote}
                  </p>
                </article>
              ))
            ) : (
              <Empty
                text="Không có yêu cầu bảo hành."
                href="/warranty"
                action="Tra cứu bảo hành"
              />
            )}
          </TabsContent>
          <TabsContent value="support" className="mt-5 space-y-3">
            {tickets.length ? (
              tickets.map((ticket) => (
                <article
                  key={ticket.id}
                  className="rounded-2xl border bg-card p-5"
                >
                  <div className="flex justify-between">
                    <strong>{ticket.subject}</strong>
                    <Badge variant="outline">{ticket.status}</Badge>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {ticket.code} • {ticket.category}
                  </p>
                </article>
              ))
            ) : (
              <Empty
                text="Bạn chưa gửi phiếu hỗ trợ."
                href="/support"
                action="Liên hệ hỗ trợ"
              />
            )}
          </TabsContent>
          <TabsContent
            value="profile"
            className="mt-5 grid gap-5 lg:grid-cols-2"
          >
            <section className="rounded-2xl border bg-card p-6">
              <h3 className="flex items-center gap-2 font-bold">
                <CircleUserRound className="size-5 text-primary" /> Thông tin cá
                nhân
              </h3>
              <dl className="mt-5 space-y-4 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Họ tên</dt>
                  <dd className="font-semibold">{profile.fullName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="font-semibold">{profile.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Số điện thoại
                  </dt>
                  <dd className="font-semibold">{profile.phone}</dd>
                </div>
              </dl>
            </section>
            <section className="rounded-2xl border bg-card p-6">
              <h3 className="flex items-center gap-2 font-bold">
                <MapPin className="size-5 text-primary" /> Địa chỉ đã lưu
              </h3>
              <div className="mt-4 space-y-3">
                {profile.addresses.map((address) => (
                  <p
                    key={address}
                    className="rounded-xl bg-muted/60 p-4 text-sm"
                  >
                    {address}
                  </p>
                ))}
              </div>
            </section>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

function OrderCard({
  order,
  token,
  busy,
  reviews,
  onCancel,
  onReviewSaved,
}: {
  order: Order;
  token: string;
  busy: boolean;
  reviews: AdminReview[];
  onCancel: (order: Order) => void;
  onReviewSaved: (review: AdminReview) => void;
}) {
  const reviewReady = order.status === 'DELIVERED' || order.status === 'COMPLETED';
  return (
    <article className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b bg-muted/30 p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <strong>{order.code}</strong>
            <Badge className={order.status === 'PENDING' ? 'bg-amber-100 text-amber-700' : reviewReady ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}>
              {orderLabel[order.status]}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Đặt ngày {new Date(order.createdAt).toLocaleDateString('vi-VN')} • {order.items.length} sản phẩm
          </p>
        </div>
        <div className="text-right">
          <strong className="block text-primary">{money.format(order.total)}</strong>
          {order.status === 'PENDING' ? (
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => onCancel(order)} className="mt-2 border-rose-200 text-rose-700 hover:bg-rose-50">
              <XCircle /> Hủy đơn
            </Button>
          ) : (
            <p className="mt-2 flex items-center justify-end gap-1 text-xs text-muted-foreground">
              <CheckCircle2 className="size-3.5" /> Đơn đã được xác nhận, không thể hủy
            </p>
          )}
        </div>
      </div>
      <div className="divide-y">
        {order.items.map((item) => (
          <div key={`${order.id}-${item.sku}`} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <strong className="text-sm">{item.productName}</strong>
                <p className="mt-1 text-xs text-muted-foreground">{item.variantName} • SKU {item.sku} • SL {item.quantity}</p>
              </div>
              <span className="text-sm font-semibold">{money.format(item.lineTotal)}</span>
            </div>
            {reviewReady && (
              <ReviewForm
                order={order}
                item={item}
                token={token}
                existingReview={reviews.find((review) => review.orderCode === order.code && review.sku === item.sku)}
                onSaved={onReviewSaved}
              />
            )}
          </div>
        ))}
      </div>
    </article>
  );
}

function ReviewForm({
  order,
  item,
  token,
  existingReview,
  onSaved,
}: {
  order: Order;
  item: Order['items'][number];
  token: string;
  existingReview?: AdminReview;
  onSaved: (review: AdminReview) => void;
}) {
  const [savedReview, setSavedReview] = useState<AdminReview | undefined>(existingReview);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const fieldId = `review-${order.id}-${item.sku}`.replace(/[^a-zA-Z0-9-_]/g, '-');

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (key: string) => {
      const value = form.get(key);
      return typeof value === 'string' ? value : '';
    };
    setBusy(true);
    setMessage('');
    try {
      const saved = await api.createCustomerReview(token, order.id, {
        sku: item.sku,
        rating: Number(text('rating')),
        title: text('title'),
        comment: text('comment'),
      });
      setSavedReview(saved);
      onSaved(saved);
      setMessage('Đánh giá đã được ghi nhận. Cảm ơn bạn!');
    } catch (caught) {
      const text = caught instanceof Error ? caught.message : 'Không thể gửi đánh giá';
      setMessage(text);
    } finally {
      setBusy(false);
    }
  };

  if (savedReview)
    return (
      <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 text-sm">
        <p className="font-semibold text-emerald-800"><CheckCircle2 className="mr-2 inline size-4" />Đánh giá của bạn · {savedReview.rating}/5 sao</p>
        <p className="mt-2 font-medium">{savedReview.title}</p>
        <p className="mt-1 text-muted-foreground">{savedReview.comment}</p>
        {savedReview.shopReply && (
          <div className="mt-3 rounded-lg border-l-4 border-primary bg-white p-3">
            <strong className="text-primary">Phản hồi từ PlayStation System</strong>
            <p className="mt-1 text-muted-foreground">{savedReview.shopReply}</p>
            {savedReview.shopRepliedAt && <p className="mt-2 text-[11px] text-muted-foreground">{new Date(savedReview.shopRepliedAt).toLocaleString('vi-VN')}</p>}
          </div>
        )}
        {message && <p className="mt-2 text-emerald-700">{message}</p>}
      </div>
    );

  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4 md:grid-cols-[120px_1fr]">
      <label htmlFor={`${fieldId}-rating`} className="text-xs font-semibold text-muted-foreground">
        Số sao
        <select id={`${fieldId}-rating`} name="rating" defaultValue="5" className="mt-1 h-10 w-full rounded-lg border bg-white px-3 text-sm">
          {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} sao</option>)}
        </select>
      </label>
      <label htmlFor={`${fieldId}-title`} className="text-xs font-semibold text-muted-foreground">
        Tiêu đề
        <Input id={`${fieldId}-title`} required name="title" className="mt-1 bg-white" placeholder="Tóm tắt trải nghiệm" />
      </label>
      <label htmlFor={`${fieldId}-comment`} className="text-xs font-semibold text-muted-foreground md:col-span-2">
        Nội dung đánh giá
        <textarea id={`${fieldId}-comment`} required name="comment" rows={3} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" placeholder="Chia sẻ cảm nhận về sản phẩm đã nhận..." />
      </label>
      {message && <p className="text-xs text-rose-700 md:col-span-2">{message}</p>}
      <Button type="submit" size="sm" disabled={busy || !token} className="md:col-span-2 md:justify-self-end">
        {busy ? <><Loader2 className="animate-spin" /> Đang gửi...</> : <><Star /> Gửi đánh giá</>}
      </Button>
    </form>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: typeof Award;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-primary">
        <Icon className="size-5" />
      </span>
      <p className="mt-4 text-xs text-muted-foreground">{label}</p>
      <strong className="mt-1 block text-2xl">{value}</strong>
      <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>
    </div>
  );
}
function Empty({
  text,
  href,
  action,
}: {
  text: string;
  href: string;
  action: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
      <Sparkles className="mx-auto size-7 text-muted-foreground" />
      <p className="mt-3 text-sm text-muted-foreground">{text}</p>
      <Link
        href={href}
        className="mt-3 inline-block text-sm font-semibold text-primary"
      >
        {action}
      </Link>
    </div>
  );
}
