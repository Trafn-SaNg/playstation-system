import type { Order } from '@/types';

export type PaymentMethod = 'COD' | 'BANK_TRANSFER';

export type CheckoutDetails = {
  customerName: string;
  email: string;
  phone: string;
  shippingAddress: string;
  customerNote: string;
};

export type CreateOrderPayload = CheckoutDetails & {
  paymentMethod: PaymentMethod;
  couponCode: string | null;
  items: Array<{ variantId: string; quantity: number }>;
};

export type CheckoutResult = Order;
