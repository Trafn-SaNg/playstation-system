'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/app-link';
import {
  ArrowRight, Box, CircleUserRound, Gamepad2, GitCompareArrows, Headphones, Heart, LifeBuoy, Search,
  ShieldCheck, ShoppingBag, Sparkles, Star,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCart } from '@/features/cart/use-cart';
import { catalogApi } from '@/features/catalog/api';
import { useWishlist } from '@/features/wishlist/wishlist-provider';
import {
  HomeAbout, HomeCinema, HomePromiseStrip, HomeSignalRail,
  HomeTechnology, HomeTrustAndFaq,
} from '@/features/home/home-brand-experience';
import { HomeNewsSection } from '@/features/news/components/home-news-section';
import type { Product } from '@/types';

const categories = [
  { label: 'Máy PlayStation', icon: Gamepad2, note: 'PS5, PS5 Pro & PS4' },
  { label: 'Tay cầm', icon: Sparkles, note: 'DualSense & DualShock' },
  { label: 'Game', icon: Box, note: 'Đĩa game chính hãng' },
  { label: 'Phụ kiện', icon: Headphones, note: 'Tai nghe, sạc & SSD' },
];

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [addedSku, setAddedSku] = useState('');
  const cart = useCart();
  const wishlist = useWishlist();

  useEffect(() => {
    catalogApi.list().then((data) => {
      setProducts(data);
      setProductsError('');
    }).catch((caught) => {
      setProducts([]);
      setProductsError(caught instanceof Error ? caught.message : 'Không thể tải danh sách sản phẩm');
    }).finally(() => setProductsLoading(false));
  }, []);

  const filtered = useMemo(() => products.filter((product) => {
    const matchesQuery = `${product.name} ${product.description}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = !category || product.category === category;
    return matchesQuery && matchesCategory;
  }), [products, query, category]);

  const addToCart = (product: Product) => {
    const variant = product.variants[0];
    if (!variant || variant.available < 1) return;
    if (cart.addItem(product, variant)) {
      setAddedSku(variant.sku);
      window.setTimeout(() => setAddedSku(''), 1400);
    }
  };

  const selectCategory = (label: string) => {
    setCategory(category === label ? '' : label);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('#san-pham')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto max-w-7xl px-5 pb-10 pt-6 sm:px-8 sm:pt-8">
        <div data-reveal="scale" data-spotlight className="tech-hero tech-surface motion-border-flow motion-sheen group relative isolate overflow-hidden rounded-[2rem] bg-[#07132f] px-7 py-12 text-white shadow-[0_28px_80px_rgba(7,19,47,.18)] sm:px-12 lg:min-h-[470px] lg:px-16 lg:py-16">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_28%,rgba(40,125,255,.32),transparent_26%),radial-gradient(circle_at_65%_90%,rgba(18,62,143,.45),transparent_38%)]" />
          <div className="tech-hero-copy relative z-10 max-w-xl">
            <Badge className="tech-chip mb-6 h-7 border border-blue-300/20 bg-blue-400/15 px-3 text-blue-100"><Sparkles /> PlayStation 5 Slim • Thế hệ mới</Badge>
            <h1 className="text-4xl font-black leading-[1.04] tracking-[-0.055em] sm:text-6xl">Chơi không giới hạn.<br />Sở hữu chất riêng.</h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-blue-100/80 sm:text-lg">Khám phá PS5 Slim cùng kho game và phụ kiện chính hãng. Quản lý serial rõ ràng, giao nhanh và bảo hành tận tâm.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/catalog" className="tech-button motion-press motion-sheen inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#07132f] transition-colors hover:bg-blue-50">Khám phá cửa hàng <ArrowRight className="size-4" /></Link>
              <Link href="/compare" className="tech-button motion-press inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white hover:bg-white/10"><GitCompareArrows className="size-4" /> So sánh sản phẩm</Link>
            </div>
            <div className="mt-9 flex items-center gap-6 text-sm text-blue-100/75">
              <span><strong className="block text-xl text-white">12 tháng</strong>Bảo hành</span><span className="h-9 w-px bg-white/15" />
              <span><strong className="block text-xl text-white">Miễn phí</strong>Giao nội thành</span>
            </div>
          </div>
          <div className="relative z-10 mt-10 min-h-64 lg:absolute lg:inset-y-0 lg:right-2 lg:mt-0 lg:w-[47%]">
            <div className="absolute inset-5 rounded-full bg-blue-400/20 blur-3xl" />
            <Image unoptimized width={800} height={800} preload className="tech-float relative mx-auto h-full max-h-[390px] w-full object-contain drop-shadow-[0_25px_36px_rgba(0,0,0,.32)] transition-transform duration-700 ease-out group-hover:scale-[1.04] group-hover:-rotate-1" src="/products/real/ps5-slim.jpg" alt="Máy PlayStation 5 Slim màu trắng" />
          </div>
        </div>
      </section>

      <HomeSignalRail />
      <HomeAbout productCount={products.length} />

      <section id="danh-muc" className="mx-auto max-w-7xl px-5 py-6 sm:px-8">
        <div className="motion-stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map(({ label, icon: Icon, note }, index) => (
            <button key={label} data-reveal="up" data-reveal-delay={String(index)} data-spotlight onClick={() => selectCategory(label)} className={`tech-card motion-lift motion-press group relative flex items-center gap-4 rounded-2xl border p-4 text-left shadow-sm ${category === label ? 'border-primary bg-blue-50' : 'bg-card hover:border-primary/25'}`}>
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-blue-50 text-primary transition-colors group-hover:bg-primary group-hover:text-white"><Icon className="size-5" /></span>
              <span><strong className="block text-sm">{label}</strong><small className="text-muted-foreground">{note}</small></span>
            </button>
          ))}
        </div>
      </section>

      <section id="san-pham" className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div data-reveal="up" className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2"><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Lựa chọn hàng đầu</p></div>
            <h2 className="text-3xl font-black tracking-[-0.04em]">{category || 'Sản phẩm nổi bật'}</h2>
          </div>
          <div className="relative w-full sm:w-72 md:hidden"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 pl-9" placeholder="Tìm sản phẩm..." /></div>
        </div>

        {productsLoading ? (
          <output className="block rounded-3xl border bg-card py-16 text-center text-sm text-muted-foreground">Đang tải sản phẩm từ cửa hàng…</output>
        ) : productsError ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 py-12 text-center"><h3 className="font-bold text-rose-700">Chưa thể tải sản phẩm</h3><p className="mx-auto mt-2 max-w-lg text-sm text-rose-600">{productsError}. Vui lòng kiểm tra kết nối máy chủ rồi tải lại trang.</p></div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed py-16 text-center"><Search className="mx-auto mb-3 size-8 text-muted-foreground" /><h3 className="font-bold">Không tìm thấy sản phẩm</h3><Button variant="link" onClick={() => { setQuery(''); setCategory(''); }}>Xóa bộ lọc</Button></div>
        ) : (
          <div className="motion-stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((product, index) => {
              const variant = product.variants[0];
              if (!variant) return null;
              const discount = variant.compareAtPrice ? Math.round((1 - variant.price / variant.compareAtPrice) * 100) : 0;
              return (
                <article key={product.id} data-reveal="up" data-reveal-delay={String(index % 6)} data-spotlight className="tech-card motion-lift motion-sheen group relative overflow-hidden rounded-3xl border bg-card shadow-sm">
                  <div className="relative aspect-[1.08] overflow-hidden bg-gradient-to-br from-slate-50 to-blue-50/80 p-5">
                    <Badge className="tech-chip absolute left-4 top-4 z-10 bg-white text-[#07132f] shadow-sm">{product.featured ? 'Nổi bật' : discount > 0 ? `Giảm ${discount}%` : 'Mới'}</Badge>
                    <button onClick={() => wishlist.toggle(product)} className={`motion-press absolute right-4 top-4 z-10 grid size-8 place-items-center rounded-full bg-white shadow-sm hover:text-rose-500 ${wishlist.has(product.id) ? 'text-rose-500' : 'text-muted-foreground'}`} aria-label={`Yêu thích ${product.name}`}><Heart className={`size-4 ${wishlist.has(product.id) ? 'fill-current' : ''}`} /></button>
                    <Link href={`/products/${product.slug}`} className="block h-full"><Image unoptimized width={600} height={600} src={product.imageUrl} alt={product.name} className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105" /></Link>
                  </div>
                  <div className="p-5">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-primary">{product.category}</p>
                    <Link href={`/products/${product.slug}`}><h3 className="font-bold tracking-tight hover:text-primary">{product.name}</h3></Link>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{variant.name}</p>
                    <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-amber-500"><Star className="size-3.5 fill-current" /> {product.reviewCount > 0 ? `${product.averageRating.toFixed(1)}/5` : 'Chưa có đánh giá'}<span className="font-normal text-muted-foreground">({product.reviewCount || 0} đánh giá)</span></p>
                    <div className="mt-4 flex items-end justify-between gap-2">
                      <div><strong className="block text-base text-primary">{money.format(variant.price)}</strong>{variant.compareAtPrice && <span className="text-xs text-muted-foreground line-through">{money.format(variant.compareAtPrice)}</span>}</div>
                      <Button disabled={variant.available < 1} onClick={() => addToCart(product)} size="icon-lg" className="tech-button motion-press rounded-xl" aria-label={`Thêm ${product.name} vào giỏ`}><ShoppingBag /></Button>
                    </div>
                    <p className={`mt-3 text-[11px] font-medium ${addedSku === variant.sku ? 'tech-status-pop' : ''} ${variant.available > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{addedSku === variant.sku ? '✓ Đã thêm vào giỏ' : variant.available > 0 ? `● Còn ${variant.available} sản phẩm` : 'Tạm hết hàng'}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <HomeCinema />
      <HomeTechnology />

      <section className="mx-auto max-w-7xl px-5 pb-14 sm:px-8">
        <div data-reveal="scale" data-spotlight className="tech-panel tech-surface motion-border-flow motion-sheen rounded-[2rem] bg-[#eef5ff] p-6 sm:p-8"><div className="relative z-10 max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Hệ sinh thái PlayStation System</p><h2 className="mt-2 text-3xl font-black tracking-[-0.04em]">Mua sắm và hậu mãi trong một tài khoản</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">Từ so sánh cấu hình đến tích điểm thành viên, theo dõi đơn hàng, bảo hành theo serial và trao đổi với bộ phận hỗ trợ.</p></div><div className="motion-stagger relative z-10 mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[
          ['/account', CircleUserRound, 'Tài khoản thành viên', 'Hồ sơ, điểm thưởng và lịch sử mua hàng'],
          ['/compare', GitCompareArrows, 'So sánh sản phẩm', 'Đặt tối đa 3 lựa chọn cạnh nhau'],
          ['/warranty', ShieldCheck, 'Trung tâm bảo hành', 'Tra cứu serial và gửi yêu cầu trực tuyến'],
          ['/support', LifeBuoy, 'Hỗ trợ khách hàng', 'FAQ, tạo và theo dõi phiếu hỗ trợ'],
        ].map(([href, Icon, title, note], index) => { const ItemIcon = Icon as typeof ShieldCheck; return <Link key={href as string} href={href as string} data-reveal="up" data-reveal-delay={String(index)} data-spotlight className="tech-card motion-lift motion-press motion-sheen group relative rounded-2xl border bg-white p-5 shadow-sm hover:border-primary/30"><span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-primary transition-colors group-hover:bg-primary group-hover:text-white"><ItemIcon className="size-5" /></span><strong className="mt-4 block text-sm">{title as string}</strong><p className="mt-2 text-xs leading-5 text-muted-foreground">{note as string}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary">Mở tính năng <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" /></span></Link>; })}</div></div>
      </section>

      <HomeNewsSection />
      <HomeTrustAndFaq />

      <div id="cam-ket"><HomePromiseStrip /></div>

    </main>
  );
}
