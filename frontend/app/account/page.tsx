'use client';

import { type SyntheticEvent, useEffect, useState } from 'react';
import Link from '@/components/app-link';
import {
  Award,
  Boxes,
  CircleUserRound,
  Gamepad2,
  Headphones,
  Loader2,
  LogOut,
  MapPin,
  ShieldCheck,
  Sparkles,
  TicketCheck,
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
import {
  demoCustomer,
  demoOrders,
  demoSupportTickets,
  demoWarrantyClaims,
} from '@/lib/demo-data';
import type {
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
  CONFIRMED: 'Đã xác nhận',
  PACKING: 'Đóng gói',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

export default function AccountPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [restoring, setRestoring] = useState(true);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [claims, setClaims] = useState<WarrantyClaim[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const load = async (accessToken: string) => {
    const [user, orderData, claimData, ticketData] = await Promise.all([
      api.customerProfile(accessToken),
      api.customerOrders(accessToken),
      api.customerClaims(accessToken),
      api.customerTickets(accessToken),
    ]);
    setProfile(user);
    setOrders(orderData);
    setClaims(claimData);
    setTickets(ticketData);
  };
  useEffect(() => {
    const session = readAuthSession();
    if (!session?.roles.includes('CUSTOMER')) {
      const frame = requestAnimationFrame(() => setRestoring(false));
      return () => cancelAnimationFrame(frame);
    }
    let cancelled = false;
    Promise.all([
      api.customerProfile(session.accessToken),
      api.customerOrders(session.accessToken),
      api.customerClaims(session.accessToken),
      api.customerTickets(session.accessToken),
    ])
      .then(([user, orderData, claimData, ticketData]) => {
        if (cancelled) return;
        setProfile(user);
        setOrders(orderData);
        setClaims(claimData);
        setTickets(ticketData);
      })
      .catch(() => clearAuthSession())
      .finally(() => {
        if (!cancelled) setRestoring(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const demo = () => {
    clearAuthSession();
    setProfile(demoCustomer);
    setOrders(demoOrders);
    setClaims(demoWarrantyClaims);
    setTickets(demoSupportTickets);
    setError('');
  };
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
      if (!result.roles.includes('CUSTOMER'))
        throw new Error('Tài khoản này không thuộc khu vực khách hàng');
      await load(result.accessToken);
      saveAuthSession(result);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Không thể đăng nhập',
      );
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
              Tài khoản khách hàng
            </p>
            <h2 className="mt-2 text-3xl font-black">
              {mode === 'login' ? 'Chào mừng trở lại' : 'Gia nhập PlayStation System'}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {mode === 'login'
                ? 'Đăng nhập để quản lý hành trình mua sắm.'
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
                defaultValue={mode === 'login' ? 'customer@playstationsystem.vn' : ''}
                placeholder="Email"
              />
              <Input
                required
                name="password"
                type="password"
                minLength={8}
                defaultValue={mode === 'login' ? 'Customer@123' : ''}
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
            <Button
              type="button"
              variant="outline"
              onClick={demo}
              className="mt-3 h-10 w-full"
            >
              Xem tài khoản mẫu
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
          <TabsContent value="orders" className="mt-5 space-y-3">
            {orders.length ? (
              orders.map((order) => (
                <article
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5"
                >
                  <div>
                    <strong>{order.code}</strong>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString('vi-VN')} •{' '}
                      {order.items.length || 1} sản phẩm
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge className="bg-blue-100 text-blue-700">
                      {orderLabel[order.status]}
                    </Badge>
                    <strong className="mt-2 block text-primary">
                      {money.format(order.total)}
                    </strong>
                  </div>
                </article>
              ))
            ) : (
              <Empty
                text="Bạn chưa có đơn hàng nào."
                href="/catalog"
                action="Bắt đầu mua sắm"
              />
            )}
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
