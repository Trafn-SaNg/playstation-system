'use client';

import Image from 'next/image';
import Link from '@/components/app-link';
import { Check, GitCompareArrows, ShoppingBag, Trash2, X } from 'lucide-react';
import { StoreHeader } from '@/components/store-header';
import { useCart } from '@/components/cart-provider';
import { useCompare } from '@/components/compare-provider';
import { Button } from '@/components/ui/button';

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export default function ComparePage() {
  const compare = useCompare(); const cart = useCart();
  const rows = [
    ['Giá bán', (index: number) => money.format(compare.items[index]?.variants[0]?.price ?? 0)],
    ['Phiên bản', (index: number) => compare.items[index]?.variants[0]?.edition || '—'],
    ['Dung lượng', (index: number) => compare.items[index]?.variants[0]?.storage || '—'],
    ['Khu vực', (index: number) => compare.items[index]?.variants[0]?.region || '—'],
    ['Tồn khả dụng', (index: number) => `${compare.items[index]?.variants[0]?.available ?? 0} sản phẩm`],
    ['Theo dõi serial', (index: number) => compare.items[index]?.variants[0]?.serialTracked ? 'Có' : 'Không'],
    ['Đánh giá', (index: number) => `${compare.items[index]?.averageRating || 4.8}/5`],
  ] as Array<[string, (index: number) => string]>;
  return <main className="min-h-screen bg-muted/30"><StoreHeader cartCount={cart.itemCount} /><div className="mx-auto max-w-7xl px-5 py-10 sm:px-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Decision center</p><h1 className="mt-2 text-4xl font-black tracking-[-.045em]">So sánh sản phẩm</h1><p className="mt-2 text-sm text-muted-foreground">Đối chiếu giá, phiên bản và tồn kho của tối đa ba sản phẩm.</p>{compare.items.length < 2 ? <section className="mt-8 rounded-3xl border border-dashed bg-card py-20 text-center"><GitCompareArrows className="mx-auto size-11 text-muted-foreground" /><h2 className="mt-4 text-xl font-bold">Chọn ít nhất hai sản phẩm</h2><p className="mt-2 text-sm text-muted-foreground">Tại danh mục, nhấn biểu tượng so sánh trên sản phẩm.</p><Link href="/catalog" className="mt-6 inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-white">Đến danh mục</Link></section> : <section className="mt-8 overflow-x-auto rounded-3xl border bg-card shadow-sm"><div className="grid min-w-[780px]" style={{ gridTemplateColumns: `190px repeat(${compare.items.length}, minmax(190px, 1fr))` }}><div className="border-b border-r bg-muted/50 p-5" />{compare.items.map((product) => <div key={product.id} className="relative border-b border-r p-5 text-center"><button onClick={() => compare.remove(product.id)} className="absolute right-3 top-3 grid size-7 place-items-center rounded-full bg-muted text-muted-foreground hover:text-rose-500"><X className="size-3.5" /></button><Image unoptimized width={180} height={150} src={product.imageUrl} alt={product.name} className="mx-auto h-32 w-full object-contain mix-blend-multiply transition-transform duration-300 hover:scale-105" /><Link href={`/products/${product.slug}`} className="mt-4 block font-bold hover:text-primary">{product.name}</Link><Button className="mt-4" size="sm" disabled={(product.variants[0]?.available ?? 0) < 1} onClick={() => { const variant = product.variants[0]; if (variant) cart.addItem(product, variant); }}><ShoppingBag /> {(product.variants[0]?.available ?? 0) > 0 ? 'Thêm vào giỏ' : 'Hết hàng'}</Button></div>)}{rows.map(([label, getter]) => <div key={label} className="contents"><div className="border-b border-r bg-muted/40 p-4 text-sm font-semibold">{label}</div>{compare.items.map((product, index) => <div key={`${label}-${product.id}`} className="border-b border-r p-4 text-center text-sm">{label === 'Theo dõi serial' && getter(index) === 'Có' ? <span className="inline-flex items-center gap-1 font-medium text-emerald-600"><Check className="size-4" /> Có</span> : getter(index)}</div>)}</div>)}</div><div className="flex justify-end p-4"><Button variant="ghost" onClick={compare.clear}><Trash2 /> Xóa danh sách</Button></div></section>}</div></main>;
}
