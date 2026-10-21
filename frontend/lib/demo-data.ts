import type { CustomerProfile, Dashboard, InventoryItem, Order, Product, PurchaseOrder, SerialNumber, Supplier, SupportTicket, WarrantyClaim } from './types';

export const demoProducts: Product[] = [
  {
    id: 'demo-ps5-slim', slug: 'playstation-5-slim', name: 'PlayStation 5 Slim', category: 'Máy PlayStation', featured: true, averageRating: 4.8, reviewCount: 126,
    description: 'Thiết kế gọn hơn, SSD 1TB, hỗ trợ 4K 120Hz và tay cầm DualSense.',
    imageUrl: '/products/console.svg',
    variants: [{ id: 'demo-v1', sku: 'PS5-SLIM-STD-1TB-ASIA', name: 'Standard • 1TB • Asia', edition: 'Standard', region: 'Asia', storage: '1TB', price: 13990000, compareAtPrice: 14990000, available: 12, lowStockThreshold: 4, serialTracked: true }],
  },
  {
    id: 'demo-ps5-digital', slug: 'playstation-5-digital', name: 'PlayStation 5 Digital', category: 'Máy PlayStation', featured: true, averageRating: 4.7, reviewCount: 89,
    description: 'Phiên bản Digital không ổ đĩa, SSD siêu tốc và không gian lưu trữ 1TB.',
    imageUrl: '/products/console.svg',
    variants: [{ id: 'demo-v2', sku: 'PS5-SLIM-DIGI-1TB-ASIA', name: 'Digital • 1TB • Asia', edition: 'Digital', region: 'Asia', storage: '1TB', price: 11490000, compareAtPrice: 12290000, available: 7, lowStockThreshold: 3, serialTracked: true }],
  },
  {
    id: 'demo-dualsense-white', slug: 'dualsense-wireless-white', name: 'DualSense Wireless', category: 'Tay cầm', featured: true, averageRating: 4.9, reviewCount: 214,
    description: 'Haptic feedback, adaptive triggers và microphone tích hợp.',
    imageUrl: '/products/controller.svg',
    variants: [{ id: 'demo-v3', sku: 'DUALSENSE-WHITE', name: 'White • Chính hãng', edition: 'White', region: 'Asia', price: 1699000, compareAtPrice: 1899000, available: 28, lowStockThreshold: 6, serialTracked: false }],
  },
  {
    id: 'demo-dualsense-black', slug: 'dualsense-midnight-black', name: 'DualSense Midnight Black', category: 'Tay cầm', featured: false, averageRating: 4.8, reviewCount: 97,
    description: 'Thiết kế đen sâu thẳm, tương thích hoàn hảo với PS5.',
    imageUrl: '/products/controller.svg',
    variants: [{ id: 'demo-v4', sku: 'DUALSENSE-BLACK', name: 'Midnight Black • Chính hãng', edition: 'Midnight Black', region: 'Asia', price: 1790000, compareAtPrice: 1990000, available: 15, lowStockThreshold: 5, serialTracked: false }],
  },
  {
    id: 'demo-pulse-3d', slug: 'pulse-3d-headset', name: 'PULSE 3D Wireless Headset', category: 'Phụ kiện', featured: false, averageRating: 4.6, reviewCount: 73,
    description: 'Tai nghe không dây tinh chỉnh cho Tempest 3D AudioTech trên PS5.',
    imageUrl: '/products/audio.svg',
    variants: [{ id: 'demo-v5', sku: 'PULSE3D-WHITE', name: 'White • Wireless', edition: 'White', region: 'Asia', price: 2490000, compareAtPrice: 2790000, available: 9, lowStockThreshold: 3, serialTracked: false }],
  },
  {
    id: 'demo-charge', slug: 'dualsense-charging-station', name: 'DualSense Charging Station', category: 'Phụ kiện', featured: false, averageRating: 4.7, reviewCount: 51,
    description: 'Sạc cùng lúc hai tay cầm DualSense mà không cần kết nối với máy PS5.',
    imageUrl: '/products/accessory.svg',
    variants: [{ id: 'demo-v6', sku: 'DUALSENSE-CHARGE', name: 'Sạc đôi • Chính hãng', edition: 'White', region: 'Asia', price: 790000, compareAtPrice: 890000, available: 18, lowStockThreshold: 5, serialTracked: false }],
  },
];

export const demoInventory: InventoryItem[] = demoProducts.map((product, index) => {
  const variant = product.variants[0];
  return { id: `inventory-${index}`, sku: variant.sku, variantName: variant.name, warehouseCode: 'HCM-01', quantityOnHand: variant.available + (index % 2), quantityReserved: index % 2, quantityAvailable: variant.available, lowStockThreshold: variant.lowStockThreshold, lowStock: variant.available <= variant.lowStockThreshold, updatedAt: new Date().toISOString() };
});

export const demoOrders: Order[] = [
  { id: 'order-1', code: 'PS260902100501', customerName: 'Nguyễn Minh Anh', email: 'minhanh@example.com', phone: '0901234567', shippingAddress: 'Quận 3, TP. Hồ Chí Minh', items: [], subtotal: 13990000, shippingFee: 0, discount: 0, total: 13990000, paymentMethod: 'COD', status: 'PENDING', createdAt: new Date().toISOString() },
  { id: 'order-2', code: 'PS260901182210', customerName: 'Trần Hoàng Nam', email: 'hoangnam@example.com', phone: '0912345678', shippingAddress: 'Thủ Đức, TP. Hồ Chí Minh', items: [], subtotal: 3398000, shippingFee: 0, discount: 0, total: 3398000, paymentMethod: 'BANK_TRANSFER', status: 'CONFIRMED', createdAt: new Date(Date.now() - 86400000).toISOString() },
];

export const demoDashboard: Dashboard = {
  totalProducts: 6, totalOrders: 24, pendingOrders: 3, lowStockItems: 2, completedRevenue: 128450000,
  ordersByStatus: { PENDING: 3, CONFIRMED: 4, PACKING: 2, SHIPPING: 5, DELIVERED: 1, COMPLETED: 8, CANCELLED: 1 },
};

export const demoSerials: SerialNumber[] = Array.from({ length: 8 }, (_, index) => ({
  id: `serial-${index}`, serialNumber: `PS5S-VN-2026-${String(index + 1).padStart(4, '0')}`,
  sku: 'PS5-SLIM-STD-1TB-ASIA', warehouseCode: 'HCM-01', status: index < 2 ? 'SOLD' : 'AVAILABLE',
  orderCode: index < 2 ? demoOrders[index]?.code : null, warrantyUntil: index < 2 ? '2027-09-02T00:00:00Z' : null,
  createdAt: '2026-08-20T00:00:00Z', updatedAt: new Date().toISOString(),
}));

export const demoSuppliers: Supplier[] = [
  { id: 'supplier-1', code: 'SONY-VN', name: 'Sony Electronics Việt Nam', contactName: 'Phòng phân phối PlayStation', email: 'distribution@playstationsystem.demo', phone: '028 7300 0001', address: 'TP. Hồ Chí Minh', active: true },
  { id: 'supplier-2', code: 'GAME-HUB', name: 'Game Hub Distribution', contactName: 'Nguyễn Hoàng', email: 'sales@gamehub.demo', phone: '028 7300 0002', address: 'Bình Dương', active: true },
];

export const demoPurchaseOrders: PurchaseOrder[] = [
  { id: 'po-1', code: 'PO260901A12B', supplierId: 'supplier-1', supplierName: 'Sony Electronics Việt Nam', items: [{ sku: 'PS5-SLIM-STD-1TB-ASIA', quantity: 20, receivedQuantity: 8, unitCost: 12100000, lineTotal: 242000000 }], totalCost: 242000000, status: 'PARTIALLY_RECEIVED', expectedAt: '2026-09-05T00:00:00Z', note: 'Bổ sung tồn quý III', createdAt: '2026-09-01T00:00:00Z', updatedAt: '2026-09-02T00:00:00Z' },
];

export const demoCustomer: CustomerProfile = {
  id: 'customer-demo', email: 'customer@playstationsystem.vn', fullName: 'Nguyễn Minh Anh', phone: '0901234567',
  addresses: ['Quận 3, TP. Hồ Chí Minh'], loyaltyPoints: 2450, customerTier: 'GOLD', active: true,
  createdAt: new Date(Date.now() - 86400000 * 120).toISOString(),
};

export const demoWarrantyClaims: WarrantyClaim[] = [{
  id: 'claim-demo', code: 'WR260901DEMO', serialNumber: 'PS5S-VN-2026-0001', orderCode: 'PS260902100501',
  customerName: 'Nguyễn Minh Anh', email: 'customer@playstationsystem.vn', phone: '0901234567',
  issueDescription: 'Tay cầm mất kết nối ngẫu nhiên', status: 'INSPECTING',
  technicianNote: 'Đang kiểm tra kết nối Bluetooth', createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  updatedAt: new Date().toISOString(),
}];

export const demoSupportTickets: SupportTicket[] = [{
  id: 'ticket-demo', code: 'SP260902DEMO', category: 'ORDER', subject: 'Cần thay đổi thời gian giao hàng',
  message: 'Nhờ cửa hàng giao sau 18:00.', email: 'customer@playstationsystem.vn', phone: '0901234567',
  priority: 'HIGH', status: 'IN_PROGRESS', assignedTo: 'CSKH-01',
  createdAt: new Date(Date.now() - 86400000).toISOString(), updatedAt: new Date().toISOString(),
}];
