'use client';

import Image from 'next/image';
import { Check, Copy, Landmark, QrCode } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { money } from '@/lib/format';
import { bankTransfer } from '../bank-transfer';

type BankTransferPanelProps = {
  orderCode?: string;
  total?: number;
  compact?: boolean;
};

export function BankTransferPanel({ orderCode, total, compact = false }: BankTransferPanelProps) {
  const [copied, setCopied] = useState('');
  const transferContent = orderCode ?? 'Mã đơn sẽ hiển thị sau khi đặt hàng';

  const copy = async (label: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(label);
    window.setTimeout(() => setCopied(''), 1_500);
  };

  return (
    <section className={`overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-blue-50 ${compact ? 'p-4' : 'p-5 sm:p-6'}`}>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white"><Landmark className="size-5" /></span>
        <div>
          <h3 className="font-bold">Chuyển khoản ngân hàng</h3>
          <p className="mt-1 text-sm text-muted-foreground">Quét QR hoặc chuyển khoản đúng nội dung để shop đối soát đơn nhanh.</p>
        </div>
      </div>

      <div className={`mt-5 grid gap-5 ${compact ? '' : 'sm:grid-cols-[190px_1fr] sm:items-center'}`}>
        <div className="mx-auto w-full max-w-[210px] rounded-2xl border bg-white p-2 shadow-sm">
          <Image
            preload={Boolean(orderCode)}
            src={bankTransfer.qrImage}
            alt={`QR chuyển khoản ${bankTransfer.bankName} - ${bankTransfer.accountNumber}`}
            width={568}
            height={1280}
            className="h-auto w-full rounded-xl"
          />
        </div>
        <dl className="space-y-3 text-sm">
          <BankRow label="Ngân hàng" value={bankTransfer.bankName} />
          <BankRow label="Chủ tài khoản" value={bankTransfer.accountName} />
          <BankRow label="Số tài khoản" value={bankTransfer.accountNumber} onCopy={() => copy('account', bankTransfer.accountNumber)} copied={copied === 'account'} />
          {typeof total === 'number' && <BankRow label="Số tiền" value={money.format(total)} onCopy={() => copy('amount', String(Math.round(total)))} copied={copied === 'amount'} />}
          <BankRow label="Nội dung" value={transferContent} onCopy={orderCode ? () => copy('content', transferContent) : undefined} copied={copied === 'content'} />
        </dl>
      </div>

      <p className="mt-4 flex gap-2 rounded-xl bg-white/80 p-3 text-xs leading-5 text-slate-600">
        <QrCode className="mt-0.5 size-4 shrink-0 text-emerald-700" />
        {orderCode
          ? 'Sau khi chuyển khoản, shop sẽ kiểm tra giao dịch và xác nhận đơn. Không chuyển lại nếu trang chưa đổi trạng thái ngay.'
          : 'Hãy đặt hàng trước để nhận mã đơn chính xác. Mã đơn sẽ được dùng làm nội dung chuyển khoản.'}
      </p>
    </section>
  );
}

function BankRow({ label, value, onCopy, copied }: { label: string; value: string; onCopy?: () => void; copied?: boolean }) {
  return (
    <div className="rounded-xl border bg-white/80 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 flex items-center justify-between gap-2 font-semibold">
        <span className="break-all">{value}</span>
        {onCopy && <Button type="button" size="icon-sm" variant="ghost" aria-label={`Sao chép ${label}`} onClick={onCopy}>{copied ? <Check className="text-emerald-600" /> : <Copy />}</Button>}
      </dd>
    </div>
  );
}
