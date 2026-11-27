'use client';

import { type SyntheticEvent, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/app-link';
import {
  Check,
  ChevronRight,
  GitCompareArrows,
  Heart,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { StoreHeader } from '@/components/store-header';
import { useCart } from '@/components/cart-provider';
import { useCompare } from '@/components/compare-provider';
import { useWishlist } from '@/components/wishlist-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import type { Product, Review } from '@/lib/types';
import { openStoreChat } from '@/components/chat-widget';

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

export function ProductDetailClient({
  requestedSlug,
  initialProduct,
  initialReviews,
}: {
  requestedSlug: string;
  initialProduct: Product;
  initialReviews: Review[];
}) {
  const [product, setProduct] = useState(initialProduct);
  const [reviews, setReviews] = useState(initialReviews);
  const [variantId, setVariantId] = useState(
    initialProduct.variants[0]?.id ?? '',
  );
  const [message, setMessage] = useState('');
  const [messageIsError, setMessageIsError] = useState(false);
  const [loadError, setLoadError] = useState('');
  const cart = useCart();
  const compare = useCompare();
  const wishlist = useWishlist();

  useEffect(() => {
    let cancelled = false;
    api
      .product(requestedSlug)
      .then((data) => {
        if (cancelled) return;
        setProduct(data);
        setVariantId(data.variants[0]?.id ?? '');
      })
      .catch((caught) => {
        if (!cancelled && initialProduct.variants.length === 0) {
          setLoadError(caught instanceof Error ? caught.message : 'Không thể tải sản phẩm');
        }
      });
    api
      .reviews(requestedSlug)
      .then((data) => { if (!cancelled) setReviews(data); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [requestedSlug, initialProduct.variants.length]);

  const variant = useMemo(
    () =>
      product.variants.find((item) => item.id === variantId) ??
      product.variants[0],
    [product, variantId],
  );
  if (!variant) return (
    <main className="min-h-screen bg-background">
      <StoreHeader />
      <section className="mx-auto grid min-h-[55vh] max-w-3xl place-items-center px-5 text-center">
        <div className="rounded-3xl border bg-card p-10 shadow-sm">
          <h1 className="text-2xl font-black">{loadError ? 'Không thể mở sản phẩm' : 'Đang tải sản phẩm…'}</h1>
          <p className="mt-3 text-sm text-muted-foreground">{loadError || 'Vui lòng chờ trong giây lát.'}</p>
          <Link href="/catalog" className="mt-6 inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white">Quay lại danh mục</Link>
        </div>
      </section>
    </main>
  );

  const add = () => {
    if (variant.available < 1) return;
    cart.addItem(product, variant);
    setMessageIsError(false);
    setMessage('Đã thêm vào giỏ hàng');
    window.setTimeout(() => setMessage(''), 1800);
  };
  const submitReview = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (key: string) => {
      const value = form.get(key);
      return typeof value === 'string' ? value : '';
    };
    const payload = {
      customerName: text('customerName'),
      email: text('email'),
      rating: Number(text('rating')),
      title: text('title'),
      comment: text('comment'),
    };
    try {
      const created = await api.createReview(product.slug, payload);
      setReviews((current) => [created, ...current]);
    } catch (caught) {
      setMessageIsError(true);
      setMessage(caught instanceof Error ? caught.message : 'Không thể gửi đánh giá');
      return;
    }
    event.currentTarget.reset();
    setMessageIsError(false);
    setMessage('Cảm ơn bạn đã gửi đánh giá');
  };

  return (
    <main className="min-h-screen bg-background">
      <StoreHeader
        cartCount={cart.itemCount}
        wishlistCount={wishlist.items.length}
      />
      <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8">
        <nav className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link href="/">Trang chủ</Link>
          <ChevronRight className="size-3" />
          <span>{product.category}</span>
          <ChevronRight className="size-3" />
          <span className="text-foreground">{product.name}</span>
        </nav>
        <section className="mt-6 grid gap-10 lg:grid-cols-[1.02fr_.98fr]">
          <div data-reveal="left">
            <div data-spotlight className="tech-frame relative aspect-square overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-50 to-blue-50 p-10">
              <Badge className="absolute left-5 top-5 z-10 bg-white text-[#07132f]">
                Chính hãng Sony
              </Badge>
              <Image
                unoptimized
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="tech-float object-contain p-10 mix-blend-multiply"
                src={product.imageUrl}
                alt={product.name}
              />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {['Mặt trước', 'Chi tiết', 'Phụ kiện', 'Đóng gói'].map(
                (label, index) => (
                  <button
                    key={label}
                    className={`rounded-xl border p-2 text-xs ${index === 0 ? 'border-primary bg-blue-50 text-primary' : 'text-muted-foreground'}`}
                  >
                    {label}
                  </button>
                ),
              )}
            </div>
          </div>
          <div data-reveal="right" data-reveal-delay="2" className="py-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              {product.category}
            </p>
            <h1 className="mt-3 text-4xl font-black tracking-[-0.045em]">
              {product.name}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              <span className="flex items-center gap-1 font-bold text-amber-500">
                <Star className="size-4 fill-current" />{' '}
                {product.averageRating || 4.8}
              </span>
              <span className="text-muted-foreground">
                {product.reviewCount || reviews.length} đánh giá
              </span>
              <Badge className="bg-emerald-100 text-emerald-700">
                <PackageCheck /> Còn hàng
              </Badge>
            </div>
            <p className="mt-5 leading-7 text-muted-foreground">
              {product.description}
            </p>
            <div className="mt-7">
              <p className="text-sm font-bold">Chọn phiên bản</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {product.variants.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setVariantId(item.id)}
                    className={`tech-card relative rounded-2xl border p-4 text-left ${variant.id === item.id ? 'border-primary bg-blue-50 ring-1 ring-primary' : ''}`}
                  >
                    <strong className="block text-sm">{item.name}</strong>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      SKU: {item.sku}
                    </span>
                    {variant.id === item.id && (
                      <Check className="absolute right-3 top-3 size-4 text-primary" />
                    )}
                  </button>
                ))}
              </div>
            </div>
            <div data-spotlight className="tech-card tech-panel relative mt-7 rounded-3xl border bg-card p-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">Giá bán</p>
                  <strong className="text-3xl text-primary">
                    {money.format(variant.price)}
                  </strong>
                  {variant.compareAtPrice && (
                    <span className="ml-3 text-sm text-muted-foreground line-through">
                      {money.format(variant.compareAtPrice)}
                    </span>
                  )}
                </div>
                <Badge variant="outline">
                  Còn {variant.available} sản phẩm
                </Badge>
              </div>
              <div className="mt-5 grid grid-cols-[1fr_auto_auto] gap-3">
                <Button
                  disabled={variant.available < 1}
                  onClick={add}
                  className="tech-button h-12 rounded-xl text-base font-bold"
                >
                  <ShoppingBag /> Thêm vào giỏ
                </Button>
                <Button
                  onClick={() => compare.toggle(product)}
                  variant="outline"
                  size="icon-lg"
                  className={
                    compare.has(product.id)
                      ? 'border-primary bg-blue-50 text-primary'
                      : ''
                  }
                  aria-label="Thêm vào danh sách so sánh"
                >
                  <GitCompareArrows />
                </Button>
                <Button
                  onClick={() => wishlist.toggle(product)}
                  variant="outline"
                  size="icon-lg"
                  className={
                    wishlist.has(product.id)
                      ? 'border-rose-300 text-rose-500'
                      : ''
                  }
                  aria-label="Thêm vào yêu thích"
                >
                  <Heart
                    className={wishlist.has(product.id) ? 'fill-current' : ''}
                  />
                </Button>
              </div>
              <Button
                type="button"
                variant="outline"
                className="mt-3 h-11 w-full rounded-xl border-primary/30 text-primary hover:bg-blue-50"
                onClick={() => openStoreChat({
                  productId: product.id,
                  productName: product.name,
                  productSlug: product.slug,
                  productImageUrl: product.imageUrl,
                  variantName: variant.name,
                  sku: variant.sku,
                })}
              >
                <MessageCircle /> Chat với shop về sản phẩm này
              </Button>
              {message && (
                <output className={`tech-status-pop mt-3 block text-sm font-medium ${messageIsError ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {messageIsError ? '!' : '✓'} {message}
                </output>
              )}
              {compare.has(product.id) && (
                <Link
                  href="/compare"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary"
                >
                  Đã thêm · Mở bảng so sánh <ChevronRight className="size-3" />
                </Link>
              )}
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                [ShieldCheck, 'Bảo hành 12 tháng'],
                [Truck, 'Giao nhanh toàn quốc'],
                [PackageCheck, 'Kiểm tra serial'],
              ].map(([Icon, label]) => {
                const I = Icon as typeof ShieldCheck;
                return (
                  <div
                    key={label as string}
                    data-reveal="up"
                    className="flex items-center gap-2 rounded-xl bg-muted/60 p-3 text-xs font-medium"
                  >
                    <I className="size-4 text-primary" />
                    {label as string}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <Tabs defaultValue="details" className="mt-14">
          <TabsList variant="line" className="h-11 gap-6">
            <TabsTrigger value="details">Thông tin chi tiết</TabsTrigger>
            <TabsTrigger value="specs">Thông số</TabsTrigger>
            <TabsTrigger value="reviews">
              Đánh giá ({reviews.length})
            </TabsTrigger>
          </TabsList>
          <TabsContent
            value="details"
            className="mt-6 rounded-3xl border bg-card p-7 leading-7 text-muted-foreground"
          >
            Sản phẩm được phân phối chính hãng, mỗi máy được quản lý theo serial
            từ lúc nhập kho đến khi giao cho khách. Bộ phận kỹ thuật kiểm tra
            ngoại hình, phụ kiện và cập nhật thời hạn bảo hành trước khi xuất
            kho.
          </TabsContent>
          <TabsContent value="specs" className="mt-6">
            <div className="grid overflow-hidden rounded-3xl border sm:grid-cols-2">
              {[
                ['Phiên bản', variant.edition],
                ['Khu vực', variant.region],
                ['Dung lượng', variant.storage || '—'],
                ['Mã SKU', variant.sku],
                ['Quản lý serial', variant.serialTracked ? 'Có' : 'Không'],
                ['Tồn khả dụng', `${variant.available} sản phẩm`],
              ].map(([key, value]) => (
                <div
                  key={key}
                  className="flex justify-between border-b p-4 text-sm odd:bg-muted/35"
                >
                  <span className="text-muted-foreground">{key}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </TabsContent>
          <TabsContent
            value="reviews"
            className="mt-6 grid gap-6 lg:grid-cols-[.7fr_1.3fr]"
          >
            <form
              onSubmit={submitReview}
              className="h-fit rounded-3xl border bg-card p-6"
            >
              <h3 className="font-bold">Viết đánh giá</h3>
              <div className="mt-4 grid gap-3">
                <Input required name="customerName" placeholder="Họ tên" />
                <Input
                  required
                  name="email"
                  type="email"
                  placeholder="Email mua hàng"
                />
                <select
                  required
                  name="rating"
                  defaultValue="5"
                  className="h-10 rounded-lg border bg-transparent px-3 text-sm"
                >
                  <option value="5">5 sao — Rất hài lòng</option>
                  <option value="4">4 sao — Hài lòng</option>
                  <option value="3">3 sao — Bình thường</option>
                  <option value="2">2 sao</option>
                  <option value="1">1 sao</option>
                </select>
                <Input required name="title" placeholder="Tiêu đề đánh giá" />
                <Textarea
                  required
                  name="comment"
                  placeholder="Chia sẻ trải nghiệm của bạn"
                />
                <Button type="submit">Gửi đánh giá</Button>
              </div>
            </form>
            <div className="space-y-3">
              {reviews.length ? (
                reviews.map((review) => (
                  <article
                    key={review.id}
                    data-spotlight
                    className="tech-card relative rounded-2xl border bg-card p-5"
                  >
                    <div className="flex justify-between gap-3">
                      <div>
                        <strong>{review.customerName}</strong>
                        {review.verifiedPurchase && (
                          <Badge className="ml-2 bg-emerald-100 text-emerald-700">
                            Đã mua hàng
                          </Badge>
                        )}
                      </div>
                      <span className="flex text-amber-500">
                        {Array.from({ length: review.rating }).map((_, i) => (
                          <Star key={i} className="size-3.5 fill-current" />
                        ))}
                      </span>
                    </div>
                    <h4 className="mt-3 font-semibold">{review.title}</h4>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {review.comment}
                    </p>
                    {review.shopReply && (
                      <div className="mt-4 rounded-xl border-l-4 border-primary bg-blue-50 p-4 text-sm">
                        <strong className="text-primary">Phản hồi từ PlayStation System</strong>
                        <p className="mt-2 leading-6 text-muted-foreground">{review.shopReply}</p>
                        {review.shopRepliedAt && (
                          <p className="mt-2 text-[11px] text-muted-foreground">
                            {new Date(review.shopRepliedAt).toLocaleString('vi-VN')}
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                ))
              ) : (
                <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
                  Chưa có đánh giá. Hãy là người đầu tiên.
                </p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
