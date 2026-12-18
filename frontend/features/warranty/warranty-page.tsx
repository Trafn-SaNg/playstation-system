'use client';

import { type SyntheticEvent, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardPlus,
  Gamepad2,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { readAuthSession } from '@/features/auth/session';
import { catalogApi } from '@/features/catalog/api';
import { supportApi } from '@/features/support/api';
import type { WarrantyClaim, WarrantyLookup } from '@/types';

export default function WarrantyPage() {
  const [serial, setSerial] = useState<WarrantyLookup | null>(null);
  const [productName, setProductName] = useState('');
  const [claim, setClaim] = useState<WarrantyClaim | null>(null);
  const [error, setError] = useState('');
  const [claimError, setClaimError] = useState('');
  const [busy, setBusy] = useState(false);
  const lookup = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const raw = new FormData(event.currentTarget).get('serial');
    const value = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
    try {
      const result = await supportApi.lookupWarranty(value);
      setSerial(result);
      const products = await catalogApi.list().catch(() => []);
      setProductName(products.find((product) => product.variants.some((variant) => variant.sku === result.sku))?.name ?? '');
    } catch (caught) {
      setSerial(null);
      setProductName('');
      setError(caught instanceof Error ? caught.message : 'Không tìm thấy serial phù hợp.');
    } finally {
      setBusy(false);
    }
  };
  const submitClaim = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!serial) return;
    setBusy(true);
    setClaimError('');
    const form = new FormData(event.currentTarget);
    const text = (key: string) => {
      const value = form.get(key);
      return typeof value === 'string' ? value : '';
    };
    const payload = {
      serialNumber: serial.serialNumber,
      orderCode: text('orderCode'),
      customerName: text('customerName'),
      email: text('email'),
      phone: text('phone'),
      issueDescription: text('issueDescription'),
    };
    try {
      setClaim(await supportApi.createWarrantyClaim(payload, readAuthSession()?.accessToken));
    } catch (caught) {
      setClaim(null);
      setClaimError(caught instanceof Error ? caught.message : 'Không thể gửi yêu cầu bảo hành');
    } finally {
      setBusy(false);
    }
  };
  const valid =
    serial?.warrantyUntil && new Date(serial.warrantyUntil) > new Date();
  return (
    <main className="min-h-screen bg-muted/25">
      <section className="tech-surface relative overflow-hidden bg-[#07132f] px-5 py-16 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(37,99,235,.4),transparent_28%)]" />
        <div data-reveal="scale" className="relative z-10 mx-auto max-w-3xl text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-600">
            <ShieldCheck className="size-7" />
          </span>
          <p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-blue-300">
            PlayStation System Care
          </p>
          <h1 className="mt-3 text-5xl font-black tracking-[-.055em]">
            Trung tâm bảo hành
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-blue-100/70">
            Tra cứu thời hạn theo serial và gửi yêu cầu kỹ thuật trong vài phút.
          </p>
          <form
            onSubmit={lookup}
            className="tech-frame mx-auto mt-8 flex max-w-xl gap-2 rounded-2xl bg-white p-2"
          >
            <Input
              name="serial"
              required
              className="h-11 border-0 bg-transparent font-mono text-[#12213d] shadow-none"
              placeholder="Nhập serial thiết bị"
              aria-label="Serial thiết bị"
            />
            <Button type="submit" disabled={busy} className="h-11 px-6">
              <Search /> Tra cứu
            </Button>
          </form>
          {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        {claim ? (
          <section data-reveal="scale" data-spotlight className="tech-card relative mx-auto max-w-2xl rounded-3xl border bg-card p-8 text-center shadow-xl">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 />
            </span>
            <h2 className="mt-5 text-2xl font-black">Đã tiếp nhận yêu cầu</h2>
            <p className="mt-2 text-muted-foreground">
              Mã bảo hành của bạn là{' '}
              <strong className="text-foreground">{claim.code}</strong>.
            </p>
            <div className="mt-6 rounded-2xl bg-muted p-4 text-left text-sm">
              <p>
                <strong>Serial:</strong> {claim.serialNumber}
              </p>
              <p className="mt-2">
                <strong>Trạng thái:</strong> Đã tiếp nhận
              </p>
            </div>
            <Button
              className="mt-6"
              onClick={() => {
                setClaim(null);
                setSerial(null);
                setProductName('');
              }}
            >
              Tạo tra cứu mới
            </Button>
          </section>
        ) : serial ? (
          <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
            <section data-reveal="left" data-spotlight className="tech-card relative h-fit rounded-3xl border bg-card p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.15em] text-primary">
                    Thông tin thiết bị
                  </p>
                  <h2 className="mt-2 text-xl font-black">{productName || 'Thiết bị PlayStation'}</h2>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">{serial.sku}</p>
                </div>
                <Badge
                  className={
                    valid
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-rose-100 text-rose-700'
                  }
                >
                  {valid ? 'Còn bảo hành' : 'Hết bảo hành'}
                </Badge>
              </div>
              <dl className="mt-6 space-y-4 text-sm">
                <div className="rounded-xl bg-muted/60 p-4">
                  <dt className="text-xs text-muted-foreground">Serial</dt>
                  <dd className="mt-1 font-mono font-bold">
                    {serial.serialNumber}
                  </dd>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-muted/60 p-4">
                    <dt className="text-xs text-muted-foreground">
                      Ngày hết hạn
                    </dt>
                    <dd className="mt-1 font-semibold">
                      {serial.warrantyUntil
                        ? new Date(serial.warrantyUntil).toLocaleDateString(
                            'vi-VN',
                          )
                        : 'Chưa kích hoạt'}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-muted/60 p-4">
                    <dt className="text-xs text-muted-foreground">Tình trạng thiết bị</dt>
                    <dd className="mt-1 font-semibold">{serial.status}</dd>
                  </div>
                </div>
              </dl>
              <div className="mt-6 grid grid-cols-3 gap-2 text-center text-[10px]">
                {[
                  [Gamepad2, 'Mua hàng'],
                  [CalendarCheck, 'Kích hoạt'],
                  [ShieldCheck, 'Bảo hành'],
                ].map(([Icon, label], index) => {
                  const I = Icon as typeof Gamepad2;
                  return (
                    <div key={label as string}>
                      <span className="mx-auto grid size-9 place-items-center rounded-full bg-primary text-white">
                        <I className="size-4" />
                      </span>
                      <p className="mt-2 font-semibold">{label as string}</p>
                      {index < 2 && <span className="hidden" />}
                    </div>
                  );
                })}
              </div>
            </section>
            <form
              onSubmit={submitClaim}
              className="rounded-3xl border bg-card p-6 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-primary">
                  <Wrench className="size-5" />
                </span>
                <div>
                  <h2 className="font-bold">Gửi yêu cầu kỹ thuật</h2>
                  <p className="text-xs text-muted-foreground">
                    Kỹ thuật viên phản hồi trong giờ làm việc.
                  </p>
                </div>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label htmlFor="warranty-customer-name" className="space-y-1.5 text-sm font-medium"><span>Họ và tên</span><Input id="warranty-customer-name" required name="customerName" autoComplete="name" /></label>
                <label htmlFor="warranty-phone" className="space-y-1.5 text-sm font-medium"><span>Số điện thoại</span><Input id="warranty-phone" required name="phone" inputMode="tel" autoComplete="tel" /></label>
                <label htmlFor="warranty-email" className="space-y-1.5 text-sm font-medium"><span>Email mua hàng</span><Input id="warranty-email" required name="email" type="email" autoComplete="email" /></label>
                <label htmlFor="warranty-order-code" className="space-y-1.5 text-sm font-medium"><span>Mã đơn hàng sở hữu thiết bị</span><Input
                    id="warranty-order-code"
                    required
                    name="orderCode"
                    placeholder="PS..."
                  /></label>
                <label htmlFor="warranty-issue" className="space-y-1.5 text-sm font-medium sm:col-span-2"><span>Mô tả sự cố</span><Textarea
                    id="warranty-issue"
                    required
                    name="issueDescription"
                    className="min-h-28"
                    placeholder="Mô tả lỗi, thời điểm phát sinh và tình trạng thiết bị..."
                  /></label>
              </div>
              <Button type="submit" disabled={!valid || busy} className="mt-5 w-full">
                <ClipboardPlus /> Gửi yêu cầu bảo hành
              </Button>
              {claimError && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{claimError}</p>}
            </form>
          </div>
        ) : (
          <section className="grid gap-5 sm:grid-cols-3">
            {[
              [
                Search,
                'Tra cứu tức thì',
                'Kiểm tra trạng thái và thời hạn theo serial.',
              ],
              [
                Wrench,
                'Tiếp nhận kỹ thuật',
                'Mô tả sự cố và hẹn lịch kiểm tra.',
              ],
              [
                ShieldCheck,
                'Minh bạch tiến độ',
                'Theo dõi từng giai đoạn sửa chữa.',
              ],
            ].map(([Icon, title, text]) => {
              const I = Icon as typeof Search;
              return (
                <article
                  key={title as string}
                  className="rounded-3xl border bg-card p-6"
                >
                  <I className="size-7 text-primary" />
                  <h2 className="mt-5 font-bold">{title as string}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {text as string}
                  </p>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
