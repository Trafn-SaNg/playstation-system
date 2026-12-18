import type { Metadata } from 'next';
import { ProductDetailClient } from '@/features/product/components/product-detail-client';
import type { Product } from '@/types';

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const name = 'Chi tiết sản phẩm';
  const description = 'Thông tin sản phẩm chính hãng tại PlayStation System.';
  return {
    title: `${name} | PlayStation System`,
    description,
    alternates: { canonical: `/products/${slug}` },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const placeholder: Product = {
    id: `loading-${slug}`,
    slug,
    name: 'Đang tải sản phẩm…',
    category: 'Sản phẩm',
    description: '',
    imageUrl: '/products/console.svg',
    featured: false,
    averageRating: 0,
    reviewCount: 0,
    variants: [],
  };
  return <ProductDetailClient key={slug} requestedSlug={slug} initialProduct={placeholder} initialReviews={[]} />;
}
