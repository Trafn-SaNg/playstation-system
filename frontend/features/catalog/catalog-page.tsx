'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/app-link';
import {
  ArrowRight,
  Check,
  GitCompareArrows,
  Heart,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import { useCart } from '@/features/cart/use-cart';
import { catalogApi } from '@/features/catalog/api';
import { useCompare } from '@/features/compare/compare-provider';
import { useWishlist } from '@/features/wishlist/wishlist-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Product } from '@/types';

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [price, setPrice] = useState('ALL');
  const [sort, setSort] = useState('featured');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [addedSku, setAddedSku] = useState('');
  const cart = useCart();
  const wishlist = useWishlist();
  const compare = useCompare();

  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setQuery(new URLSearchParams(window.location.search).get('q') ?? ''),
    );
    catalogApi
      .list()
      .then((data) => {
        setProducts(data);
        setLoadError('');
      })
      .catch((caught) => {
        setProducts([]);
        setLoadError(
          caught instanceof Error
            ? caught.message
            : 'Không thể tải danh sách sản phẩm',
        );
      })
      .finally(() => setLoading(false));
    return () => cancelAnimationFrame(frame);
  }, []);

  const categories = [
    'ALL',
    ...new Set(products.map((product) => product.category)),
  ];
  const filtered = useMemo(
    () =>
      products
        .filter((product) => {
          const variant = product.variants[0];
          if (!variant) return false;
          const matchesQuery =
            `${product.name} ${product.description} ${variant.sku}`
              .toLowerCase()
              .includes(query.toLowerCase());
          const matchesCategory =
            category === 'ALL' || product.category === category;
          const matchesPrice =
            price === 'ALL' ||
            (price === 'UNDER2' && variant.price < 2_000_000) ||
            (price === '2TO10' &&
              variant.price >= 2_000_000 &&
              variant.price <= 10_000_000) ||
            (price === 'OVER10' && variant.price > 10_000_000);
          return matchesQuery && matchesCategory && matchesPrice;
        })
        .sort((a, b) => {
          const av = a.variants[0]?.price ?? 0;
          const bv = b.variants[0]?.price ?? 0;
          if (sort === 'price-asc') return av - bv;
          if (sort === 'price-desc') return bv - av;
          if (sort === 'rating') return b.averageRating - a.averageRating;
          return Number(b.featured) - Number(a.featured);
        }),
    [products, query, category, price, sort],
  );

  return (
    <main className="min-h-screen bg-muted/25">
      <section className="tech-surface motion-border-flow motion-sheen relative overflow-hidden border-b bg-[#07132f] px-5 py-10 text-white">
        <div data-reveal="up" className="relative z-10 mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-blue-300">
            PlayStation catalog
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-[-.045em]">
            Tìm đúng thiết bị cho cách bạn chơi
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100/70">
            Lọc theo dòng sản phẩm, ngân sách và tồn kho. Chọn tối đa ba sản
            phẩm để so sánh trực tiếp.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <aside
            data-reveal="left"
            data-spotlight
            className="tech-card motion-sheen relative h-fit overflow-hidden rounded-3xl border bg-card p-5 lg:sticky lg:top-24"
          >
            <h2 className="flex items-center gap-2 font-bold">
              <SlidersHorizontal className="size-4 text-primary" /> Bộ lọc
            </h2>
            <label
              htmlFor="catalog-search"
              className="mt-5 block text-xs font-semibold"
            >
              Tìm kiếm
            </label>
            <div className="tech-search relative mt-2">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="catalog-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="pl-9"
                placeholder="Tên, SKU..."
              />
            </div>
            <label
              htmlFor="catalog-category"
              className="mt-4 block text-xs font-semibold"
            >
              Danh mục
            </label>
            <select
              id="catalog-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="mt-2 h-10 w-full rounded-lg border bg-white px-3 text-sm"
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item === 'ALL' ? 'Tất cả danh mục' : item}
                </option>
              ))}
            </select>
            <label
              htmlFor="catalog-price"
              className="mt-4 block text-xs font-semibold"
            >
              Khoảng giá
            </label>
            <select
              id="catalog-price"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className="mt-2 h-10 w-full rounded-lg border bg-white px-3 text-sm"
            >
              <option value="ALL">Tất cả mức giá</option>
              <option value="UNDER2">Dưới 2 triệu</option>
              <option value="2TO10">2 – 10 triệu</option>
              <option value="OVER10">Trên 10 triệu</option>
            </select>
            <Button
              variant="outline"
              className="tech-button motion-press mt-5 w-full"
              onClick={() => {
                setQuery('');
                setCategory('ALL');
                setPrice('ALL');
              }}
            >
              Xóa bộ lọc
            </Button>
          </aside>
          <section data-reveal="right">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">{filtered.length}</strong>{' '}
                sản phẩm phù hợp
              </p>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="h-10 rounded-lg border bg-white px-3 text-sm"
              >
                <option value="featured">Nổi bật</option>
                <option value="price-asc">Giá thấp đến cao</option>
                <option value="price-desc">Giá cao đến thấp</option>
                <option value="rating">Đánh giá cao</option>
              </select>
            </div>
            {loading ? (
              <output className="block rounded-3xl border bg-card py-20 text-center text-sm text-muted-foreground">
                Đang tải danh mục…
              </output>
            ) : loadError ? (
              <div className="rounded-3xl border border-rose-200 bg-rose-50 py-16 text-center">
                <h3 className="font-bold text-rose-700">
                  Chưa thể tải danh mục
                </h3>
                <p className="mx-auto mt-2 max-w-lg text-sm text-rose-600">
                  {loadError}. Vui lòng kiểm tra kết nối máy chủ rồi tải lại
                  trang.
                </p>
              </div>
            ) : filtered.length ? (
              <div className="motion-stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((product, index) => {
                  const variant = product.variants[0];
                  if (!variant) return null;
                  return (
                    <article
                      key={product.id}
                      data-reveal="up"
                      data-reveal-delay={String(index % 6)}
                      data-spotlight
                      className="tech-card motion-lift motion-sheen group relative overflow-hidden rounded-3xl border bg-card shadow-sm"
                    >
                      <div className="relative aspect-[1.08] bg-gradient-to-br from-slate-50 to-blue-50 p-6">
                        <Badge className="tech-chip absolute left-4 top-4 bg-white text-[#07132f]">
                          {variant.available > 0
                            ? `Còn ${variant.available}`
                            : 'Hết hàng'}
                        </Badge>
                        <button
                          onClick={() => wishlist.toggle(product)}
                          className={`motion-press absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full bg-white shadow ${wishlist.has(product.id) ? 'text-rose-500' : 'text-muted-foreground'}`}
                          aria-label={`Yêu thích ${product.name}`}
                        >
                          <Heart
                            className={`size-4 ${wishlist.has(product.id) ? 'fill-current' : ''}`}
                          />
                        </button>
                        <Link href={`/products/${product.slug}`}>
                          <Image
                            unoptimized
                            width={500}
                            height={500}
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-contain mix-blend-multiply transition duration-500 group-hover:scale-105"
                          />
                        </Link>
                      </div>
                      <div className="p-5">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                          {product.category}
                        </p>
                        <Link
                          href={`/products/${product.slug}`}
                          className="mt-1 block font-bold hover:text-primary"
                        >
                          {product.name}
                        </Link>
                        <p className="mt-2 flex items-center gap-1 text-xs text-amber-500">
                          <Star className="size-3.5 fill-current" />{' '}
                          {product.reviewCount > 0
                            ? `${product.averageRating.toFixed(1)}/5`
                            : 'Chưa có đánh giá'}
                          <span className="text-muted-foreground">
                            ({product.reviewCount})
                          </span>
                        </p>
                        <div className="mt-4 flex items-end justify-between">
                          <strong className="text-lg text-primary">
                            {money.format(variant.price)}
                          </strong>
                          <span className="text-[11px] text-muted-foreground">
                            {variant.storage || variant.edition}
                          </span>
                        </div>
                        <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                          <Button
                            className="tech-button motion-press"
                            disabled={variant.available < 1}
                            onClick={() => {
                              if (cart.addItem(product, variant)) {
                                setAddedSku(variant.sku);
                                window.setTimeout(() => setAddedSku(''), 1400);
                              }
                            }}
                          >
                            <ShoppingBag />{' '}
                            {addedSku === variant.sku
                              ? 'Đã thêm'
                              : 'Thêm vào giỏ'}
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => compare.toggle(product)}
                            className={`motion-press ${compare.has(product.id) ? 'border-primary bg-blue-50 text-primary' : ''}`}
                            aria-label={`So sánh ${product.name}`}
                          >
                            {compare.has(product.id) ? (
                              <Check />
                            ) : (
                              <GitCompareArrows />
                            )}
                          </Button>
                        </div>
                        {addedSku === variant.sku && (
                          <output className="mt-2 block text-xs font-medium text-emerald-600">
                            ✓ Sản phẩm đã có trong giỏ hàng
                          </output>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed bg-card py-20 text-center">
                <Search className="mx-auto size-9 text-muted-foreground" />
                <h3 className="mt-4 font-bold">Không tìm thấy sản phẩm</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Thử thay đổi từ khóa hoặc khoảng giá.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
      {compare.items.length > 0 && (
        <div className="motion-dock tech-surface motion-sheen fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl items-center justify-between overflow-hidden rounded-2xl bg-[#07132f] p-3 pl-5 text-white shadow-2xl">
          <div className="relative z-10">
            <strong className="text-sm">
              Đã chọn {compare.items.length}/3 sản phẩm
            </strong>
            <p className="text-[11px] text-blue-200/70">
              Thêm sản phẩm để đối chiếu cấu hình
            </p>
          </div>
          <Link
            href="/compare"
            className="tech-button motion-press relative z-10 inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold"
          >
            So sánh ngay <ArrowRight className="size-4" />
          </Link>
        </div>
      )}
    </main>
  );
}
