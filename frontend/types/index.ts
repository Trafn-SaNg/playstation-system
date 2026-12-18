export type Variant = {
  id: string;
  sku: string;
  name: string;
  edition: string;
  region: string;
  storage?: string | null;
  price: number;
  compareAtPrice?: number | null;
  available: number;
  lowStockThreshold: number;
  serialTracked: boolean;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  imageUrls?: string[];
  mainImageIndex?: number;
  featured: boolean;
  active?: boolean;
  soldUnits?: number;
  averageRating: number;
  reviewCount: number;
  variants: Variant[];
};

export type MarketingCampaign = {
  id: string;
  name: string;
  type: 'PRODUCT_DISCOUNT' | 'FLASH_SALE' | 'NEW_ARRIVAL' | 'VOUCHER';
  productIds: string[];
  discountPercent?: number | null;
  discountAmount?: number | null;
  voucherCode?: string | null;
  badge?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  active: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type AffiliateProgram = {
  id: string;
  kocCode: string;
  kocName: string;
  productId: string;
  productName?: string | null;
  commissionRate: number;
  active: boolean;
  totalClicks?: number;
  totalOrders?: number;
  totalCommission?: number;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type AffiliateQuote = {
  productId: string;
  enabled: boolean;
  commissionRate: number;
  estimatedCommission: number;
  currency: string;
};

export type CartItem = {
  productId: string;
  productName: string;
  imageUrl: string;
  variantId: string;
  variantName: string;
  sku: string;
  price: number;
  available: number;
  quantity: number;
};

export type Order = {
  id: string;
  code: string;
  customerName: string;
  email: string;
  phone: string;
  shippingAddress: string;
  items: Array<{
    sku: string;
    productName: string;
    variantName: string;
    imageUrl: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    serialNumbers?: string[];
  }>;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  couponCode?: string | null;
  customerNote?: string | null;
  paymentMethod: 'COD' | 'BANK_TRANSFER';
  status: OrderStatus;
  createdAt: string;
};

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PACKING'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED';

export type InventoryItem = {
  id: string;
  sku: string;
  variantName: string;
  warehouseCode: string;
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
  lowStockThreshold: number;
  lowStock: boolean;
  updatedAt: string;
};

export type InventoryMovement = {
  id: string;
  sku: string;
  warehouseCode: string;
  type: 'PURCHASE' | 'RESERVE' | 'RELEASE' | 'SALE' | 'ADJUSTMENT';
  quantity: number;
  quantityOnHandAfter?: number | null;
  quantityReservedAfter?: number | null;
  quantityAvailableAfter?: number | null;
  reference?: string | null;
  note?: string | null;
  createdAt: string;
};

export type Dashboard = {
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockItems: number;
  completedRevenue: number;
  ordersByStatus: Record<OrderStatus, number>;
};

export type Review = {
  id: string;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
  shopReply?: string | null;
  shopRepliedAt?: string | null;
};

export type AdminReview = Review & {
  productId: string;
  productName: string;
  sku?: string | null;
  orderCode?: string | null;
  email: string;
  approved: boolean;
  shopRepliedBy?: string | null;
};

export type AdminAnalytics = {
  days: 1 | 7 | 30 | 60;
  revenue: number;
  orders: number;
  soldUnits: number;
  averageOrderValue: number;
  cancellationRate: number;
  revenueByDay: Array<{ date: string; revenue: number; orders: number }>;
  categories: Array<{ category: string; units: number; revenue: number }>;
  topSkus: Array<{ sku: string; productName: string; units: number; revenue: number }>;
  ordersByStatus: Record<OrderStatus, number>;
};

export type CouponQuote = {
  code: string;
  description: string;
  discount: number;
  payable: number;
};

export type Coupon = {
  code: string;
  description: string;
  discountType: 'PERCENT' | 'FIXED';
  value: number;
  minimumOrder: number;
  maximumDiscount?: number | null;
  endsAt?: string | null;
};

export type SerialNumber = {
  id: string;
  serialNumber: string;
  sku: string;
  warehouseCode: string;
  status: 'AVAILABLE' | 'SOLD' | 'WARRANTY' | 'RETURNED';
  orderCode?: string | null;
  warrantyUntil?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type WarrantyLookup = Pick<SerialNumber, 'serialNumber' | 'sku' | 'status' | 'warrantyUntil'>;

export type Supplier = {
  id: string;
  code: string;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  active: boolean;
};

export type PurchaseOrder = {
  id: string;
  code: string;
  supplierId: string;
  supplierName: string;
  items: Array<{ sku: string; quantity: number; receivedQuantity: number; unitCost: number; lineTotal: number }>;
  totalCost: number;
  status: 'ORDERED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED';
  expectedAt?: string | null;
  note?: string;
  createdAt: string;
  updatedAt: string;
};

export type CustomerProfile = {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  addresses: string[];
  loyaltyPoints: number;
  customerTier: 'MEMBER' | 'SILVER' | 'GOLD' | 'PLATINUM';
  active: boolean;
  createdAt: string;
};

export type LoyaltyTransaction = {
  id: string;
  type: 'EARNED' | 'REDEEMED' | 'ADJUSTMENT' | 'WELCOME';
  points: number;
  balanceAfter: number;
  orderId?: string | null;
  orderCode?: string | null;
  description: string;
  createdAt: string;
};

export type LoyaltySummary = {
  balance: number;
  lifetimePoints: number;
  tier: CustomerProfile['customerTier'];
  nextTier?: CustomerProfile['customerTier'] | null;
  nextTierThreshold: number;
  pointsToNextTier: number;
  progressPercent: number;
  earnRateAmount: number;
  earnRatePoints: number;
  transactions: LoyaltyTransaction[];
};

export type WarrantyClaim = {
  id: string;
  code: string;
  serialNumber: string;
  orderCode: string;
  customerName: string;
  email: string;
  phone: string;
  issueDescription: string;
  status: 'RECEIVED' | 'INSPECTING' | 'WAITING_PARTS' | 'REPAIRING' | 'READY_TO_RETURN' | 'COMPLETED' | 'REJECTED';
  technicianNote?: string | null;
  appointmentAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SupportTicket = {
  id: string;
  code: string;
  category: string;
  subject: string;
  message: string;
  email: string;
  phone: string;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'RESOLVED' | 'CLOSED';
  assignedTo?: string | null;
  resolution?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChatMessage = {
  id: string;
  senderRole: 'CUSTOMER' | 'ADMIN';
  senderName: string;
  body: string;
  createdAt: string;
};

export type ChatConversation = {
  id: string;
  customerEmail: string;
  customerName: string;
  productId?: string | null;
  productName?: string | null;
  productSlug?: string | null;
  productImageUrl?: string | null;
  status: 'OPEN' | 'CLOSED';
  messages: ChatMessage[];
  unreadForAdmin: number;
  unreadForCustomer: number;
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
};
