import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import Link from '@/components/app-link';
import { money } from '@/lib/format';
import type { Order } from '@/types';
import { BankTransferPanel } from './bank-transfer-panel';

export function CheckoutSuccess({ order }: { order: Order }) {
  return (
    <main className="mx-auto grid min-h-[70vh] max-w-7xl place-items-center px-5 py-10 sm:px-8">
      <section className="w-full max-w-3xl rounded-3xl border bg-card p-7 text-center shadow-xl sm:p-10">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-600"><CheckCircle2 className="size-9" /></span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-primary">Đặt hàng thành công</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight">Cảm ơn bạn!</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Mã đơn hàng là <strong className="text-foreground">{order.code}</strong>. Trạng thái đơn và thanh toán sẽ được đồng bộ trong tài khoản.</p>
        <div className="mx-auto mt-6 max-w-xl rounded-2xl bg-muted p-4 text-left text-sm">
          <div className="flex justify-between"><span>Tổng thanh toán</span><strong className="text-primary">{money.format(order.total)}</strong></div>
          <div className="mt-2 flex justify-between"><span>Trạng thái</span><span>Chờ xác nhận</span></div>
        </div>
        {order.paymentMethod === 'BANK_TRANSFER' && <div className="mt-6 text-left"><BankTransferPanel orderCode={order.code} total={order.total} /></div>}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/" className="inline-flex h-10 items-center gap-2 rounded-xl border px-5 text-sm font-medium"><ArrowLeft className="size-4" /> Tiếp tục mua sắm</Link>
          <Link href={`/orders/track?code=${order.code}&email=${encodeURIComponent(order.email)}`} className="inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-white">Theo dõi đơn hàng</Link>
        </div>
      </section>
    </main>
  );
}
