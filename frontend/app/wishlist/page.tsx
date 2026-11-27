'use client';

import Image from 'next/image';
import Link from '@/components/app-link';
import { Heart, ShoppingBag, Star, Trash2 } from 'lucide-react';
import { StoreHeader } from '@/components/store-header';
import { useCart } from '@/components/cart-provider';
import { useWishlist } from '@/components/wishlist-provider';
import { Button } from '@/components/ui/button';

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export default function WishlistPage() {
  const wishlist = useWishlist(); const cart = useCart();
  return <main className="min-h-screen bg-muted/30"><StoreHeader cartCount={cart.itemCount} wishlistCount={wishlist.items.length} /><div className="mx-auto max-w-7xl px-5 py-10 sm:px-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Bộ sưu tập cá nhân</p><div className="mt-2 flex items-end justify-between"><div><h1 className="text-4xl font-black tracking-[-.045em]">Sản phẩm yêu thích</h1><p className="mt-2 text-sm text-muted-foreground">Lưu lại để so sánh và mua sau.</p></div>{wishlist.items.length > 0 && <Button variant="ghost" onClick={wishlist.clear}><Trash2 /> Xóa tất cả</Button>}</div>
    {wishlist.items.length === 0 ? <section className="mt-8 rounded-3xl border border-dashed bg-card py-20 text-center"><Heart className="mx-auto size-11 text-muted-foreground" /><h2 className="mt-4 text-xl font-bold">Danh sách đang trống</h2><p className="mt-2 text-sm text-muted-foreground">Nhấn biểu tượng trái tim ở sản phẩm bạn quan tâm.</p><Link href="/#san-pham" className="mt-6 inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-white">Khám phá cửa hàng</Link></section> : <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{wishlist.items.map((product) => { const variant = product.variants[0]; if (!variant) return null; return <article key={product.id} className="motion-lift overflow-hidden rounded-3xl border bg-card shadow-sm"><Link href={`/products/${product.slug}`} className="block aspect-[1.1] bg-blue-50 p-6"><Image unoptimized width={500} height={500} src={product.imageUrl} alt={product.name} className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 hover:scale-105" /></Link><div className="p-5"><div className="flex items-center gap-1 text-xs text-amber-500"><Star className="size-3.5 fill-current" /> {product.averageRating || 4.8}<span className="text-muted-foreground">({product.reviewCount || 0})</span></div><Link href={`/products/${product.slug}`} className="mt-2 block font-bold hover:text-primary">{product.name}</Link><strong className="mt-3 block text-primary">{money.format(variant.price)}</strong><div className="mt-4 grid grid-cols-[1fr_auto] gap-2"><Button disabled={variant.available < 1} onClick={() => cart.addItem(product, variant)}><ShoppingBag /> {variant.available > 0 ? 'Thêm vào giỏ' : 'Hết hàng'}</Button><Button variant="outline" size="icon" onClick={() => wishlist.toggle(product)}><Trash2 /></Button></div></div></article>; })}</div>}
  </div></main>;
}
