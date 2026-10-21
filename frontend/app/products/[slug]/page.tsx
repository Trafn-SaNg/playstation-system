import type { Metadata } from 'next';
import { ProductDetailClient } from '@/components/product-detail-client';
import { demoProducts } from '@/lib/demo-data';
import type { Review } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };
const fallback = demoProducts[0];
const demoReviews: Review[] = [
  { id: 'review-1', customerName: 'Minh Khang', rating: 5, title: 'Máy đẹp, giao rất nhanh', comment: 'Đóng gói chắc chắn, kiểm tra serial rõ ràng và tư vấn nhiệt tình.', verifiedPurchase: true, createdAt: '2026-08-25T08:00:00Z' },
  { id: 'review-2', customerName: 'Thu Hà', rating: 4, title: 'Trải nghiệm tốt', comment: 'Máy chạy êm, tay cầm phản hồi tốt. Mình hài lòng với dịch vụ bảo hành.', verifiedPurchase: true, createdAt: '2026-08-30T08:00:00Z' },
];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params; const product = demoProducts.find((item) => item.slug === slug) ?? fallback;
  return { title: `${product.name} | PlayStation System`, description: product.description,
    openGraph: { title: `${product.name} | PlayStation System`, description: product.description, images: [{ url: product.imageUrl, alt: product.name }] },
    twitter: { card: 'summary_large_image', title: `${product.name} | PlayStation System`, description: product.description, images: [product.imageUrl] } };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params; const product = demoProducts.find((item) => item.slug === slug) ?? fallback;
  return <ProductDetailClient initialProduct={product} initialReviews={slug === 'playstation-5-slim' ? demoReviews : []} />;
}
