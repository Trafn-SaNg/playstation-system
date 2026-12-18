'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import Link from '@/components/app-link';
import { readAuthSession } from '@/lib/auth-session';

export function AdminGuard({ children }: { children: ReactNode }) {
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    const session = readAuthSession();
    const isAdmin = Boolean(session?.roles.includes('ADMIN'));
    const update = window.setTimeout(() => setAllowed(isAdmin), 0);
    if (!isAdmin) window.location.replace('/account');
    return () => window.clearTimeout(update);
  }, []);

  if (allowed) return children;

  return (
    <main className="motion-page grid min-h-screen place-items-center bg-[#07132f] px-5 text-white">
      <section aria-live="polite" className="motion-border-flow max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 text-center backdrop-blur-sm">
        <Loader2 className="mx-auto size-9 animate-spin text-blue-400" />
        <h1 className="mt-5 text-2xl font-black">Đang xác thực quyền quản trị</h1>
        <p className="mt-2 text-sm text-blue-100/70">Tài khoản quản trị được kiểm tra trước khi tải dữ liệu vận hành.</p>
        {allowed === false && <Link href="/account" className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold">Đến trang đăng nhập</Link>}
      </section>
    </main>
  );
}
