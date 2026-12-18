import { Badge } from '@/components/ui/badge';
import type { OrderStatus } from '@/types';

export const statusLabel: Record<OrderStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Chờ lấy hàng',
  PACKING: 'Chờ lấy hàng',
  SHIPPING: 'Chờ giao hàng',
  DELIVERED: 'Đã giao',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const style =
    status === 'COMPLETED' || status === 'DELIVERED'
      ? 'bg-emerald-100 text-emerald-700'
      : status === 'CANCELLED'
        ? 'bg-rose-100 text-rose-700'
        : status === 'PENDING'
          ? 'bg-amber-100 text-amber-700'
          : 'bg-blue-100 text-blue-700';
  return <Badge className={style}>{statusLabel[status]}</Badge>;
}
