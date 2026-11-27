'use client';
/* oxlint-disable next/no-html-link-for-pages -- Full page navigation avoids the Vinext production router swallowing header clicks. */

import { useEffect, useState } from 'react';
import { CircleUserRound, Gamepad2, Heart, Menu, Search, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { api, ApiError } from '@/lib/api';
import {
  AUTH_SESSION_EVENT,
  clearAuthSession,
  readAuthSession,
} from '@/lib/auth-session';

export function StoreHeader({ cartCount = 0, wishlistCount = 0 }: { cartCount?: number; wishlistCount?: number }) {
  const [showAdmin, setShowAdmin] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const syncAdminAccess = async () => {
      const session = readAuthSession();
      if (!session?.roles.includes('ADMIN')) {
        if (!cancelled) setShowAdmin(false);
        return;
      }

      if (!cancelled) setShowAdmin(false);
      try {
        await api.dashboard(session.accessToken);
        if (!cancelled) setShowAdmin(true);
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          const currentSession = readAuthSession();
          if (currentSession?.accessToken === session.accessToken) clearAuthSession();
          if (!cancelled) setShowAdmin(false);
        }
      }
    };

    void syncAdminAccess();
    window.addEventListener('storage', syncAdminAccess);
    window.addEventListener(AUTH_SESSION_EVENT, syncAdminAccess);
    return () => {
      cancelled = true;
      window.removeEventListener('storage', syncAdminAccess);
      window.removeEventListener(AUTH_SESSION_EVENT, syncAdminAccess);
    };
  }, []);

  return <>
    <div className="relative z-[101] border-b border-white/10 bg-[#07132f] text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-2 text-xs sm:px-8">
        <p className="flex items-center gap-2 text-blue-100"><ShieldCheck className="size-3.5" /> Hàng chính hãng • Kiểm tra serial • Bảo hành minh bạch</p>
        <a href="/orders/track" className="pointer-events-auto hidden text-blue-200 hover:text-white sm:block">Tra cứu đơn hàng</a>
      </div>
    </div>
    <header className="pointer-events-auto sticky top-0 z-[100] isolate border-b bg-background/95 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center gap-2 px-5 sm:gap-3 sm:px-8 lg:gap-5">
        <a href="/" className="group pointer-events-auto flex shrink-0 items-center gap-2.5" aria-label="PlayStation System - Trang chủ"><span className="grid size-9 place-items-center rounded-xl bg-primary text-white shadow-sm transition-transform group-hover:-rotate-3 group-hover:scale-105"><Gamepad2 className="size-5" /></span><strong className="hidden tracking-[-0.04em] group-hover:text-primary sm:inline">PLAYSTATION SYSTEM</strong></a>
        <nav className="hidden items-center gap-5 text-sm font-medium lg:flex" aria-label="Điều hướng chính"><a className="pointer-events-auto border-b-2 border-transparent py-2 hover:border-primary/40 hover:text-primary" href="/catalog">Sản phẩm</a><a className="pointer-events-auto border-b-2 border-transparent py-2 hover:border-primary/40 hover:text-primary" href="/compare">So sánh</a><a className="pointer-events-auto border-b-2 border-transparent py-2 hover:border-primary/40 hover:text-primary" href="/warranty">Bảo hành</a><a className="pointer-events-auto border-b-2 border-transparent py-2 hover:border-primary/40 hover:text-primary" href="/support">Hỗ trợ</a><a className="pointer-events-auto border-b-2 border-transparent py-2 hover:border-primary/40 hover:text-primary" href="/orders/track">Tra cứu đơn</a>{showAdmin && <a className="pointer-events-auto border-b-2 border-transparent py-2 hover:border-primary/40 hover:text-primary" href="/admin">Quản trị</a>}</nav>
        <form action="/catalog" method="get" className="relative ml-auto hidden max-w-xs flex-1 md:block"><Input name="q" className="h-10 bg-muted/70 pl-4 pr-10" placeholder="Tìm máy, game, phụ kiện..." aria-label="Tìm kiếm sản phẩm" /><button type="submit" className="pointer-events-auto absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-background hover:text-primary" aria-label="Tìm kiếm"><Search className="size-4" /></button></form>
        <button type="button" onClick={() => setMobileOpen((value) => !value)} className="pointer-events-auto ml-auto grid size-10 place-items-center rounded-xl hover:bg-muted hover:text-primary md:ml-0 lg:hidden" aria-expanded={mobileOpen} aria-controls="mobile-store-navigation" aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}>{mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}</button>
        <a href="/account" className="pointer-events-auto grid size-10 place-items-center rounded-xl hover:bg-muted hover:text-primary" aria-label="Tài khoản khách hàng"><CircleUserRound className="size-4" /></a>
        <a href="/wishlist" className="pointer-events-auto relative grid size-10 place-items-center rounded-xl hover:bg-muted hover:text-primary" aria-label="Danh sách yêu thích"><Heart className="size-4" />{wishlistCount > 0 && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-rose-500 text-[10px] font-bold text-white">{wishlistCount}</span>}</a>
        <a href="/cart" className="pointer-events-auto relative inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-3.5 text-sm font-medium text-white shadow-sm hover:-translate-y-0.5 hover:bg-primary/85 hover:shadow-md" aria-label="Giỏ hàng"><ShoppingBag className="size-4" /><span className="hidden sm:inline">Giỏ hàng</span><span className="grid size-5 place-items-center rounded-full bg-white text-[10px] font-bold text-primary">{cartCount}</span></a>
      </div>
      {mobileOpen && <nav id="mobile-store-navigation" className="mobile-nav-enter border-t bg-background px-5 pb-5 pt-4 shadow-lg lg:hidden" aria-label="Điều hướng di động"><form action="/catalog" method="get" className="relative mb-3 md:hidden"><Input name="q" className="h-10 bg-muted/70 pr-10" placeholder="Tìm máy, game, phụ kiện..." aria-label="Tìm kiếm sản phẩm" /><button type="submit" className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-white hover:text-primary" aria-label="Tìm kiếm"><Search className="size-4" /></button></form><div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><a className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-blue-50 hover:text-primary" href="/catalog">Sản phẩm</a><a className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-blue-50 hover:text-primary" href="/compare">So sánh</a><a className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-blue-50 hover:text-primary" href="/warranty">Bảo hành</a><a className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-blue-50 hover:text-primary" href="/support">Hỗ trợ</a><a className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-blue-50 hover:text-primary" href="/orders/track">Tra cứu đơn</a>{showAdmin && <a className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-blue-50 hover:text-primary" href="/admin">Quản trị</a>}</div></nav>}
    </header>
  </>;
}
