'use client';

import { type SyntheticEvent, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from '@/components/app-link';
import {
  Award,
  Boxes,
  CheckCircle2,
  CircleUserRound,
  Clipboard,
  Clock3,
  Gamepad2,
  Gift,
  Headphones,
  LifeBuoy,
  Loader2,
  LogOut,
  MapPin,
  PackageCheck,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  TicketCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { useCart } from '@/features/cart/use-cart';
import { authApi } from '@/features/auth/api';
import { clearAuthSession, readAuthSession, saveAuthSession } from '@/features/auth/session';
import { accountApi } from '@/features/account/api';
import { supportApi } from '@/features/support/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApiError } from '@/lib/http/client';
import type {
  AdminReview,
  Coupon,
  CustomerProfile,
  LoyaltySummary,
  Order,
  Product,
  SupportTicket,
  WarrantyClaim,
} from '@/lib/types';

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});
const formText = (form: FormData, key: string, fallback = '') => {
  const value = form.get(key);
  return typeof value === 'string' ? value : fallback;
};
const orderLabel: Record<string, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Chờ lấy hàng',
  PACKING: 'Chờ lấy hàng',
  SHIPPING: 'Chờ giao hàng',
  DELIVERED: 'Đánh giá',
  COMPLETED: 'Đánh giá',
  CANCELLED: 'Đã hủy',
};

type OrderStage = 'all' | 'confirmation' | 'pickup' | 'shipping' | 'review' | 'cancelled';
const orderStages: Array<{
  value: OrderStage;
  label: string;
  description: string;
  icon: typeof Clock3;
}> = [
  { value: 'all', label: 'Tất cả', description: 'Toàn bộ đơn mua', icon: Boxes },
  { value: 'confirmation', label: 'Chờ xác nhận', description: 'Có thể hủy đơn', icon: Clock3 },
  { value: 'pickup', label: 'Chờ lấy hàng', description: 'Đơn đã xác nhận', icon: PackageCheck },
  { value: 'shipping', label: 'Chờ giao hàng', description: 'Đang vận chuyển', icon: Truck },
  { value: 'review', label: 'Đánh giá', description: 'Sản phẩm đã nhận', icon: Star },
  { value: 'cancelled', label: 'Đã hủy', description: 'Đơn không tiếp tục', icon: XCircle },
];
const stageStatuses: Record<OrderStage, Order['status'][]> = {
  all: ['PENDING', 'CONFIRMED', 'PACKING', 'SHIPPING', 'DELIVERED', 'COMPLETED', 'CANCELLED'],
  confirmation: ['PENDING'],
  pickup: ['CONFIRMED', 'PACKING'],
  shipping: ['SHIPPING'],
  review: ['DELIVERED', 'COMPLETED'],
  cancelled: ['CANCELLED'],
};

export default function AccountPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') === '/cart' ? '/cart' : null;
  const sessionExpired = searchParams.get('reason') === 'session-expired';
  const cart = useCart();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [restoring, setRestoring] = useState(true);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [claims, setClaims] = useState<WarrantyClaim[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [sessionToken, setSessionToken] = useState('');
  const [orderStage, setOrderStage] = useState<OrderStage>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [success, setSuccess] = useState('');

  const load = async (accessToken: string) => {
    const user = await accountApi.profile(accessToken);
    setProfile(user);
    const results = await Promise.allSettled([
      accountApi.orders(accessToken),
      accountApi.warrantyClaims(accessToken),
      accountApi.supportTickets(accessToken),
      accountApi.reviews(accessToken),
      accountApi.products(),
      accountApi.coupons(),
      accountApi.loyalty(accessToken),
    ]);
    const [orderResult, claimResult, ticketResult, reviewResult, productResult, couponResult, loyaltyResult] = results;
    if (orderResult.status === 'fulfilled') setOrders(orderResult.value);
    if (claimResult.status === 'fulfilled') setClaims(claimResult.value);
    if (ticketResult.status === 'fulfilled') setTickets(ticketResult.value);
    if (reviewResult.status === 'fulfilled') setReviews(reviewResult.value);
    if (productResult.status === 'fulfilled') setProducts(productResult.value);
    if (couponResult.status === 'fulfilled') setCoupons(couponResult.value);
    if (loyaltyResult.status === 'fulfilled') setLoyalty(loyaltyResult.value);
    if (results.some((result) => result.status === 'rejected')) {
      setError('Một số dữ liệu tài khoản tạm thời chưa tải được. Vui lòng thử lại sau.');
    }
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
      load(session.accessToken)
        .then(() => {
          if (!cancelled && nextPath) router.replace(nextPath);
        })
        .catch((caught) => {
          if (caught instanceof ApiError && (caught.status === 401 || caught.status === 403)) {
            clearAuthSession();
            if (!cancelled) setSessionToken('');
          } else if (!cancelled) {
            setError(caught instanceof Error ? caught.message : 'Không thể tải dữ liệu tài khoản');
          }
        })
        .finally(() => {
          if (!cancelled) setRestoring(false);
        });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [nextPath, router]);

  useEffect(() => {
    if (!sessionToken || !profile) return;
    const timer = window.setInterval(() => {
      accountApi.orders(sessionToken).then(setOrders).catch(() => undefined);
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
          ? await authApi.login(text('email'), text('password'))
          : await authApi.register({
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
      if (nextPath) {
        router.replace(nextPath);
        return;
      }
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
      const updated = await accountApi.cancelOrder(sessionToken, order.id);
      setOrders((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể hủy đơn hàng');
    } finally {
      setBusy(false);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesStage = stageStatuses[orderStage].includes(order.status);
    const keyword = orderSearch.trim().toLowerCase();
    const haystack = [order.code, order.customerName, ...order.items.map((item) => `${item.productName} ${item.sku}`)]
      .join(' ').toLowerCase();
    return matchesStage && (!keyword || haystack.includes(keyword));
  });

  const reorder = (order: Order) => {
    let added = 0;
    const unavailable: string[] = [];
    order.items.forEach((item) => {
      const product = products.find((candidate) => candidate.variants.some((variant) => variant.sku === item.sku));
      const variant = product?.variants.find((candidate) => candidate.sku === item.sku);
      if (!product || !variant || variant.available < 1) {
        unavailable.push(item.productName);
        return;
      }
      cart.addItemQuantity(product, variant, item.quantity);
      added += Math.min(item.quantity, variant.available);
    });
    if (added) {
      setSuccess(`Đã thêm ${added} sản phẩm vào giỏ${unavailable.length ? `. Hết hàng: ${unavailable.join(', ')}` : ''}.`);
      router.push('/cart');
    } else {
      setError('Các sản phẩm trong đơn hiện đã hết hàng hoặc ngừng kinh doanh.');
    }
  };

  const updateProfile = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile || !sessionToken) return;
    setBusy(true);
    setError('');
    setSuccess('');
    const form = new FormData(event.currentTarget);
    const fullName = formText(form, 'fullName').trim();
    const phone = formText(form, 'phone').trim();
    const addresses = formText(form, 'addresses').split('\n').map((item) => item.trim()).filter(Boolean);
    try {
      setProfile(await accountApi.updateProfile(sessionToken, { fullName, phone, addresses }));
      setSuccess('Đã cập nhật hồ sơ và sổ địa chỉ.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể cập nhật hồ sơ');
    } finally {
      setBusy(false);
    }
  };

  const createSupportTicket = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile) return;
    const formElement = event.currentTarget;
    setBusy(true);
    setError('');
    setSuccess('');
    const form = new FormData(formElement);
    try {
      const ticket = await supportApi.createTicket({
        category: formText(form, 'category', 'ORDER'),
        subject: formText(form, 'subject').trim(),
        message: formText(form, 'message').trim(),
        email: profile.email,
        phone: profile.phone,
      }, sessionToken);
      setTickets((current) => [ticket, ...current]);
      setSuccess(`Đã tạo phiếu ${ticket.code}. Bộ phận CSKH sẽ tiếp nhận sớm.`);
      formElement.reset();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể tạo phiếu hỗ trợ');
    } finally {
      setBusy(false);
    }
  };

  if (restoring)
    return (
      <main className="motion-page grid min-h-screen place-items-center bg-muted/30">
        <div aria-live="polite" data-reveal="scale" className="motion-border-flow rounded-3xl border bg-card px-10 py-8 text-center shadow-lg">
          <Loader2 className="mx-auto size-8 animate-spin text-primary" />
          <p className="mt-3 text-sm text-muted-foreground">
            Đang khôi phục phiên đăng nhập...
          </p>
        </div>
      </main>
    );

  if (!profile)
    return (
      <main className="motion-page min-h-screen bg-muted/30">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 lg:grid-cols-[1fr_.8fr] sm:px-8">
          <section data-reveal="left" className="tech-surface relative overflow-hidden rounded-[2rem] bg-[#07132f] p-8 text-white sm:p-12">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(37,99,235,.38),transparent_32%)]" />
            <div className="relative z-10">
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
              <div className="motion-stagger mt-9 grid gap-4 sm:grid-cols-2">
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
                      className="motion-lift flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm transition-colors hover:bg-white/10"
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
            data-reveal="right"
            data-spotlight
            className="tech-card motion-border-flow relative h-fit rounded-[2rem] border bg-card p-7 shadow-xl sm:p-9"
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
            {nextPath && (
              <output className="mt-5 block rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm leading-6 text-blue-900">
                {sessionExpired
                  ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục thanh toán; giỏ hàng của bạn vẫn được giữ nguyên.'
                  : 'Bạn cần đăng nhập trước khi thanh toán. Sau khi đăng nhập, hệ thống sẽ đưa bạn trở lại giỏ hàng.'}
              </output>
            )}
            <div className="mt-7 space-y-4">
              {mode === 'register' && (
                <>
                  <label htmlFor="auth-full-name" className="block space-y-1.5 text-sm font-medium">
                    <span>Họ và tên</span>
                    <Input id="auth-full-name" required name="fullName" autoComplete="name" placeholder="Nguyễn Văn A" />
                  </label>
                  <label htmlFor="auth-phone" className="block space-y-1.5 text-sm font-medium">
                    <span>Số điện thoại</span>
                    <Input id="auth-phone" required name="phone" inputMode="tel" autoComplete="tel" placeholder="09..." />
                  </label>
                </>
              )}
              <label htmlFor="auth-email" className="block space-y-1.5 text-sm font-medium"><span>Email</span><Input
                  id="auth-email"
                  required
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="ten@email.com"
                /></label>
              <label htmlFor="auth-password" className="block space-y-1.5 text-sm font-medium"><span>Mật khẩu</span><Input
                  id="auth-password"
                  required
                  name="password"
                  type="password"
                  minLength={8}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="Tối thiểu 8 ký tự"
                /></label>
            </div>
            {error && (
              <p role="alert" data-reveal="down" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy} className="motion-press motion-sheen mt-6 h-11 w-full">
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
              className="motion-press mt-5 w-full rounded-lg py-2 text-sm font-medium text-primary transition-colors hover:bg-blue-50"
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
    <main className="motion-page min-h-screen bg-muted/30">
      <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8">
        <div data-reveal="down" className="flex flex-wrap items-start justify-between gap-4">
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
            className="motion-lift motion-press"
            onClick={() => {
              clearAuthSession();
              setProfile(null);
              setLoyalty(null);
              setOrders([]);
              setClaims([]);
              setTickets([]);
              setReviews([]);
              setProducts([]);
              setCoupons([]);
              setSessionToken('');
            }}
          >
            <LogOut /> Đăng xuất
          </Button>
        </div>
        <div className="motion-stagger mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            icon={Award}
            label="Hạng thành viên"
            value={profile.customerTier}
            note={`${(loyalty?.balance ?? profile.loyaltyPoints).toLocaleString('vi-VN')} điểm khả dụng`}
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
        {success && <output data-reveal="down" className="motion-border-flow mt-5 block rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 className="mr-2 inline size-4" />{success}</output>}
        {error && <p role="alert" data-reveal="down" className="motion-border-flow mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><XCircle className="mr-2 inline size-4" />{error}</p>}
        <Tabs defaultValue="orders" data-reveal="up" className="mt-7">
          <TabsList className="motion-lift h-10 max-w-full overflow-x-auto shadow-sm">
            <TabsTrigger value="orders">Đơn hàng</TabsTrigger>
            <TabsTrigger value="membership">Điểm thành viên</TabsTrigger>
            <TabsTrigger value="vouchers">Ưu đãi</TabsTrigger>
            <TabsTrigger value="warranty">Bảo hành</TabsTrigger>
            <TabsTrigger value="support">Hỗ trợ</TabsTrigger>
            <TabsTrigger value="profile">Hồ sơ</TabsTrigger>
          </TabsList>
          <TabsContent value="orders" className="mt-5">
            <div className="motion-stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {orderStages.map(({ value, label, description, icon: Icon }) => {
                const count = orders.filter((order) => stageStatuses[value].includes(order.status)).length;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setOrderStage(value)}
                    aria-pressed={orderStage === value}
                    className={`motion-lift motion-press rounded-2xl border p-4 text-left transition-all duration-300 ${orderStage === value ? 'border-primary bg-blue-50 shadow-md' : 'bg-card hover:border-blue-200 hover:bg-blue-50/40'}`}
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

            <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-bold">{orderStages.find((stage) => stage.value === orderStage)?.label}</h3>
                <p className="text-xs text-muted-foreground">Trạng thái được đồng bộ tự động với trung tâm quản trị.</p>
              </div>
              <div className="flex w-full gap-2 sm:w-auto">
                <div className="relative min-w-0 flex-1 sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                  <Input aria-label="Tìm đơn hàng" value={orderSearch} onChange={(event) => setOrderSearch(event.target.value)} className="pl-9" placeholder="Tìm mã đơn, sản phẩm, SKU..." />
                </div>
                <Button type="button" size="sm" variant="outline" className="motion-press" onClick={() => sessionToken && accountApi.orders(sessionToken).then(setOrders).catch((caught) => setError(caught instanceof Error ? caught.message : 'Không thể làm mới đơn hàng'))}>
                  <RefreshCw /> Làm mới
                </Button>
              </div>
            </div>

            <div className="motion-stagger mt-4 space-y-4">
              {filteredOrders.length ? (
                filteredOrders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      token={sessionToken}
                      busy={busy}
                      reviews={reviews}
                      onCancel={cancelOrder}
                      onReorder={reorder}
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
            </div>
          </TabsContent>
          <TabsContent value="membership" className="mt-5">
            <MembershipPanel profile={profile} loyalty={loyalty} />
          </TabsContent>
          <TabsContent value="vouchers" className="mt-5">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div><h3 className="font-bold">Kho ưu đãi của shop</h3><p className="mt-1 text-xs text-muted-foreground">Chọn mã phù hợp và nhập tại bước thanh toán.</p></div>
              <Link href="/cart" className="motion-press rounded-lg px-2 py-1 text-sm font-semibold text-primary hover:bg-blue-50">Đến giỏ hàng</Link>
            </div>
            <div className="motion-stagger grid gap-4 md:grid-cols-2">
              {coupons.map((coupon) => (
                <article key={coupon.code} data-spotlight className="motion-lift motion-sheen relative overflow-hidden rounded-2xl border bg-card p-5 shadow-sm">
                  <div className="absolute inset-y-0 left-0 w-1.5 bg-primary" />
                  <div className="flex items-start justify-between gap-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-primary"><Gift className="size-5" /></span>
                    <div className="min-w-0 flex-1"><strong className="text-lg text-primary">{coupon.code}</strong><p className="mt-1 text-sm">{coupon.description}</p><p className="mt-2 text-xs text-muted-foreground">Đơn tối thiểu {money.format(coupon.minimumOrder)}{coupon.endsAt ? ` • HSD ${new Date(coupon.endsAt).toLocaleDateString('vi-VN')}` : ''}</p></div>
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <Button type="button" size="sm" variant="outline" className="motion-press" onClick={async () => { await navigator.clipboard.writeText(coupon.code); setSuccess(`Đã sao chép mã ${coupon.code}.`); }}><Clipboard /> Sao chép mã</Button>
                    <Button type="button" size="sm" className="motion-press motion-sheen" onClick={() => router.push('/catalog')}><ShoppingBag /> Mua sắm ngay</Button>
                  </div>
                </article>
              ))}
              {!coupons.length && <Empty text="Hiện chưa có mã ưu đãi khả dụng." href="/catalog" action="Khám phá sản phẩm" />}
            </div>
          </TabsContent>
          <TabsContent value="warranty" className="motion-stagger mt-5 space-y-3">
            {claims.length ? (
              claims.map((claim) => (
                <article
                  key={claim.id}
                  data-spotlight
                  className="motion-lift rounded-2xl border bg-card p-5 transition-shadow hover:shadow-md"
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
          <TabsContent value="support" className="mt-5 grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
            <form onSubmit={createSupportTicket} data-spotlight className="motion-border-flow h-fit rounded-2xl border bg-card p-6 shadow-sm">
              <h3 className="flex items-center gap-2 font-bold"><LifeBuoy className="size-5 text-primary" /> Gửi yêu cầu mới</h3>
              <p className="mt-1 text-xs text-muted-foreground">Hệ thống tự dùng email và số điện thoại trong hồ sơ.</p>
              <select name="category" className="mt-5 h-10 w-full rounded-lg border bg-white px-3 text-sm"><option value="ORDER">Đơn hàng</option><option value="PAYMENT">Thanh toán</option><option value="WARRANTY">Bảo hành</option><option value="PRODUCT">Sản phẩm</option><option value="OTHER">Khác</option></select>
              <Input required name="subject" className="mt-3" placeholder="Tiêu đề yêu cầu" />
              <Textarea required name="message" rows={5} className="mt-3" placeholder="Mô tả chi tiết để shop hỗ trợ nhanh hơn..." />
              <Button type="submit" disabled={busy} className="motion-press motion-sheen mt-4 w-full">{busy ? <><Loader2 className="animate-spin" /> Đang gửi...</> : 'Tạo phiếu hỗ trợ'}</Button>
            </form>
            <section className="motion-stagger space-y-3">
              <div><h3 className="font-bold">Lịch sử hỗ trợ</h3><p className="mt-1 text-xs text-muted-foreground">Theo dõi phản hồi và kết quả xử lý từ shop.</p></div>
              {tickets.length ? tickets.map((ticket) => (
                <article key={ticket.id} data-spotlight className="motion-lift rounded-2xl border bg-card p-5 transition-shadow hover:shadow-md">
                  <div className="flex justify-between gap-3"><div><strong>{ticket.subject}</strong><p className="mt-1 text-xs text-muted-foreground">{ticket.code} • {ticket.category} • {new Date(ticket.createdAt).toLocaleDateString('vi-VN')}</p></div><Badge variant="outline">{ticket.status}</Badge></div>
                  <p className="mt-3 text-sm text-muted-foreground">{ticket.message}</p>
                  {ticket.resolution && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"><strong>Phản hồi:</strong> {ticket.resolution}</p>}
                </article>
              )) : <Empty text="Bạn chưa gửi phiếu hỗ trợ." href="/support" action="Mở trung tâm hỗ trợ" />}
            </section>
          </TabsContent>
          <TabsContent
            value="profile"
            className="mt-5 grid gap-5 lg:grid-cols-2"
          >
            <form onSubmit={updateProfile} data-spotlight className="motion-border-flow rounded-2xl border bg-card p-6 shadow-sm">
              <h3 className="flex items-center gap-2 font-bold"><CircleUserRound className="size-5 text-primary" /> Thông tin cá nhân</h3>
              <label htmlFor="profile-full-name" className="mt-5 block text-xs font-semibold text-muted-foreground">Họ và tên</label><Input id="profile-full-name" required name="fullName" defaultValue={profile.fullName} className="mt-1" />
              <label htmlFor="profile-email" className="mt-4 block text-xs font-semibold text-muted-foreground">Email</label><Input id="profile-email" disabled value={profile.email} className="mt-1" />
              <label htmlFor="profile-phone" className="mt-4 block text-xs font-semibold text-muted-foreground">Số điện thoại</label><Input id="profile-phone" required name="phone" pattern="[0-9]{9,11}" defaultValue={profile.phone} className="mt-1" />
              <label htmlFor="profile-addresses" className="mt-4 flex items-center gap-1 text-xs font-semibold text-muted-foreground"><MapPin className="size-3.5" /> Sổ địa chỉ — mỗi dòng một địa chỉ</label><Textarea id="profile-addresses" name="addresses" rows={5} defaultValue={profile.addresses.join('\n')} className="mt-1" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" />
              <Button type="submit" disabled={busy} className="motion-press motion-sheen mt-5"><Save /> Lưu hồ sơ</Button>
            </form>
            <MembershipSnapshot profile={profile} loyalty={loyalty} />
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
  onReorder,
  onReviewSaved,
}: {
  order: Order;
  token: string;
  busy: boolean;
  reviews: AdminReview[];
  onCancel: (order: Order) => void;
  onReorder: (order: Order) => void;
  onReviewSaved: (review: AdminReview) => void;
}) {
  const reviewReady = order.status === 'DELIVERED' || order.status === 'COMPLETED';
  return (
    <article data-spotlight className="motion-lift overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow duration-300 hover:shadow-lg">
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
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => onCancel(order)} className="motion-press mt-2 border-rose-200 text-rose-700 hover:bg-rose-50">
              <XCircle /> Hủy đơn
            </Button>
          ) : (
            <p className="mt-2 flex items-center justify-end gap-1 text-xs text-muted-foreground">
              <CheckCircle2 className="size-3.5" /> Đơn đã được xác nhận, không thể hủy
            </p>
          )}
        </div>
      </div>
      <OrderProgress status={order.status} />
      <div className="divide-y">
        {order.items.map((item) => (
          <div key={`${order.id}-${item.sku}`} className="p-5 transition-colors hover:bg-blue-50/30">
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-5 py-4">
        <div className="text-xs text-muted-foreground">
          <span>{order.paymentMethod === 'COD' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản ngân hàng'}</span>
          {order.couponCode && <span> • Voucher {order.couponCode} (-{money.format(order.discount)})</span>}
          {order.customerNote && <p className="mt-1">Ghi chú: {order.customerNote}</p>}
        </div>
        <div className="flex gap-2">
          <Link href="/support" className="motion-press inline-flex h-8 items-center gap-2 rounded-lg border bg-white px-3 text-xs font-medium hover:bg-muted"><LifeBuoy className="size-4" /> Cần hỗ trợ</Link>
          {['DELIVERED', 'COMPLETED', 'CANCELLED'].includes(order.status) && <Button type="button" size="sm" className="motion-press motion-sheen" onClick={() => onReorder(order)}><ShoppingBag /> Mua lại</Button>}
        </div>
      </div>
    </article>
  );
}

function OrderProgress({ status }: { status: Order['status'] }) {
  if (status === 'CANCELLED') return <div className="border-b bg-rose-50 px-5 py-3 text-xs font-medium text-rose-700"><XCircle className="mr-2 inline size-4" />Đơn hàng đã hủy và tồn kho đã được hoàn lại.</div>;
  const steps: Array<{ label: string; statuses: Order['status'][] }> = [
    { label: 'Đã đặt', statuses: ['PENDING', 'CONFIRMED', 'PACKING', 'SHIPPING', 'DELIVERED', 'COMPLETED'] },
    { label: 'Đã xác nhận', statuses: ['CONFIRMED', 'PACKING', 'SHIPPING', 'DELIVERED', 'COMPLETED'] },
    { label: 'Đang vận chuyển', statuses: ['SHIPPING', 'DELIVERED', 'COMPLETED'] },
    { label: 'Đã nhận hàng', statuses: ['DELIVERED', 'COMPLETED'] },
  ];
  return (
    <div className="grid grid-cols-4 border-b px-4 py-4 sm:px-8">
      {steps.map((step, index) => {
        const active = step.statuses.includes(status);
        return <div key={step.label} className="relative text-center"><span className={`relative z-10 mx-auto grid size-7 place-items-center rounded-full border-2 text-[10px] font-bold transition-all duration-500 ${active ? 'scale-105 border-primary bg-primary text-white shadow-[0_0_0_5px_rgba(37,99,235,.1)]' : 'border-slate-200 bg-white text-muted-foreground'}`}>{active ? <CheckCircle2 className="size-3.5" /> : index + 1}</span>{index < steps.length - 1 && <i className={`absolute left-[55%] right-[-45%] top-3.5 h-0.5 origin-left transition-all duration-700 ${steps[index + 1].statuses.includes(status) ? 'scale-x-100 bg-primary' : 'scale-x-100 bg-slate-200'}`} />}<span className={`mt-2 block text-[10px] transition-colors sm:text-xs ${active ? 'font-semibold text-primary' : 'text-muted-foreground'}`}>{step.label}</span></div>;
      })}
    </div>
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
      const saved = await accountApi.reviewOrder(token, order.id, {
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
      <div data-reveal="scale" className="motion-border-flow mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 text-sm">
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
    <form onSubmit={submit} className="motion-border-flow mt-4 grid gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4 md:grid-cols-[120px_1fr]">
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
      <Button type="submit" size="sm" disabled={busy || !token} className="motion-press motion-sheen md:col-span-2 md:justify-self-end">
        {busy ? <><Loader2 className="animate-spin" /> Đang gửi...</> : <><Star /> Gửi đánh giá</>}
      </Button>
    </form>
  );
}

const membershipLevels: Array<{
  name: CustomerProfile['customerTier'];
  points: number;
}> = [
  { name: 'MEMBER', points: 0 },
  { name: 'SILVER', points: 1_000 },
  { name: 'GOLD', points: 2_000 },
  { name: 'PLATINUM', points: 5_000 },
];
const tierLabel: Record<CustomerProfile['customerTier'], string> = {
  MEMBER: 'Thành viên',
  SILVER: 'Bạc',
  GOLD: 'Vàng',
  PLATINUM: 'Bạch kim',
};

function membershipProgress(profile: CustomerProfile, loyalty: LoyaltySummary | null) {
  const tier = loyalty?.tier ?? profile.customerTier;
  const balance = loyalty?.balance ?? profile.loyaltyPoints;
  const currentIndex = Math.max(0, membershipLevels.findIndex((level) => level.name === tier));
  const fallbackNext = membershipLevels[currentIndex + 1];
  const currentMinimum = membershipLevels[currentIndex]?.points ?? 0;
  const nextTier = loyalty?.nextTier ?? fallbackNext?.name ?? null;
  const nextThreshold = loyalty?.nextTierThreshold || fallbackNext?.points || currentMinimum;
  const progress = loyalty
    ? loyalty.progressPercent
    : nextTier
      ? ((balance - currentMinimum) / Math.max(1, nextThreshold - currentMinimum)) * 100
      : 100;
  return {
    tier,
    balance,
    nextTier,
    nextThreshold,
    pointsToNext: loyalty?.pointsToNextTier ?? Math.max(0, nextThreshold - balance),
    progress: Math.min(100, Math.max(0, progress)),
  };
}

function MembershipPanel({
  profile,
  loyalty,
}: {
  profile: CustomerProfile;
  loyalty: LoyaltySummary | null;
}) {
  const membership = membershipProgress(profile, loyalty);
  const transactions = loyalty?.transactions ?? [];
  const rateAmount = loyalty?.earnRateAmount ?? 10_000;
  const ratePoints = loyalty?.earnRatePoints ?? 1;
  return (
    <div className="grid gap-5 xl:grid-cols-[.82fr_1.18fr]">
      <section data-spotlight className="motion-lift motion-sheen overflow-hidden rounded-3xl bg-[#07132f] p-6 text-white shadow-sm sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-300">PlayStation Membership</p>
            <h3 className="mt-2 text-3xl font-black">Hạng {tierLabel[membership.tier]}</h3>
          </div>
          <span className="grid size-12 place-items-center rounded-2xl bg-white/10"><Award /></span>
        </div>
        <p className="mt-8 text-xs font-semibold uppercase tracking-wider text-blue-100/60">Điểm khả dụng</p>
        <strong className="mt-1 block text-4xl">{membership.balance.toLocaleString('vi-VN')}</strong>
        <progress
          className="sr-only"
          aria-label="Tiến độ hạng thành viên"
          max={100}
          value={Math.round(membership.progress)}
        />
        <div
          className="mt-5 h-2.5 overflow-hidden rounded-full bg-white/15"
          aria-hidden="true"
        >
          <div className="h-full rounded-full bg-gradient-to-r from-blue-400 to-cyan-300 transition-[width] duration-700 ease-out" style={{ width: `${membership.progress}%` }} />
        </div>
        <div className="mt-3 flex items-start justify-between gap-3 text-xs text-blue-100/70">
          <span>{Math.round(membership.progress)}% tiến độ</span>
          <span className="text-right">{membership.nextTier ? `Còn ${membership.pointsToNext.toLocaleString('vi-VN')} điểm lên ${tierLabel[membership.nextTier]}` : 'Đã đạt hạng cao nhất'}</span>
        </div>
        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <strong className="block text-lg">{ratePoints} điểm / {money.format(rateAmount)}</strong>
            <span className="mt-1 block text-xs leading-5 text-blue-100/60">Điểm chỉ cộng một lần khi đơn được giao thành công.</span>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <strong className="block text-lg">{loyalty ? loyalty.lifetimePoints.toLocaleString('vi-VN') : '—'} điểm</strong>
            <span className="mt-1 block text-xs leading-5 text-blue-100/60">Tổng điểm đã tích lũy trong toàn bộ thời gian.</span>
          </div>
        </div>
        <p className="mt-5 rounded-2xl bg-blue-500/10 p-4 text-xs leading-6 text-blue-100/75">
          Đơn bị hủy không phát sinh điểm. Mỗi giao dịch đều gắn với mã đơn để tránh cộng trùng và giúp bạn kiểm tra lại khi cần.
        </p>
      </section>

      <section className="rounded-3xl border bg-card p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-xl font-black">Lịch sử điểm</h3>
            <p className="mt-1 text-xs text-muted-foreground">Sổ giao dịch được cập nhật trực tiếp từ hệ thống đơn hàng.</p>
          </div>
          {loyalty && <Badge variant="outline">Số dư {loyalty.balance.toLocaleString('vi-VN')}</Badge>}
        </div>
        <div className="motion-stagger mt-5 space-y-3">
          {transactions.length ? transactions.map((transaction) => {
            const positive = transaction.points > 0;
            return (
              <article key={transaction.id} className="motion-lift grid gap-3 rounded-2xl border p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center">
                <span className={`grid size-10 place-items-center rounded-xl ${positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  {positive ? <Award className="size-5" /> : <Gift className="size-5" />}
                </span>
                <div className="min-w-0">
                  <strong className="block text-sm">{transaction.description}</strong>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {transaction.orderCode ? `${transaction.orderCode} • ` : ''}{new Date(transaction.createdAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <strong className={positive ? 'text-emerald-700' : 'text-rose-700'}>{positive ? '+' : ''}{transaction.points.toLocaleString('vi-VN')}</strong>
                  <p className="mt-1 text-xs text-muted-foreground">Số dư {transaction.balanceAfter.toLocaleString('vi-VN')}</p>
                </div>
              </article>
            );
          }) : (
            <div className="rounded-2xl border border-dashed p-10 text-center">
              <Clock3 className="mx-auto size-7 text-muted-foreground" />
              <p className="mt-3 text-sm font-semibold">{loyalty ? 'Chưa có giao dịch điểm' : 'Lịch sử điểm đang được đồng bộ'}</p>
              <p className="mt-1 text-xs text-muted-foreground">Lịch sử sẽ xuất hiện sau khi đơn hàng đủ điều kiện tích điểm.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function MembershipSnapshot({
  profile,
  loyalty,
}: {
  profile: CustomerProfile;
  loyalty: LoyaltySummary | null;
}) {
  const membership = membershipProgress(profile, loyalty);
  return (
    <section data-spotlight className="motion-lift overflow-hidden rounded-2xl bg-[#07132f] p-6 text-white shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-300">Tài khoản thành viên</p><h3 className="mt-2 text-2xl font-black">Hạng {tierLabel[membership.tier]}</h3></div>
        <Award className="size-7 text-blue-300" />
      </div>
      <strong className="mt-7 block text-3xl">{membership.balance.toLocaleString('vi-VN')} điểm</strong>
      <p className="mt-2 text-xs leading-5 text-blue-100/65">Xem chi tiết tiến độ hạng và từng giao dịch tại mục “Điểm thành viên”.</p>
    </section>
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
    <div data-spotlight className="motion-lift motion-sheen rounded-2xl border bg-card p-5 shadow-sm transition-shadow duration-300 hover:shadow-lg">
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
    <div data-reveal="scale" className="motion-border-flow rounded-2xl border border-dashed bg-card p-10 text-center">
      <Sparkles className="mx-auto size-7 text-muted-foreground" />
      <p className="mt-3 text-sm text-muted-foreground">{text}</p>
      <Link
        href={href}
        className="motion-press mt-3 inline-block rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-blue-50"
      >
        {action}
      </Link>
    </div>
  );
}
