'use client';

import { type SyntheticEvent, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/app-link';
import { ArrowLeft, CheckCircle2, Gamepad2, Minus, Plus, ShieldCheck, ShoppingBag, Tag, Trash2, Truck } from 'lucide-react';
import { useCart } from '@/components/cart-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export default function CartPage() {
  const cart = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BANK_TRANSFER'>('COD');
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState('');
  const shippingFee = cart.subtotal >= 2_000_000 || cart.subtotal === 0 ? 0 : 50_000;

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const created = await api.createOrder({
        customerName: form.get('customerName'),
        email: form.get('email'),
        phone: form.get('phone'),
        shippingAddress: form.get('shippingAddress'),
        paymentMethod,
        couponCode: couponCode || null,
        customerNote: form.get('customerNote'),
        items: cart.items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
      });
      setOrder(created);
      cart.clear();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể tạo đơn hàng');
    } finally {
      setSubmitting(false);
    }
  };

  if (order) {
    return (
      <main className="grid min-h-screen place-items-center bg-muted/40 px-5">
        <section className="w-full max-w-xl rounded-3xl border bg-card p-8 text-center shadow-xl sm:p-12">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-600"><CheckCircle2 className="size-9" /></span>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-primary">Đặt hàng thành công</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight">Cảm ơn bạn!</h1>
          <p className="mt-3 text-muted-foreground">Mã đơn hàng của bạn là <strong className="text-foreground">{order.code}</strong>. Chúng tôi sẽ liên hệ xác nhận trong thời gian sớm nhất.</p>
          <div className="mt-6 rounded-2xl bg-muted p-4 text-left text-sm"><div className="flex justify-between"><span>Tổng thanh toán</span><strong className="text-primary">{money.format(order.total)}</strong></div><div className="mt-2 flex justify-between"><span>Trạng thái</span><span>Chờ xác nhận</span></div></div>
          <div className="mt-7 flex flex-wrap justify-center gap-3"><Link href="/" className="inline-flex h-10 items-center gap-2 rounded-xl border px-5 text-sm font-medium"><ArrowLeft className="size-4" /> Tiếp tục mua sắm</Link><Link href={`/orders/track?code=${order.code}`} className="inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-white">Theo dõi đơn hàng</Link></div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-muted/35">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5"><span className="grid size-9 place-items-center rounded-xl bg-primary text-white"><Gamepad2 className="size-5" /></span><span className="text-lg font-extrabold tracking-[-0.04em]">PLAYSTATION SYSTEM</span></Link>
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-emerald-600" /> Thanh toán an toàn</div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" /> Tiếp tục mua sắm</Link>
        <h1 className="text-3xl font-black tracking-[-0.04em]">Giỏ hàng của bạn</h1>
        <p className="mt-2 text-sm text-muted-foreground">Kiểm tra sản phẩm và nhập thông tin nhận hàng.</p>

        {cart.items.length === 0 ? (
          <section className="mt-8 rounded-3xl border border-dashed bg-card py-20 text-center"><ShoppingBag className="mx-auto size-10 text-muted-foreground" /><h2 className="mt-4 text-xl font-bold">Giỏ hàng đang trống</h2><p className="mt-2 text-sm text-muted-foreground">Hãy chọn một sản phẩm bạn yêu thích.</p><Link href="/" className="mt-6 inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-white">Khám phá sản phẩm</Link></section>
        ) : (
          <form onSubmit={submit} className="mt-8 grid gap-7 lg:grid-cols-[1.15fr_.85fr]">
            <div className="space-y-6">
              <section className="overflow-hidden rounded-3xl border bg-card shadow-sm">
                <div className="border-b px-6 py-4"><h2 className="font-bold">Sản phẩm ({cart.itemCount})</h2></div>
                <div className="divide-y">
                  {cart.items.map((item) => (
                    <article key={item.variantId} className="flex gap-4 p-5 sm:gap-5">
                      <div className="size-24 shrink-0 rounded-2xl bg-blue-50 p-2"><Image unoptimized width={96} height={96} className="h-full w-full object-contain mix-blend-multiply" src={item.imageUrl} alt={item.productName} /></div>
                      <div className="min-w-0 flex-1"><div className="flex justify-between gap-3"><div><h3 className="font-bold">{item.productName}</h3><p className="mt-1 text-xs text-muted-foreground">{item.variantName}</p><p className="mt-1 text-[11px] text-emerald-600">● Kho {item.available}</p></div><strong className="whitespace-nowrap text-primary">{money.format(item.price * item.quantity)}</strong></div>
                        <div className="mt-4 flex items-center justify-between"><div className="flex items-center rounded-lg border"><Button type="button" variant="ghost" size="icon-sm" onClick={() => cart.setQuantity(item.variantId, item.quantity - 1)} aria-label="Giảm số lượng"><Minus /></Button><span className="w-8 text-center text-sm font-semibold">{item.quantity}</span><Button type="button" variant="ghost" size="icon-sm" onClick={() => cart.setQuantity(item.variantId, item.quantity + 1)} aria-label="Tăng số lượng"><Plus /></Button></div><Button type="button" variant="ghost" size="sm" className="text-muted-foreground hover:text-rose-600" onClick={() => cart.removeItem(item.variantId)}><Trash2 /> Xóa</Button></div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section className="rounded-3xl border bg-card p-6 shadow-sm">
                <h2 className="font-bold">Thông tin nhận hàng</h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2"><label htmlFor="customerName" className="text-sm font-medium">Họ và tên<Input id="customerName" required name="customerName" className="mt-2 h-10" placeholder="Nguyễn Văn A" /></label><label htmlFor="phone" className="text-sm font-medium">Số điện thoại<Input id="phone" required name="phone" pattern="[0-9]{9,11}" className="mt-2 h-10" placeholder="0901234567" /></label><label htmlFor="email" className="text-sm font-medium sm:col-span-2">Email<Input id="email" required type="email" name="email" className="mt-2 h-10" placeholder="ban@example.com" /></label><label htmlFor="shippingAddress" className="text-sm font-medium sm:col-span-2">Địa chỉ giao hàng<Input id="shippingAddress" required name="shippingAddress" className="mt-2 h-10" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" /></label><label htmlFor="customerNote" className="text-sm font-medium sm:col-span-2">Ghi chú đơn hàng<Textarea id="customerNote" name="customerNote" className="mt-2" placeholder="Thời gian nhận hàng, yêu cầu xuất hóa đơn..." /></label></div>
              </section>
            </div>

            <aside className="h-fit rounded-3xl border bg-card p-6 shadow-sm lg:sticky lg:top-6">
              <h2 className="font-bold">Tóm tắt đơn hàng</h2>
              <div className="mt-5 rounded-2xl bg-muted/60 p-3"><label htmlFor="coupon" className="flex items-center gap-2 text-xs font-bold"><Tag className="size-3.5 text-primary" /> Mã ưu đãi</label><div className="mt-2 flex gap-2"><Input id="coupon" value={couponCode} onChange={(event) => { setCouponCode(event.target.value.toUpperCase()); setDiscount(0); setCouponMessage(''); }} placeholder="PLAYSTATION10" /><Button type="button" variant="outline" onClick={async () => { if (!couponCode) return; try { const quote = await api.validateCoupon(couponCode, cart.subtotal); setDiscount(quote.discount); setCouponCode(quote.code); setCouponMessage(quote.description); } catch { if (couponCode === 'PLAYSTATION10' && cart.subtotal >= 2_000_000) { setDiscount(Math.min(cart.subtotal * .1, 1_000_000)); setCouponMessage('Giảm 10% — tối đa 1.000.000đ'); } else if (couponCode === 'GAME200' && cart.subtotal >= 1_000_000) { setDiscount(200_000); setCouponMessage('Giảm trực tiếp 200.000đ'); } else setCouponMessage('Mã chưa hợp lệ hoặc chưa đạt giá trị tối thiểu'); } }}>Áp dụng</Button></div>{couponMessage && <p className={`mt-2 text-xs ${discount ? 'text-emerald-600' : 'text-rose-600'}`}>{couponMessage}</p>}</div>
              <div className="mt-5 space-y-3 border-b pb-5 text-sm"><div className="flex justify-between text-muted-foreground"><span>Tiền hàng</span><span>{money.format(cart.subtotal)}</span></div><div className="flex justify-between text-muted-foreground"><span>Phí giao hàng</span><span className={shippingFee === 0 ? 'font-medium text-emerald-600' : ''}>{shippingFee === 0 ? 'Miễn phí' : money.format(shippingFee)}</span></div>{discount > 0 && <div className="flex justify-between text-emerald-600"><span>Ưu đãi</span><span>−{money.format(discount)}</span></div>}</div>
              <div className="flex justify-between py-5"><span className="font-bold">Tổng thanh toán</span><strong className="text-xl text-primary">{money.format(Math.max(0, cart.subtotal + shippingFee - discount))}</strong></div>
              <fieldset className="space-y-3"><legend className="mb-3 text-sm font-bold">Phương thức thanh toán</legend>{[['COD', 'Thanh toán khi nhận hàng'], ['BANK_TRANSFER', 'Chuyển khoản ngân hàng']].map(([value, label]) => <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${paymentMethod === value ? 'border-primary bg-blue-50' : ''}`}><input type="radio" value={value} checked={paymentMethod === value} onChange={() => setPaymentMethod(value as typeof paymentMethod)} />{label}</label>)}</fieldset>
              {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
              <Button disabled={submitting} type="submit" className="mt-5 h-11 w-full rounded-xl font-bold">{submitting ? 'Đang tạo đơn...' : 'Xác nhận đặt hàng'}</Button>
              <p className="mt-4 flex items-center justify-center gap-2 text-[11px] text-muted-foreground"><Truck className="size-3.5" /> Hàng được giữ ngay sau khi đặt</p>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}
