import type { Metadata } from 'next';
import { ProductDetailClient } from '@/components/product-detail-client';
import { demoProducts } from '@/lib/demo-data';
import type { Product, Review } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };
const demoReviews: Review[] = [
  { id: 'review-1', customerName: 'Minh Khang', rating: 5, title: 'Máy đẹp, giao rất nhanh', comment: 'Đóng gói chắc chắn, kiểm tra serial rõ ràng và tư vấn nhiệt tình.', verifiedPurchase: true, createdAt: '2026-08-25T08:00:00Z' },
  { id: 'review-2', customerName: 'Thu Hà', rating: 4, title: 'Trải nghiệm tốt', comment: 'Máy chạy êm, tay cầm phản hồi tốt. Mình hài lòng với dịch vụ bảo hành.', verifiedPurchase: true, createdAt: '2026-08-30T08:00:00Z' },
];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = demoProducts.find((item) => item.slug === slug);
  const name = product?.name ?? 'Chi tiết sản phẩm';
  const description = product?.description ?? 'Thông tin sản phẩm chính hãng tại PlayStation System.';
  return {
    title: `${name} | PlayStation System`,
    description,
    ...(product ? {
      openGraph: { title: `${name} | PlayStation System`, description, images: [{ url: product.imageUrl, alt: name }] },
      twitter: { card: 'summary_large_image' as const, title: `${name} | PlayStation System`, description, images: [product.imageUrl] },
    } : {}),
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const demoProduct = demoProducts.find((item) => item.slug === slug);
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
  return <ProductDetailClient key={slug} requestedSlug={slug} initialProduct={demoProduct ?? placeholder} initialReviews={slug === 'playstation-5-slim' ? demoReviews : []} />;
}
