'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { type ReactNode, type SyntheticEvent, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, LockKeyhole, LogIn, Minus, Plus, ShoppingBag, Tag, Trash2, Truck } from 'lucide-react';
import Link from '@/components/app-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCart } from '@/features/cart/use-cart';
import { clearAuthSession, readAuthSession } from '@/lib/auth-session';
import { money } from '@/lib/format';
import { ApiError } from '@/lib/http/client';
import type { CouponQuote, Order } from '@/types';
import { checkoutApi } from '../api';
import type { CheckoutDetails, PaymentMethod } from '../types';
import { BankTransferPanel } from './bank-transfer-panel';
import { CheckoutSuccess } from './checkout-success';

const emptyDetails: CheckoutDetails = {
  customerName: '', email: '', phone: '', shippingAddress: '', customerNote: '',
};

export function CheckoutPage() {
  const router = useRouter();
  const cart = useCart();
  const refreshFromProducts = cart.refreshFromProducts;
  const [details, setDetails] = useState(emptyDetails);
  const [token, setToken] = useState('');
  const [authResolved, setAuthResolved] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<(CouponQuote & { subtotal: number }) | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [cartNotice, setCartNotice] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    const session = readAuthSession();
    const customerToken = session?.roles.includes('CUSTOMER') ? session.accessToken : '';
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      if (cancelled) return;
      setToken(customerToken);
      setAuthResolved(true);
      void Promise.allSettled([
        checkoutApi.products(),
        customerToken ? checkoutApi.profile(customerToken) : Promise.resolve(null),
      ]).then(([productsResult, profileResult]) => {
        if (cancelled) return;
        if (productsResult.status === 'fulfilled') refreshFromProducts(productsResult.value);
        else setCartNotice('Chưa thể làm mới giá và tồn kho. Máy chủ vẫn sẽ kiểm tra lại trước khi tạo đơn.');
        if (profileResult.status === 'fulfilled' && profileResult.value) {
          const profile = profileResult.value;
          setDetails((current) => ({
            ...current,
            customerName: profile.fullName,
            email: profile.email,
            phone: profile.phone ?? '',
            shippingAddress: profile.addresses?.[0] ?? '',
          }));
        } else if (profileResult.status === 'rejected'
          && profileResult.reason instanceof ApiError
          && (profileResult.reason.status === 401 || profileResult.reason.status === 403)) {
          clearAuthSession();
          setToken('');
          setCartNotice('Phiên đăng nhập đã hết hạn. Giỏ hàng vẫn được giữ, vui lòng đăng nhập lại để thanh toán.');
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [refreshFromProducts]);

  const couponIsCurrent = Boolean(appliedCoupon
    && appliedCoupon.subtotal === cart.subtotal
    && appliedCoupon.code.toUpperCase() === couponCode.trim().toUpperCase());
  const discount = couponIsCurrent ? appliedCoupon?.discount ?? 0 : 0;
  const shippingFee = cart.subtotal >= 2_000_000 || cart.subtotal === 0 ? 0 : 50_000;
  const total = Math.max(0, cart.subtotal + shippingFee - discount);
  const unavailableItems = useMemo(() => cart.items.filter((item) => item.available < item.quantity), [cart.items]);
  const canCheckout = cart.items.length > 0 && unavailableItems.length === 0;

  const setField = (field: keyof CheckoutDetails, value: string) => {
    setDetails((current) => ({ ...current, [field]: value }));
  };

  const applyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code || checkingCoupon) return;
    setCheckingCoupon(true);
    setCouponError('');
    try {
      const quote = await checkoutApi.validateCoupon(code, cart.subtotal);
      setCouponCode(quote.code);
      setAppliedCoupon({ ...quote, subtotal: cart.subtotal });
    } catch (caught) {
      setAppliedCoupon(null);
      setCouponError(caught instanceof Error ? caught.message : 'Mã ưu đãi chưa hợp lệ.');
    } finally {
      setCheckingCoupon(false);
    }
  };

  const submit = async (event: SyntheticEvent<HTMLFormElement, SubmitEvent>) => {
    event.preventDefault();
    if (!token) {
      router.push('/account?next=/cart');
      return;
    }
    if (!canCheckout || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const created = await checkoutApi.createOrder({
        ...details,
        paymentMethod,
        couponCode: couponIsCurrent ? appliedCoupon?.code ?? null : null,
        items: cart.items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
      }, token);
      setOrder(created);
      cart.clear();
    } catch (caught) {
      if (caught instanceof ApiError && (caught.status === 401 || caught.status === 403)) {
        clearAuthSession();
        setToken('');
        router.push('/account?next=/cart&reason=session-expired');
        return;
      }
      setError(caught instanceof Error ? caught.message : 'Không thể tạo đơn hàng');
    } finally {
      setSubmitting(false);
    }
  };

  if (order) return <CheckoutSuccess order={order} />;

  return (
    <main className="min-h-screen bg-muted/35">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <Link href="/catalog" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" /> Tiếp tục mua sắm</Link>
        <h1 className="text-3xl font-black tracking-[-0.04em]">Giỏ hàng và thanh toán</h1>
        <p className="mt-2 text-sm text-muted-foreground">Giá và tồn kho được làm mới từ máy chủ khi mở trang.</p>
        {cartNotice && <p className="mt-5 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"><AlertTriangle className="size-4 shrink-0" /> {cartNotice}</p>}

        {cart.items.length === 0 ? <EmptyCart /> : (
          <form onSubmit={submit} className="mt-8 grid gap-7 lg:grid-cols-[1.15fr_.85fr]">
            <div className="space-y-6">
              <CartItems cart={cart} />
              {token
                ? <ShippingForm details={details} setField={setField} emailLocked />
                : <CheckoutLoginGate authResolved={authResolved} />}
            </div>
            <aside className="h-fit rounded-3xl border bg-card p-6 shadow-sm lg:sticky lg:top-6">
              <h2 className="font-bold">Tóm tắt đơn hàng</h2>
              <div className="mt-5 rounded-2xl bg-muted/60 p-3">
                <label htmlFor="coupon" className="flex items-center gap-2 text-xs font-bold"><Tag className="size-3.5 text-primary" /> Mã ưu đãi</label>
                <div className="mt-2 flex gap-2">
                  <Input id="coupon" value={couponCode} onChange={(event) => { setCouponCode(event.target.value.toUpperCase()); setCouponError(''); }} placeholder="PLAYSTATION10" />
                  <Button type="button" variant="outline" disabled={!couponCode.trim() || checkingCoupon} onClick={applyCoupon}>{checkingCoupon ? 'Đang kiểm tra' : 'Áp dụng'}</Button>
                </div>
                {couponIsCurrent && appliedCoupon && <p className="mt-2 text-xs text-emerald-700"><CheckCircle2 className="mr-1 inline size-3.5" />{appliedCoupon.description}</p>}
                {appliedCoupon && !couponIsCurrent && <p className="mt-2 text-xs text-amber-700">Giỏ hàng đã thay đổi. Vui lòng áp dụng lại mã.</p>}
                {couponError && <p className="mt-2 text-xs text-rose-700">{couponError}</p>}
              </div>
              <div className="mt-5 space-y-3 border-b pb-5 text-sm">
                <SummaryRow label="Tiền hàng" value={money.format(cart.subtotal)} />
                <SummaryRow label="Phí giao hàng" value={shippingFee === 0 ? 'Miễn phí' : money.format(shippingFee)} positive={shippingFee === 0} />
                {discount > 0 && <SummaryRow label="Ưu đãi" value={`−${money.format(discount)}`} positive />}
              </div>
              <div className="flex justify-between py-5"><span className="font-bold">Tổng thanh toán</span><strong className="text-xl text-primary">{money.format(total)}</strong></div>
              {token ? (
                <>
                  <fieldset className="space-y-3">
                    <legend className="mb-3 text-sm font-bold">Phương thức thanh toán</legend>
                    <PaymentOption value="COD" current={paymentMethod} label="Thanh toán khi nhận hàng" onChange={setPaymentMethod} />
                    <PaymentOption value="BANK_TRANSFER" current={paymentMethod} label="Chuyển khoản ngân hàng bằng QR" onChange={setPaymentMethod} />
                  </fieldset>
                  {paymentMethod === 'BANK_TRANSFER' && <div className="mt-4"><BankTransferPanel compact /></div>}
                </>
              ) : authResolved ? (
                <p className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                  Đăng nhập để mở thông tin nhận hàng và phương thức thanh toán.
                </p>
              ) : null}
              {unavailableItems.length > 0 && <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Một số sản phẩm không còn đủ tồn kho. Hãy giảm số lượng hoặc xóa khỏi giỏ.</p>}
              {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
              {authResolved && !token ? (
                <Button type="button" onClick={() => router.push('/account?next=/cart')} className="mt-5 h-11 w-full rounded-xl font-bold">
                  <LogIn /> Đăng nhập để thanh toán
                </Button>
              ) : (
                <Button disabled={!authResolved || submitting || !canCheckout} type="submit" className="mt-5 h-11 w-full rounded-xl font-bold">
                  {!authResolved ? 'Đang kiểm tra đăng nhập...' : submitting ? 'Đang tạo đơn...' : 'Xác nhận đặt hàng'}
                </Button>
              )}
              <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground"><Truck className="size-3.5" /> Hàng được giữ sau khi máy chủ xác nhận đơn</p>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}

function CheckoutLoginGate({ authResolved }: { authResolved: boolean }) {
  return (
    <section className="rounded-3xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white p-6 shadow-sm">
      <span className="grid size-11 place-items-center rounded-2xl bg-primary text-white"><LockKeyhole className="size-5" /></span>
      <h2 className="mt-4 text-lg font-bold">{authResolved ? 'Đăng nhập để tiếp tục thanh toán' : 'Đang kiểm tra phiên đăng nhập'}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {authResolved
          ? 'Sản phẩm trong giỏ vẫn được giữ nguyên. Sau khi đăng nhập, bạn sẽ quay lại đây để nhập địa chỉ và chọn phương thức thanh toán.'
          : 'Vui lòng chờ trong giây lát.'}
      </p>
      {authResolved && (
        <Link href="/account?next=/cart" className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white">
          <LogIn className="size-4" /> Đăng nhập hoặc tạo tài khoản
        </Link>
      )}
    </section>
  );
}

function EmptyCart() {
  return <section className="mt-8 rounded-3xl border border-dashed bg-card py-20 text-center"><ShoppingBag className="mx-auto size-10 text-muted-foreground" /><h2 className="mt-4 text-xl font-bold">Giỏ hàng đang trống</h2><p className="mt-2 text-sm text-muted-foreground">Hãy chọn một sản phẩm bạn yêu thích.</p><Link href="/catalog" className="mt-6 inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-white">Khám phá sản phẩm</Link></section>;
}

function CartItems({ cart }: { cart: ReturnType<typeof useCart> }) {
  return <section className="overflow-hidden rounded-3xl border bg-card shadow-sm"><div className="border-b px-6 py-4"><h2 className="font-bold">Sản phẩm ({cart.itemCount})</h2></div><div className="divide-y">{cart.items.map((item) => <article key={item.variantId} className="flex gap-4 p-5 sm:gap-5"><div className="size-24 shrink-0 rounded-2xl bg-blue-50 p-2"><Image unoptimized width={96} height={96} className="h-full w-full object-contain mix-blend-multiply" src={item.imageUrl} alt={item.productName} /></div><div className="min-w-0 flex-1"><div className="flex justify-between gap-3"><div><h3 className="font-bold">{item.productName}</h3><p className="mt-1 text-xs text-muted-foreground">{item.variantName}</p><p className={`mt-1 text-xs ${item.available >= item.quantity ? 'text-emerald-700' : 'text-rose-700'}`}>{item.available > 0 ? `Còn ${item.available} sản phẩm` : 'Tạm hết hàng'}</p></div><strong className="whitespace-nowrap text-primary">{money.format(item.price * item.quantity)}</strong></div><div className="mt-4 flex items-center justify-between"><div className="flex items-center rounded-lg border"><Button type="button" variant="ghost" size="icon-sm" disabled={item.quantity <= 1} onClick={() => cart.setQuantity(item.variantId, item.quantity - 1)} aria-label={`Giảm số lượng ${item.productName}`}><Minus /></Button><span className="w-8 text-center text-sm font-semibold">{item.quantity}</span><Button type="button" variant="ghost" size="icon-sm" disabled={item.quantity >= item.available} onClick={() => cart.setQuantity(item.variantId, item.quantity + 1)} aria-label={`Tăng số lượng ${item.productName}`}><Plus /></Button></div><Button type="button" variant="ghost" size="sm" className="text-muted-foreground hover:text-rose-600" onClick={() => cart.removeItem(item.variantId)}><Trash2 /> Xóa</Button></div></div></article>)}</div></section>;
}

function ShippingForm({ details, setField, emailLocked }: { details: CheckoutDetails; setField: (field: keyof CheckoutDetails, value: string) => void; emailLocked: boolean }) {
  return <section className="rounded-3xl border bg-card p-6 shadow-sm"><h2 className="font-bold">Thông tin nhận hàng</h2>{emailLocked && <p className="mt-1 text-xs text-emerald-700">Đơn sẽ được liên kết với tài khoản đang đăng nhập.</p>}<div className="mt-5 grid gap-4 sm:grid-cols-2"><Field id="customerName" label="Họ và tên"><Input id="customerName" required value={details.customerName} onChange={(event) => setField('customerName', event.target.value)} autoComplete="name" /></Field><Field id="phone" label="Số điện thoại"><Input id="phone" required value={details.phone} onChange={(event) => setField('phone', event.target.value)} pattern="[0-9]{9,11}" inputMode="tel" autoComplete="tel" /></Field><Field id="email" label="Email" wide><Input id="email" required type="email" value={details.email} onChange={(event) => setField('email', event.target.value)} readOnly={emailLocked} autoComplete="email" /></Field><Field id="shippingAddress" label="Địa chỉ giao hàng" wide><Input id="shippingAddress" required value={details.shippingAddress} onChange={(event) => setField('shippingAddress', event.target.value)} autoComplete="street-address" /></Field><Field id="customerNote" label="Ghi chú đơn hàng" wide><Textarea id="customerNote" value={details.customerNote} onChange={(event) => setField('customerNote', event.target.value)} placeholder="Thời gian nhận hàng, yêu cầu xuất hóa đơn..." /></Field></div></section>;
}

function Field({ id, label, wide, children }: { id: string; label: string; wide?: boolean; children: ReactNode }) {
  return <label htmlFor={id} className={`text-sm font-medium ${wide ? 'sm:col-span-2' : ''}`}>{label}<span className="mt-2 block">{children}</span></label>;
}

function PaymentOption({ value, current, label, onChange }: { value: PaymentMethod; current: PaymentMethod; label: string; onChange: (value: PaymentMethod) => void }) {
  return <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${current === value ? 'border-primary bg-blue-50' : ''}`}><input type="radio" name="paymentMethod" value={value} checked={current === value} onChange={() => onChange(value)} />{label}</label>;
}

function SummaryRow({ label, value, positive }: { label: string; value: string; positive?: boolean }) {
  return <div className={`flex justify-between ${positive ? 'font-medium text-emerald-700' : 'text-muted-foreground'}`}><span>{label}</span><span>{value}</span></div>;
}
