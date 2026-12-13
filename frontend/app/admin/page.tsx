'use client';

import { type ChangeEvent, type DragEvent, type ReactNode, type SyntheticEvent, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/app-link';
import { CartesianGrid, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  Barcode,
  Boxes,
  Building2,
  CircleDollarSign,
  CircleOff,
  ClipboardList,
  Gamepad2,
  Headphones,
  LayoutDashboard,
  Loader2,
  ImagePlus,
  Link2,
  LogOut,
  Megaphone,
  MessageSquareText,
  MessagesSquare,
  MoreHorizontal,
  Pencil,
  Percent,
  PackageCheck,
  PackagePlus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Star,
  TicketPercent,
  Timer,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api, ApiError, API_URL } from '@/lib/api';
import {
  clearAuthSession,
  readAuthSession,
} from '@/lib/auth-session';
import {
  demoCustomer,
  demoDashboard,
  demoInventory,
  demoOrders,
  demoProducts,
  demoPurchaseOrders,
  demoSerials,
  demoSuppliers,
  demoSupportTickets,
  demoWarrantyClaims,
} from '@/lib/demo-data';
import type {
  AdminReview,
  AdminAnalytics,
  ChatConversation,
  CustomerProfile,
  Dashboard,
  InventoryItem,
  InventoryMovement,
  Order,
  OrderStatus,
  Product,
  PurchaseOrder,
  SerialNumber,
  Supplier,
  SupportTicket,
  WarrantyClaim,
} from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

type Page =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'marketing'
  | 'affiliates'
  | 'inventory'
  | 'serials'
  | 'procurement'
  | 'chats'
  | 'reviews'
  | 'customer-care';

type CommerceProduct = Product & {
  imageUrls?: string[];
  mainImageIndex?: number;
  active?: boolean;
  soldUnits?: number;
};

type MarketingCampaign = {
  id: string;
  name: string;
  type: 'PRODUCT_DISCOUNT' | 'FLASH_SALE' | 'NEW_ARRIVAL' | 'VOUCHER';
  productIds: string[];
  discountPercent?: number | null;
  discountAmount?: number | null;
  voucherCode?: string | null;
  badge?: string | null;
  startsAt: string;
  endsAt: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type AffiliateConfig = {
  id: string;
  productId: string;
  productName: string;
  kocName: string;
  kocCode: string;
  commissionRate: number;
  active: boolean;
  totalClicks?: number;
  totalOrders?: number;
  totalCommission?: number;
};

async function adminCommerceRequest<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
      ? body.message
      : 'Không thể xử lý yêu cầu';
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});
const statusLabel: Record<OrderStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Chờ lấy hàng',
  PACKING: 'Chờ lấy hàng',
  SHIPPING: 'Chờ giao hàng',
  DELIVERED: 'Đánh giá',
  COMPLETED: 'Đánh giá',
  CANCELLED: 'Đã hủy',
};
const chartConfig = {
  orders: { label: 'Đơn hàng', color: '#1769e0' },
  revenue: { label: 'Doanh số', color: '#1769e0' },
} satisfies ChartConfig;
const emptyAnalytics: AdminAnalytics = {
  days: 30,
  revenue: 0,
  orders: 0,
  soldUnits: 0,
  averageOrderValue: 0,
  cancellationRate: 0,
  revenueByDay: [],
  categories: [],
  topSkus: [],
  ordersByStatus: { PENDING: 0, CONFIRMED: 0, PACKING: 0, SHIPPING: 0, DELIVERED: 0, COMPLETED: 0, CANCELLED: 0 },
};
const formText = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
};

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [adminName, setAdminName] = useState('Quản trị PlayStation System');
  const [page, setPage] = useState<Page>('dashboard');
  const [dashboard, setDashboard] = useState<Dashboard>(demoDashboard);
  const [inventory, setInventory] = useState<InventoryItem[]>(demoInventory);
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovement[]>([]);
  const [orders, setOrders] = useState<Order[]>(demoOrders);
  const [products, setProducts] = useState<Product[]>(demoProducts);
  const [serials, setSerials] = useState<SerialNumber[]>(demoSerials);
  const [suppliers, setSuppliers] = useState<Supplier[]>(demoSuppliers);
  const [purchaseOrders, setPurchaseOrders] =
    useState<PurchaseOrder[]>(demoPurchaseOrders);
  const [customers, setCustomers] = useState<CustomerProfile[]>([demoCustomer]);
  const [warrantyClaims, setWarrantyClaims] =
    useState<WarrantyClaim[]>(demoWarrantyClaims);
  const [supportTickets, setSupportTickets] =
    useState<SupportTicket[]>(demoSupportTickets);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [chats, setChats] = useState<ChatConversation[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalytics>(emptyAnalytics);
  const [analyticsDays, setAnalyticsDays] = useState<1 | 7 | 30 | 60>(30);
  const [demoMode, setDemoMode] = useState(false);
  const [error, setError] = useState('');
  const [restoring, setRestoring] = useState(true);

  const loadAdminData = async (accessToken: string) => {
    const dashboardData = await api.dashboard(accessToken);
    setDashboard(dashboardData);
    const results = await Promise.allSettled([
      api.inventory(accessToken),
      api.orders(accessToken),
      adminCommerceRequest<CommerceProduct[]>('/admin/products', accessToken),
      api.serials(accessToken),
      api.suppliers(accessToken),
      api.purchaseOrders(accessToken),
      api.customers(accessToken),
      api.warrantyClaims(accessToken),
      api.supportTickets(accessToken),
      api.adminReviews(accessToken),
      api.adminChats(accessToken),
      api.analytics(accessToken, 30),
      api.inventoryMovements(accessToken),
    ]);
    const [inventoryResult, orderResult, productResult, serialResult, supplierResult,
      purchaseResult, customerResult, claimResult, ticketResult, reviewResult,
      chatResult, analyticsResult, movementResult] = results;
    if (inventoryResult.status === 'fulfilled') setInventory(inventoryResult.value);
    if (orderResult.status === 'fulfilled') setOrders(orderResult.value);
    if (productResult.status === 'fulfilled') setProducts(productResult.value);
    if (serialResult.status === 'fulfilled') setSerials(serialResult.value);
    if (supplierResult.status === 'fulfilled') setSuppliers(supplierResult.value);
    if (purchaseResult.status === 'fulfilled') setPurchaseOrders(purchaseResult.value);
    if (customerResult.status === 'fulfilled') setCustomers(customerResult.value);
    if (claimResult.status === 'fulfilled') setWarrantyClaims(claimResult.value);
    if (ticketResult.status === 'fulfilled') setSupportTickets(ticketResult.value);
    if (reviewResult.status === 'fulfilled') setReviews(reviewResult.value);
    if (chatResult.status === 'fulfilled') setChats(chatResult.value);
    if (analyticsResult.status === 'fulfilled') setAnalytics(analyticsResult.value);
    if (movementResult.status === 'fulfilled') setInventoryMovements(movementResult.value);
    const failed = results.filter((result) => result.status === 'rejected').length;
    if (failed > 0) setError(`${failed} nhóm dữ liệu tạm thời chưa tải được. Bạn có thể thử lại sau.`);
  };

  useEffect(() => {
    const session = readAuthSession();
    if (!session?.roles.includes('ADMIN')) {
      const frame = requestAnimationFrame(() => {
        setRestoring(false);
        window.location.replace('/account');
      });
      return () => cancelAnimationFrame(frame);
    }

    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      setToken(session.accessToken);
      setAdminName(session.fullName);
      loadAdminData(session.accessToken)
        .catch((caught) => {
          if (caught instanceof ApiError && (caught.status === 401 || caught.status === 403)) {
            clearAuthSession();
            if (!cancelled) {
              setToken('');
              setError('Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.');
            }
          } else if (!cancelled) {
            setError(caught instanceof Error ? caught.message : 'Không thể tải dữ liệu quản trị');
          }
        })
        .finally(() => {
          if (!cancelled) setRestoring(false);
        });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!token) return;
    const refreshChats = () => {
      if (document.visibilityState === 'visible') {
        void api.adminChats(token).then(setChats).catch(() => undefined);
      }
    };
    const timer = window.setInterval(refreshChats, page === 'chats' ? 5_000 : 15_000);
    document.addEventListener('visibilitychange', refreshChats);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshChats);
    };
  }, [token, page]);

  const replyChat = async (conversation: ChatConversation, message: string) => {
    try {
      const updated = await api.sendAdminChatMessage(token, conversation.id, message);
      setChats((current) => [updated, ...current.filter((item) => item.id !== updated.id)]);
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể gửi tin nhắn');
      return false;
    }
  };

  const readChat = async (conversation: ChatConversation) => {
    if (conversation.unreadForAdmin < 1) return;
    try {
      const updated = await api.readAdminChat(token, conversation.id);
      setChats((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch {
      // Polling will retry without blocking the inbox.
    }
  };

  const toggleChatStatus = async (conversation: ChatConversation) => {
    try {
      const updated = await api.updateChatStatus(token, conversation.id, conversation.status === 'OPEN' ? 'CLOSED' : 'OPEN');
      setChats((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể cập nhật hội thoại');
    }
  };

  const changeOrderStatus = async (order: Order, next: OrderStatus) => {
    if (next === 'CANCELLED' && !window.confirm(`Hủy đơn ${order.code}?`)) return;
    if (demoMode) {
      setOrders((current) =>
        current.map((item) =>
          item.id === order.id ? { ...item, status: next } : item,
        ),
      );
      return;
    }
    try {
      const updated = await api.updateOrderStatus(token, order.id, next);
      setOrders((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      const [nextDashboard, nextAnalytics] = await Promise.all([
        api.dashboard(token),
        api.analytics(token, analyticsDays),
      ]);
      setDashboard(nextDashboard);
      setAnalytics(nextAnalytics);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Không thể cập nhật đơn',
      );
    }
  };

  const adjustStock = async (item: InventoryItem, quantityChange: number, note: string) => {
    if (demoMode) {
      const nextOnHand = item.quantityOnHand + quantityChange;
      if (quantityChange === 0 || nextOnHand < item.quantityReserved) {
        setError('Số lượng thực tế không thể thấp hơn lượng hàng đang giữ.');
        return false;
      }
      setInventory((current) =>
        current.map((row) =>
          row.id === item.id
            ? {
                ...row,
                quantityOnHand: nextOnHand,
                quantityAvailable: nextOnHand - row.quantityReserved,
                lowStock: nextOnHand - row.quantityReserved <= row.lowStockThreshold,
                updatedAt: new Date().toISOString(),
              }
            : row,
        ),
      );
      return true;
    }
    try {
      await api.adjustInventory(token, {
        sku: item.sku,
        warehouseCode: item.warehouseCode,
        quantityChange,
        note,
      });
      const [nextInventory, nextMovements] = await Promise.all([
        api.inventory(token),
        api.inventoryMovements(token),
      ]);
      setInventory(nextInventory);
      setInventoryMovements(nextMovements);
      return true;
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Không thể cập nhật kho',
      );
      return false;
    }
  };

  const saveProduct = async (id: string | null, payload: unknown) => {
    try {
      if (demoMode) throw new Error('Không thể lưu sản phẩm khi dùng dữ liệu xem trước');
      const saved = id ? await api.updateProduct(token, id, payload) : await api.createProduct(token, payload);
      setProducts((current) => id
        ? current.map((product) => product.id === saved.id ? saved : product)
        : [saved, ...current]);
      const [nextDashboard, nextInventory] = await Promise.all([
        api.dashboard(token),
        api.inventory(token),
      ]);
      setDashboard(nextDashboard);
      setInventory(nextInventory);
      return true;
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Không thể lưu sản phẩm',
      );
      return false;
    }
  };

  const archiveProduct = async (product: Product) => {
    if (!window.confirm(`Ẩn sản phẩm “${product.name}” khỏi cửa hàng?`)) return;
    try {
      await api.archiveProduct(token, product.id);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setDashboard(await api.dashboard(token));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể xóa sản phẩm');
    }
  };

  const setProductActive = async (product: Product, active: boolean) => {
    try {
      const saved = await adminCommerceRequest<CommerceProduct>(
        `/admin/products/${product.id}/status`,
        token,
        { method: 'PATCH', body: JSON.stringify({ active }) },
      );
      setProducts((current) => current.map((item) => item.id === saved.id ? saved : item));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể cập nhật trạng thái sản phẩm');
    }
  };

  const updateAnalyticsRange = async (days: 1 | 7 | 30 | 60) => {
    setAnalyticsDays(days);
    try { setAnalytics(await api.analytics(token, days)); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Không thể tải thống kê'); }
  };

  const replyReview = async (review: AdminReview, reply: string) => {
    try {
      const updated = await api.replyReview(token, review.id, reply);
      setReviews((current) => current.map((item) => item.id === updated.id ? updated : item));
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể trả lời đánh giá');
      return false;
    }
  };

  const addSerialBatch = async (sku: string, values: string[]) => {
    try {
      if (demoMode) {
        const now = new Date().toISOString();
        setSerials((current) => [
          ...values.map((value, index) => ({
            id: `new-${Date.now()}-${index}`,
            serialNumber: value,
            sku,
            warehouseCode: 'HCM-01',
            status: 'AVAILABLE' as const,
            createdAt: now,
            updatedAt: now,
          })),
          ...current,
        ]);
      } else {
        const created = await api.addSerials(token, {
          sku,
          warehouseCode: 'HCM-01',
          serialNumbers: values,
        });
        setSerials((current) => [...created, ...current]);
      }
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Không thể thêm serial',
      );
    }
  };

  const receivePurchase = async (order: PurchaseOrder) => {
    const items = order.items
      .filter((item) => item.receivedQuantity < item.quantity)
      .map((item) => ({
        sku: item.sku,
        quantity: item.quantity - item.receivedQuantity,
      }));
    if (!items.length) return;
    try {
      const updated = demoMode
        ? {
            ...order,
            status: 'RECEIVED' as const,
            items: order.items.map((item) => ({
              ...item,
              receivedQuantity: item.quantity,
            })),
          }
        : await api.receivePurchaseOrder(token, order.id, { items });
      setPurchaseOrders((current) =>
        current.map((item) => (item.id === order.id ? updated : item)),
      );
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Không thể nhận hàng',
      );
    }
  };

  const createPurchase = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const supplierId = formText(form, 'supplierId');
    const sku = formText(form, 'sku');
    const quantity = Number(formText(form, 'quantity'));
    const unitCost = Number(formText(form, 'unitCost'));
    const payload = {
      supplierId,
      items: [{ sku, quantity, unitCost }],
      expectedAt: formText(form, 'expectedAt')
        ? new Date(formText(form, 'expectedAt')).toISOString()
        : null,
      note: formText(form, 'note'),
    };
    try {
      let created: PurchaseOrder;
      if (demoMode) {
        const supplier =
          suppliers.find((item) => item.id === supplierId) ?? suppliers[0];
        const now = new Date().toISOString();
        created = {
          id: `po-${Date.now()}`,
          code: `PO-DEMO-${Date.now().toString().slice(-5)}`,
          supplierId: supplier?.id ?? '',
          supplierName: supplier?.name ?? 'Nhà cung cấp',
          items: [
            {
              sku,
              quantity,
              receivedQuantity: 0,
              unitCost,
              lineTotal: quantity * unitCost,
            },
          ],
          totalCost: quantity * unitCost,
          status: 'ORDERED',
          expectedAt: payload.expectedAt,
          note: payload.note,
          createdAt: now,
          updatedAt: now,
        };
      } else created = await api.createPurchaseOrder(token, payload);
      setPurchaseOrders((current) => [created, ...current]);
      event.currentTarget.reset();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Không thể tạo phiếu nhập',
      );
    }
  };

  const advanceWarrantyClaim = async (claim: WarrantyClaim) => {
    const flow: Partial<
      Record<WarrantyClaim['status'], WarrantyClaim['status']>
    > = {
      RECEIVED: 'INSPECTING',
      INSPECTING: 'REPAIRING',
      WAITING_PARTS: 'REPAIRING',
      REPAIRING: 'READY_TO_RETURN',
      READY_TO_RETURN: 'COMPLETED',
    };
    const status = flow[claim.status];
    if (!status) return;
    if (demoMode) {
      setWarrantyClaims((current) =>
        current.map((item) =>
          item.id === claim.id
            ? { ...item, status, updatedAt: new Date().toISOString() }
            : item,
        ),
      );
      return;
    }
    try {
      const updated = await api.updateWarrantyClaim(token, claim.id, {
        status,
        technicianNote: `Cập nhật ${status} từ trung tâm vận hành`,
      });
      setWarrantyClaims((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Không thể cập nhật yêu cầu bảo hành',
      );
    }
  };

  const advanceSupportTicket = async (ticket: SupportTicket) => {
    const flow: Partial<
      Record<SupportTicket['status'], SupportTicket['status']>
    > = {
      OPEN: 'IN_PROGRESS',
      IN_PROGRESS: 'RESOLVED',
      WAITING_CUSTOMER: 'IN_PROGRESS',
      RESOLVED: 'CLOSED',
    };
    const status = flow[ticket.status];
    if (!status) return;
    if (demoMode) {
      setSupportTickets((current) =>
        current.map((item) =>
          item.id === ticket.id
            ? { ...item, status, updatedAt: new Date().toISOString() }
            : item,
        ),
      );
      return;
    }
    try {
      const updated = await api.updateSupportTicket(token, ticket.id, {
        status,
        assignedTo: 'CSKH-01',
        resolution:
          status === 'RESOLVED'
            ? 'Đã liên hệ và xử lý yêu cầu khách hàng.'
            : null,
      });
      setSupportTickets((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Không thể cập nhật phiếu hỗ trợ',
      );
    }
  };

  if (restoring)
    return (
      <main className="motion-page grid min-h-screen place-items-center bg-[#f4f7fb]">
        <div aria-live="polite" data-reveal="up" className="motion-border-flow rounded-3xl border bg-white px-10 py-8 text-center shadow-lg">
          <Loader2 className="mx-auto size-8 animate-spin text-primary" />
          <p className="mt-3 text-sm text-muted-foreground">
            Đang xác thực quyền quản trị...
          </p>
        </div>
      </main>
    );

  if (!token && !demoMode)
    return (
      <main className="motion-page grid min-h-screen place-items-center bg-[#07132f] px-5 text-white">
        <div aria-live="polite" data-reveal="up" className="motion-border-flow max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 text-center backdrop-blur-sm">
          <Loader2 className="mx-auto size-9 animate-spin text-blue-400" />
          <h1 className="mt-5 text-2xl font-black">Đang chuyển đến cổng đăng nhập chung</h1>
          <p className="mt-2 text-sm text-blue-100/70">Khách hàng và quản trị viên sử dụng cùng một trang đăng nhập.</p>
          <Link href="/account" className="motion-press motion-sheen mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold">Đến trang đăng nhập</Link>
        </div>
      </main>
    );

  return (
    <main className="motion-page min-h-screen bg-[#f4f7fb] text-[#12213d] lg:grid lg:grid-cols-[240px_1fr]">
      <aside data-reveal="left" className="tech-sidebar hidden min-h-screen flex-col bg-[#07132f] p-5 text-white lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-2">
          <span className="grid size-9 place-items-center rounded-xl bg-blue-600">
            <Gamepad2 className="size-5" />
          </span>
          <span className="font-extrabold tracking-tight">PLAYSTATION SYSTEM</span>
        </Link>
        <p className="mt-8 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-300/60">
          Quản lý hệ thống
        </p>
        <nav aria-label="Điều hướng quản trị" className="motion-stagger mt-3 space-y-1">
          <NavButton
            active={page === 'dashboard'}
            onClick={() => setPage('dashboard')}
            icon={LayoutDashboard}
          >
            Tổng quan
          </NavButton>
          <NavButton
            active={page === 'orders'}
            onClick={() => setPage('orders')}
            icon={ClipboardList}
          >
            Đơn hàng
          </NavButton>
          <NavButton
            active={page === 'products'}
            onClick={() => setPage('products')}
            icon={Gamepad2}
          >
            Sản phẩm
          </NavButton>
          <NavButton
            active={page === 'marketing'}
            onClick={() => setPage('marketing')}
            icon={Megaphone}
          >
            Marketing
          </NavButton>
          <NavButton
            active={page === 'affiliates'}
            onClick={() => setPage('affiliates')}
            icon={Link2}
          >
            Liên kết
          </NavButton>
          <NavButton
            active={page === 'inventory'}
            onClick={() => setPage('inventory')}
            icon={Boxes}
          >
            Tồn kho
          </NavButton>
          <NavButton
            active={page === 'serials'}
            onClick={() => setPage('serials')}
            icon={Barcode}
          >
            Serial & bảo hành
          </NavButton>
          <NavButton
            active={page === 'procurement'}
            onClick={() => setPage('procurement')}
            icon={Building2}
          >
            Nhập hàng
          </NavButton>
          <NavButton
            active={page === 'chats'}
            onClick={() => setPage('chats')}
            icon={MessagesSquare}
          >
            Tin nhắn
            {chats.some((item) => item.unreadForAdmin > 0) && <span className="ml-auto size-2 rounded-full bg-rose-400" />}
          </NavButton>
          <NavButton
            active={page === 'reviews'}
            onClick={() => setPage('reviews')}
            icon={MessageSquareText}
          >
            Đánh giá
          </NavButton>
          <NavButton
            active={page === 'customer-care'}
            onClick={() => setPage('customer-care')}
            icon={Headphones}
          >
            Chăm sóc khách hàng
          </NavButton>
        </nav>
        <div className="motion-lift mt-auto rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm font-semibold">{adminName}</p>
          <p className="mt-1 text-xs text-blue-200/60">Administrator</p>
          <button
            onClick={() => {
              clearAuthSession();
              setToken('');
              setDemoMode(false);
              window.location.assign('/account');
            }}
            className="motion-press mt-4 flex items-center gap-2 text-xs text-blue-100/70 transition-colors hover:text-white"
          >
            <LogOut className="size-3.5" /> Đăng xuất
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <header data-reveal="down" className="tech-header border-b bg-white">
          <div className="flex h-18 items-center justify-between px-5 sm:px-8">
            <div>
              <p className="text-xs text-muted-foreground">
                Xin chào, {adminName}
              </p>
              <h1 className="text-lg font-bold">Trung tâm vận hành</h1>
            </div>
            <div className="flex items-center gap-2">
              {demoMode && <Badge variant="outline">Dữ liệu xem trước</Badge>}
              <Link
                href="/"
                className="motion-lift motion-press inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm transition-colors hover:border-blue-200 hover:bg-blue-50"
              >
                <ArrowLeft className="size-4" /> Cửa hàng
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="lg:hidden"
                onClick={() => {
                  clearAuthSession();
                  window.location.assign('/account');
                }}
              >
                <LogOut /> Đăng xuất
              </Button>
            </div>
          </div>
          <div aria-label="Điều hướng quản trị trên thiết bị di động" className="motion-stagger flex gap-2 overflow-x-auto px-5 pb-3 lg:hidden">
            {(
              [
                ['dashboard', 'Tổng quan'],
                ['orders', 'Đơn hàng'],
                ['products', 'Sản phẩm'],
                ['marketing', 'Marketing'],
                ['affiliates', 'Liên kết'],
                ['inventory', 'Tồn kho'],
                ['serials', 'Serial'],
                ['procurement', 'Nhập hàng'],
                ['chats', 'Tin nhắn'],
                ['reviews', 'Đánh giá'],
                ['customer-care', 'CSKH'],
              ] as Array<[Page, string]>
            ).map(([value, label]) => (
              <Button
                key={value}
                variant={page === value ? 'default' : 'outline'}
                data-active={page === value}
                className="motion-press shrink-0 transition-all duration-300 data-[active=true]:shadow-md"
                onClick={() => setPage(value)}
              >
                {label}
              </Button>
            ))}
          </div>
        </header>
        <div className="p-5 sm:p-8">
          {error && (
            <p
              role="alert"
              data-reveal="down"
              className="motion-border-flow mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
            >
              {error}
            </p>
          )}
          <div key={page} data-reveal="up" className="admin-panel-enter motion-stagger">
          {page === 'dashboard' && (
            <DashboardPanel
              dashboard={dashboard}
              orders={orders}
              inventory={inventory}
              analytics={analytics}
              days={analyticsDays}
              onDaysChange={updateAnalyticsRange}
            />
          )}
          {page === 'orders' && (
            <OrdersPanel orders={orders} onStatusChange={changeOrderStatus} />
          )}
          {page === 'products' && (
            <ProductsPanel token={token} products={products} orders={orders} onSave={saveProduct} onArchive={archiveProduct} onToggleActive={setProductActive} />
          )}
          {page === 'marketing' && (
            <MarketingPanel token={token} products={products} />
          )}
          {page === 'affiliates' && (
            <AffiliatePanel token={token} products={products} />
          )}
          {page === 'inventory' && (
            <InventoryPanel
              inventory={inventory}
              movements={inventoryMovements}
              onAdjustStock={adjustStock}
            />
          )}
          {page === 'serials' && (
            <SerialPanel
              serials={serials}
              products={products}
              onAdd={addSerialBatch}
            />
          )}
          {page === 'procurement' && (
            <ProcurementPanel
              suppliers={suppliers}
              products={products}
              orders={purchaseOrders}
              onReceive={receivePurchase}
              onCreate={createPurchase}
            />
          )}
          {page === 'chats' && (
            <AdminChatPanel chats={chats} onReply={replyChat} onRead={readChat} onToggleStatus={toggleChatStatus} />
          )}
          {page === 'reviews' && <ReviewsPanel reviews={reviews} onReply={replyReview} />}
          {page === 'customer-care' && (
            <CustomerCarePanel
              customers={customers}
              claims={warrantyClaims}
              tickets={supportTickets}
              onAdvanceClaim={advanceWarrantyClaim}
              onAdvanceTicket={advanceSupportTicket}
            />
          )}
          </div>
        </div>
      </div>
    </main>
  );
}

function NavButton({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof LayoutDashboard;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-active={active}
      aria-current={active ? 'page' : undefined}
      className={`tech-admin-nav motion-press flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-300 ${active ? 'translate-x-1 bg-blue-600 font-semibold text-white shadow-[0_10px_30px_rgba(37,99,235,.22)]' : 'text-blue-100/65 hover:translate-x-1 hover:bg-white/5 hover:text-white'}`}
    >
      <Icon className="size-4" />
      {children}
    </button>
  );
}

function DashboardPanel({
  dashboard,
  orders,
  inventory,
  analytics,
  days,
  onDaysChange,
}: {
  dashboard: Dashboard;
  orders: Order[];
  inventory: InventoryItem[];
  analytics: AdminAnalytics;
  days: 1 | 7 | 30 | 60;
  onDaysChange: (days: 1 | 7 | 30 | 60) => void;
}) {
  const pieColors = ['#1769e0', '#3b82f6', '#60a5fa', '#93c5fd', '#0f3d91', '#7c3aed'];
  const lineData = analytics.revenueByDay.map((point) => ({
    ...point,
    label: new Date(`${point.date}T00:00:00`).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
  }));
  const pieData = analytics.categories.map((item, index) => ({
    ...item,
    fill: pieColors[index % pieColors.length],
  }));
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Cập nhật tổng quan hoạt động
          </p>
          <h2 className="mt-1 text-3xl font-black tracking-[-0.04em]">
            Bảng điều khiển
          </h2>
        </div>
        <div className="motion-lift flex rounded-xl border bg-white p-1 shadow-sm">
          {([1, 7, 30, 60] as const).map((value) => (
            <button key={value} type="button" onClick={() => onDaysChange(value)}
              aria-pressed={days === value}
              className={`motion-press rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${days === value ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:bg-muted'}`}>
              {value === 1 ? 'Hôm nay' : `${value} ngày`}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <Metric
          icon={CircleDollarSign}
          label="Doanh số"
          value={money.format(analytics.revenue)}
          note={`${days === 1 ? 'Hôm nay' : `${days} ngày gần nhất`}`}
        />
        <Metric
          icon={ShoppingCart}
          label="Đơn trong kỳ"
          value={String(analytics.orders)}
          note={`${dashboard.pendingOrders} đơn đang chờ xác nhận`}
        />
        <Metric
          icon={PackageCheck}
          label="Sản phẩm bán ra"
          value={String(analytics.soldUnits)}
          note="Tổng số lượng theo SKU"
        />
        <Metric
          icon={TrendingUp}
          label="Giá trị đơn TB"
          value={money.format(analytics.averageOrderValue)}
          note="Trên đơn đã giao"
        />
        <Metric
          icon={Gamepad2}
          label="Sản phẩm đang bán"
          value={String(dashboard.totalProducts)}
          note={`${analytics.topSkus.length} SKU có doanh số`}
        />
        <Metric
          icon={AlertTriangle}
          label="Tỷ lệ hủy"
          value={`${analytics.cancellationRate.toFixed(1)}%`}
          note={`${dashboard.lowStockItems} SKU sắp hết hàng`}
          danger={analytics.cancellationRate > 10 || dashboard.lowStockItems > 0}
        />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
        <section data-spotlight className="motion-lift rounded-3xl border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold">Doanh số theo thời gian</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Đơn đã giao và hoàn tất trong {days} ngày
              </p>
            </div>
            <TrendingUp className="size-5 text-primary" />
          </div>
          <ChartContainer
            config={chartConfig}
            className="mt-5 h-[270px] w-full"
          >
            <LineChart data={lineData} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
              />
              <YAxis tickLine={false} axisLine={false} width={46} tickFormatter={(value) => `${Math.round(Number(value) / 1_000_000)}tr`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ChartContainer>
        </section>
        <section data-spotlight className="motion-lift rounded-3xl border bg-white p-6 shadow-sm">
          <h3 className="font-bold">Cơ cấu doanh số</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Theo danh mục sản phẩm
          </p>
          {analytics.categories.length ? <>
            <ChartContainer config={chartConfig} className="mx-auto mt-2 h-[190px] w-full">
              <PieChart><ChartTooltip content={<ChartTooltipContent hideLabel />} /><Pie data={pieData} dataKey="revenue" nameKey="category" innerRadius={46} outerRadius={78} paddingAngle={3} /></PieChart>
            </ChartContainer>
            <div className="space-y-2">
              {analytics.categories.slice(0, 5).map((item, index) => (
                <div key={item.category} className="motion-lift flex items-center justify-between rounded-lg px-2 py-1 text-xs transition-colors hover:bg-blue-50/60">
                  <span className="flex items-center gap-2"><i className="size-2.5 rounded-full" style={{ backgroundColor: pieColors[index % pieColors.length] }} />{item.category}</span>
                  <strong>{item.units} SP</strong>
                </div>
              ))}
            </div>
          </> : <div className="mt-6 rounded-xl bg-muted p-6 text-center text-sm text-muted-foreground">Chưa có doanh số trong kỳ.</div>}
        </section>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section data-spotlight className="motion-lift rounded-3xl border bg-white p-6 shadow-sm">
          <h3 className="font-bold">SKU bán chạy nhất</h3>
          <p className="mt-1 text-xs text-muted-foreground">Xếp theo số lượng sản phẩm đã giao</p>
          <div className="mt-4 space-y-3">
            {analytics.topSkus.length ? analytics.topSkus.slice(0, 6).map((item, index) => (
              <div key={item.sku} className="motion-lift grid grid-cols-[32px_1fr_auto] items-center gap-3 rounded-xl border p-3 transition-colors hover:border-blue-200 hover:bg-blue-50/40">
                <span className="grid size-8 place-items-center rounded-lg bg-blue-50 text-xs font-black text-primary">#{index + 1}</span>
                <div><strong className="block text-sm">{item.productName}</strong><span className="text-xs text-muted-foreground">{item.sku}</span></div>
                <div className="text-right"><strong className="block text-sm">{item.units} SP</strong><span className="text-xs text-primary">{money.format(item.revenue)}</span></div>
              </div>
            )) : <p className="rounded-xl bg-muted p-5 text-center text-sm text-muted-foreground">Chưa có SKU phát sinh doanh số.</p>}
          </div>
        </section>
        <section data-spotlight className="motion-lift rounded-3xl border bg-white p-6 shadow-sm">
          <h3 className="font-bold">Vận hành cần chú ý</h3>
          <p className="mt-1 text-xs text-muted-foreground">Đơn mới và cảnh báo tồn kho</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-amber-50 p-4"><span className="text-xs text-amber-700">Chờ xác nhận</span><strong className="mt-2 block text-3xl">{dashboard.pendingOrders}</strong></div>
            <div className="rounded-2xl bg-rose-50 p-4"><span className="text-xs text-rose-700">SKU sắp hết</span><strong className="mt-2 block text-3xl">{inventory.filter((item) => item.lowStock).length}</strong></div>
          </div>
          <h4 className="mt-5 text-sm font-semibold">Đơn mới nhất</h4>
          <div className="motion-stagger mt-2 space-y-2">{orders.slice(0, 4).map((order) => <div key={order.id} className="motion-lift flex items-center justify-between rounded-xl border p-3 text-xs transition-colors hover:border-blue-200 hover:bg-blue-50/40"><span><strong>{order.code}</strong><span className="ml-2 text-muted-foreground">{order.items.reduce((sum, item) => sum + item.quantity, 0)} SP</span></span><StatusBadge status={order.status} /></div>)}</div>
        </section>
      </div>
    </>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  note,
  danger = false,
}: {
  icon: typeof TrendingUp;
  label: string;
  value: string;
  note: string;
  danger?: boolean;
}) {
  return (
    <div data-spotlight className="motion-lift motion-sheen rounded-3xl border bg-white p-5 shadow-sm transition-shadow duration-300 hover:shadow-lg">
      <div
        className={`grid size-10 place-items-center rounded-xl ${danger ? 'bg-amber-100 text-amber-700' : 'bg-blue-50 text-primary'}`}
      >
        <Icon className="size-5" />
      </div>
      <p className="mt-5 text-xs font-medium text-muted-foreground">{label}</p>
      <strong className="mt-1 block text-2xl tracking-tight">{value}</strong>
      <p className="mt-2 text-[11px] text-muted-foreground">{note}</p>
    </div>
  );
}

function FormField({
  label,
  children,
  className = '',
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 text-xs font-semibold text-slate-600 ${className}`}>
      <span>{label}</span>
      {children}
    </div>
  );
}

function OrdersPanel({
  orders,
  onStatusChange,
}: {
  orders: Order[];
  onStatusChange: (order: Order, status: OrderStatus) => void;
}) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'ALL' | OrderStatus>('ALL');
  const filtered = orders.filter((order) => {
    const keyword = query.trim().toLowerCase();
    const matchesQuery = !keyword || [order.code, order.customerName, order.phone, order.email, ...order.items.map((item) => `${item.productName} ${item.sku}`)]
      .join(' ').toLowerCase().includes(keyword);
    return matchesQuery && (status === 'ALL' || order.status === status);
  });
  const actions = (order: Order): Array<{ label: string; status: OrderStatus; danger?: boolean }> => {
    if (order.status === 'PENDING') return [{ label: 'Xác nhận đơn', status: 'CONFIRMED' }, { label: 'Hủy đơn', status: 'CANCELLED', danger: true }];
    if (order.status === 'CONFIRMED' || order.status === 'PACKING') return [{ label: 'Bàn giao vận chuyển', status: 'SHIPPING' }, { label: 'Hủy đơn', status: 'CANCELLED', danger: true }];
    if (order.status === 'SHIPPING') return [{ label: 'Xác nhận đã giao', status: 'DELIVERED' }];
    if (order.status === 'DELIVERED') return [{ label: 'Hoàn tất đơn', status: 'COMPLETED' }];
    return [];
  };
  return (
    <section data-reveal="up">
      <p className="text-sm text-muted-foreground">Tiếp nhận, xem chi tiết và điều phối đơn hàng</p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">Quản lý đơn hàng</h2>
      <div className="motion-border-flow mt-6 grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-[1fr_230px]">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm mã đơn, khách hàng, SKU hoặc sản phẩm..." />
        <select value={status} onChange={(event) => setStatus(event.target.value as 'ALL' | OrderStatus)} className="h-10 rounded-lg border bg-white px-3 text-sm">
          <option value="ALL">Tất cả trạng thái ({orders.length})</option>
          {Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div className="motion-stagger mt-5 space-y-4">
        {filtered.map((order) => (
          <article key={order.id} data-spotlight className="motion-lift overflow-hidden rounded-3xl border bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b bg-muted/25 p-5">
              <div><div className="flex flex-wrap items-center gap-2"><strong>{order.code}</strong><StatusBadge status={order.status} /></div><p className="mt-1 text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleString('vi-VN')} • {order.paymentMethod === 'COD' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản'}</p></div>
              <div className="text-right"><strong className="text-lg text-primary">{money.format(order.total)}</strong><p className="mt-1 text-xs text-muted-foreground">{order.items.reduce((sum, item) => sum + item.quantity, 0)} sản phẩm</p></div>
            </div>
            <div className="grid lg:grid-cols-[1.2fr_.8fr]">
              <div className="divide-y p-5">
                {order.items.map((item) => (
                  <div key={`${order.id}-${item.sku}`} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div><strong className="text-sm">{item.productName}</strong><p className="mt-1 text-xs text-muted-foreground">{item.variantName} • SKU {item.sku}</p>{item.serialNumbers?.length ? <p className="mt-1 font-mono text-[11px] text-primary">Serial: {item.serialNumbers.join(', ')}</p> : null}</div>
                    <div className="text-right text-sm"><strong>x{item.quantity}</strong><p className="mt-1 text-xs text-muted-foreground">{money.format(item.lineTotal)}</p></div>
                  </div>
                ))}
              </div>
              <div className="border-t bg-slate-50 p-5 lg:border-l lg:border-t-0">
                <h3 className="text-sm font-bold">Thông tin giao hàng</h3>
                <p className="mt-3 text-sm font-medium">{order.customerName}</p>
                <p className="mt-1 text-xs text-muted-foreground">{order.phone} • {order.email}</p>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">{order.shippingAddress}</p>
                {order.customerNote && <p className="mt-3 rounded-lg bg-white p-3 text-xs"><strong>Ghi chú:</strong> {order.customerNote}</p>}
                <div className="mt-5 flex flex-wrap gap-2">
                  {actions(order).map((action) => <Button key={action.status} size="sm" variant={action.danger ? 'outline' : 'default'} className={action.danger ? 'border-rose-200 text-rose-700 hover:bg-rose-50' : ''} onClick={() => onStatusChange(order, action.status)}>{action.label}</Button>)}
                </div>
              </div>
            </div>
          </article>
        ))}
        {!filtered.length && <div className="rounded-3xl border border-dashed bg-white p-12 text-center text-sm text-muted-foreground">Không tìm thấy đơn hàng phù hợp.</div>}
      </div>
    </section>
  );
}
function StatusBadge({ status }: { status: OrderStatus }) {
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

const movementLabel: Record<InventoryMovement['type'], string> = {
  PURCHASE: 'Nhập hàng',
  RESERVE: 'Giữ cho đơn',
  RELEASE: 'Trả hàng giữ',
  SALE: 'Xuất bán',
  ADJUSTMENT: 'Điều chỉnh',
};

function isInventoryInconsistent(item: InventoryItem) {
  return item.quantityOnHand < 0
    || item.quantityReserved < 0
    || item.quantityAvailable < 0
    || item.quantityAvailable !== item.quantityOnHand - item.quantityReserved;
}

function InventoryPanel({
  inventory,
  movements,
  onAdjustStock,
}: {
  inventory: InventoryItem[];
  movements: InventoryMovement[];
  onAdjustStock: (item: InventoryItem, quantityChange: number, note: string) => Promise<boolean>;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'LOW' | 'RESERVED' | 'INCONSISTENT'>('ALL');
  const [selectedId, setSelectedId] = useState('');
  const [direction, setDirection] = useState<'IN' | 'OUT'>('IN');
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const selected = inventory.find((item) => item.id === selectedId) ?? null;
  const totals = useMemo(() => inventory.reduce((result, item) => ({
    onHand: result.onHand + item.quantityOnHand,
    reserved: result.reserved + item.quantityReserved,
    available: result.available + item.quantityAvailable,
    low: result.low + (item.lowStock ? 1 : 0),
  }), { onHand: 0, reserved: 0, available: 0, low: 0 }), [inventory]);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('vi-VN');
    return inventory.filter((item) => {
      const matchesQuery = !normalized || `${item.sku} ${item.variantName} ${item.warehouseCode}`.toLocaleLowerCase('vi-VN').includes(normalized);
      const matchesFilter = filter === 'ALL'
        || (filter === 'LOW' && item.lowStock)
        || (filter === 'RESERVED' && item.quantityReserved > 0)
        || (filter === 'INCONSISTENT' && isInventoryInconsistent(item));
      return matchesQuery && matchesFilter;
    });
  }, [filter, inventory, query]);
  const visibleMovements = useMemo(() => selected
    ? movements.filter((movement) => movement.sku === selected.sku && movement.warehouseCode === selected.warehouseCode)
    : movements, [movements, selected]);
  const invalidOutboundQuantity = direction === 'OUT'
    && (!selected || selected.quantityAvailable < 1 || quantity > selected.quantityAvailable);

  const submitAdjustment = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || submitting || quantity < 1 || !note.trim() || invalidOutboundQuantity) return;
    const change = direction === 'IN' ? quantity : -quantity;
    setSubmitting(true);
    setMessage('');
    const success = await onAdjustStock(selected, change, note.trim());
    setSubmitting(false);
    if (success) {
      setMessage(`Đã ${direction === 'IN' ? 'nhập' : 'xuất điều chỉnh'} ${quantity} sản phẩm cho ${selected.sku}.`);
      setQuantity(1);
      setNote('');
    }
  };

  return (
    <section data-reveal="up">
      <p className="text-sm text-muted-foreground">Theo dõi tồn thực tế, lượng đang giữ theo đơn và số có thể bán</p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">Quản lý tồn kho</h2>

      <div className="motion-stagger mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          [Boxes, 'Tồn thực tế', totals.onHand, 'Tổng hàng đang nằm trong kho'],
          [ClipboardList, 'Đang giữ', totals.reserved, 'Đã dành cho đơn chưa xuất'],
          [PackageCheck, 'Có thể bán', totals.available, 'Thực tế trừ lượng đang giữ'],
          [AlertTriangle, 'SKU sắp hết', totals.low, 'Theo ngưỡng cảnh báo từng SKU'],
        ].map(([Icon, label, value, description]) => {
          const ItemIcon = Icon as typeof Boxes;
          return (
            <article key={label as string} data-spotlight className="motion-lift rounded-2xl border bg-white p-5 shadow-sm">
              <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-primary"><ItemIcon className="size-5" /></span>
              <p className="mt-4 text-xs text-muted-foreground">{label as string}</p>
              <strong className="mt-1 block text-3xl">{Number(value).toLocaleString('vi-VN')}</strong>
              <p className="mt-1 text-xs text-muted-foreground">{description as string}</p>
            </article>
          );
        })}
      </div>

      <div className="motion-border-flow mt-6 grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-[1fr_220px]">
        <div className="relative">
          <Input aria-label="Tìm tồn kho" value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="Tìm SKU, biến thể hoặc mã kho..." />
          <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
        </div>
        <select aria-label="Lọc trạng thái tồn kho" value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} className="h-10 rounded-lg border bg-white px-3 text-sm">
          <option value="ALL">Tất cả trạng thái</option>
          <option value="LOW">Sắp hết hàng</option>
          <option value="RESERVED">Có hàng đang giữ</option>
          <option value="INCONSISTENT">Cần đối soát</option>
        </select>
      </div>

      <div data-spotlight className="mt-5 overflow-hidden rounded-3xl border bg-white shadow-sm">
        <div className="overflow-x-auto">
          <Table className="min-w-[980px]">
            <TableHeader>
              <TableRow>
                <TableHead>SKU / Biến thể</TableHead>
                <TableHead>Kho</TableHead>
                <TableHead>Thực tế</TableHead>
                <TableHead>Đang giữ</TableHead>
                <TableHead>Có thể bán</TableHead>
                <TableHead>Cập nhật</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => {
                const inconsistent = isInventoryInconsistent(item);
                const status = inconsistent ? 'Đối soát' : item.quantityAvailable < 1 ? 'Hết hàng' : item.lowStock ? 'Sắp hết' : item.quantityReserved > 0 ? 'Đang giữ' : 'An toàn';
                const statusStyle = inconsistent || item.quantityAvailable < 1
                  ? 'bg-rose-100 text-rose-700'
                  : item.lowStock
                    ? 'bg-amber-100 text-amber-700'
                    : item.quantityReserved > 0
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-emerald-100 text-emerald-700';
                return (
                  <TableRow key={item.id} data-active={selectedId === item.id} className="transition-colors hover:bg-blue-50/60 data-[active=true]:bg-blue-50">
                    <TableCell><span className="block font-semibold">{item.sku}</span><small className="text-muted-foreground">{item.variantName}</small></TableCell>
                    <TableCell>{item.warehouseCode}</TableCell>
                    <TableCell className="font-semibold">{item.quantityOnHand.toLocaleString('vi-VN')}</TableCell>
                    <TableCell className={item.quantityReserved > 0 ? 'font-semibold text-blue-700' : ''}>{item.quantityReserved.toLocaleString('vi-VN')}</TableCell>
                    <TableCell className="font-black">{item.quantityAvailable.toLocaleString('vi-VN')}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{new Date(item.updatedAt).toLocaleString('vi-VN')}</TableCell>
                    <TableCell><Badge className={statusStyle}>{inconsistent && <AlertTriangle />}{status}</Badge></TableCell>
                    <TableCell className="text-right"><Button type="button" size="sm" variant={selectedId === item.id ? 'default' : 'outline'} className="motion-press" onClick={() => { setSelectedId(item.id); setMessage(''); }}><PackagePlus /> Điều chỉnh</Button></TableCell>
                  </TableRow>
                );
              })}
              {!filtered.length && <TableRow><TableCell colSpan={8} className="py-12 text-center text-sm text-muted-foreground">Không có SKU phù hợp bộ lọc.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </div>

      {selected && (
        <form onSubmit={submitAdjustment} data-reveal="down" className="motion-border-flow mt-5 rounded-3xl border bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-wider text-primary">Phiếu điều chỉnh kho</p><h3 className="mt-1 text-xl font-black">{selected.sku}</h3><p className="mt-1 text-xs text-muted-foreground">{selected.variantName} • {selected.warehouseCode}</p></div>
            <Button type="button" size="sm" variant="ghost" onClick={() => { setSelectedId(''); setMessage(''); }}>Đóng</Button>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-[180px_160px_1fr_auto] md:items-end">
            <label htmlFor="inventory-adjustment-direction" className="text-xs font-semibold text-muted-foreground">Loại điều chỉnh<select id="inventory-adjustment-direction" value={direction} onChange={(event) => setDirection(event.target.value as 'IN' | 'OUT')} className="mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm"><option value="IN">Nhập thêm</option><option value="OUT">Xuất/giảm tồn</option></select></label>
            <label htmlFor="inventory-adjustment-quantity" className="text-xs font-semibold text-muted-foreground">Số lượng<Input id="inventory-adjustment-quantity" required type="number" min={1} max={direction === 'OUT' ? Math.max(1, selected.quantityAvailable) : undefined} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} className="mt-1" /></label>
            <label htmlFor="inventory-adjustment-note" className="text-xs font-semibold text-muted-foreground">Lý do bắt buộc<Input id="inventory-adjustment-note" required value={note} onChange={(event) => setNote(event.target.value)} className="mt-1" placeholder="Ví dụ: Kiểm kê thực tế, hàng lỗi, nhập bổ sung..." /></label>
            <Button type="submit" disabled={submitting || quantity < 1 || !note.trim() || invalidOutboundQuantity} className="motion-press motion-sheen h-10">{submitting ? <><Loader2 className="animate-spin" /> Đang lưu</> : 'Xác nhận'}</Button>
          </div>
          {direction === 'OUT' && <p className="mt-3 text-xs text-amber-700">Có thể giảm tối đa {selected.quantityAvailable.toLocaleString('vi-VN')} sản phẩm; {selected.quantityReserved.toLocaleString('vi-VN')} sản phẩm đang giữ cho đơn không được phép xuất điều chỉnh.</p>}
          {message && <output className="mt-3 block rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</output>}
        </form>
      )}

      <section className="mt-7 rounded-3xl border bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-xl font-black">Nhật ký biến động</h3><p className="mt-1 text-xs text-muted-foreground">{selected ? `Đang lọc theo ${selected.sku} tại ${selected.warehouseCode}.` : 'Mỗi lần giữ, trả, bán, nhập hoặc điều chỉnh đều có số dư sau giao dịch.'}</p></div><Badge variant="outline">{visibleMovements.length} giao dịch gần nhất</Badge></div>
        <div className="motion-stagger mt-5 space-y-3">
          {visibleMovements.length ? visibleMovements.slice(0, 50).map((movement) => (
            <article key={movement.id} className="motion-lift grid gap-3 rounded-2xl border p-4 md:grid-cols-[120px_1fr_auto] md:items-center">
              <Badge variant="outline" className="w-fit">{movementLabel[movement.type]}</Badge>
              <div><strong className="text-sm">{movement.sku}</strong><p className="mt-1 text-xs text-muted-foreground">{movement.warehouseCode}{movement.reference ? ` • ${movement.reference}` : ''} • {new Date(movement.createdAt).toLocaleString('vi-VN')}</p>{movement.note && <p className="mt-1 text-xs text-slate-600">{movement.note}</p>}</div>
              <div className="text-left md:text-right"><strong className={movement.type === 'SALE' || (movement.type === 'ADJUSTMENT' && movement.quantity < 0) ? 'text-rose-700' : 'text-primary'}>{movement.type === 'RESERVE' ? `Giữ ${Math.abs(movement.quantity)}` : movement.type === 'RELEASE' ? `Trả ${Math.abs(movement.quantity)}` : `${movement.quantity > 0 ? '+' : ''}${movement.quantity}`}</strong><p className="mt-1 text-xs text-muted-foreground">Thực tế {movement.quantityOnHandAfter ?? '—'} • Giữ {movement.quantityReservedAfter ?? '—'} • Bán {movement.quantityAvailableAfter ?? '—'}</p></div>
            </article>
          )) : <div className="rounded-2xl border border-dashed p-10 text-center"><ClipboardList className="mx-auto size-7 text-muted-foreground" /><p className="mt-3 text-sm font-semibold">Chưa có biến động kho</p><p className="mt-1 text-xs text-muted-foreground">Nhật ký sẽ xuất hiện sau giao dịch kho đầu tiên.</p></div>}
        </div>
      </section>
    </section>
  );
}

function ProductsPanel({
  token,
  products,
  orders,
  onSave,
  onArchive,
  onToggleActive,
}: {
  token: string;
  products: Product[];
  orders: Order[];
  onSave: (id: string | null, payload: unknown) => Promise<boolean>;
  onArchive: (product: Product) => void;
  onToggleActive: (product: Product, active: boolean) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [openMenu, setOpenMenu] = useState('');
  const categories = Array.from(new Set(products.map((product) => product.category))).sort();
  const soldBySku = useMemo(() => {
    const values = new Map<string, number>();
    orders.filter((order) => order.status !== 'CANCELLED').forEach((order) => {
      order.items.forEach((item) => values.set(item.sku, (values.get(item.sku) ?? 0) + item.quantity));
    });
    return values;
  }, [orders]);
  const filtered = products.filter((product) => {
    const commerce = product as CommerceProduct;
    const keyword = query.trim().toLowerCase();
    return (category === 'ALL' || product.category === category)
      && (status === 'ALL' || (status === 'ACTIVE') === (commerce.active !== false))
      && (!keyword || `${product.name} ${product.category} ${product.variants.map((variant) => variant.sku).join(' ')}`.toLowerCase().includes(keyword));
  });
  const soldUnits = (product: Product) => {
    const fromOrders = product.variants.reduce((sum, variant) => sum + (soldBySku.get(variant.sku) ?? 0), 0);
    return Math.max(fromOrders, (product as CommerceProduct).soldUnits ?? 0);
  };
  const productPayload = (product: Product, options?: { featured?: boolean; discountPercent?: number }) => {
    const commerce = product as CommerceProduct;
    const discount = options?.discountPercent ?? 0;
    return {
      name: product.name,
      slug: product.slug,
      category: product.category,
      description: product.description,
      imageUrl: product.imageUrl,
      imageUrls: commerce.imageUrls?.length ? commerce.imageUrls : [product.imageUrl],
      mainImageIndex: commerce.mainImageIndex ?? 0,
      featured: options?.featured ?? product.featured,
      active: commerce.active !== false,
      variants: product.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        name: variant.name,
        edition: variant.edition,
        region: variant.region,
        storage: variant.storage,
        price: discount > 0 ? Math.round(variant.price * (1 - discount / 100)) : variant.price,
        compareAtPrice: discount > 0 ? variant.compareAtPrice ?? variant.price : variant.compareAtPrice,
        openingStock: variant.available,
        lowStockThreshold: variant.lowStockThreshold,
        serialTracked: variant.serialTracked,
      })),
    };
  };
  return (
    <section data-reveal="up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Theo dõi hiệu suất, tồn kho và nội dung hiển thị tại cửa hàng</p>
          <h2 className="mt-1 text-3xl font-black tracking-tight">
            Quản lý sản phẩm
          </h2>
        </div>
        <Button className="motion-press motion-sheen" onClick={() => { setEditing(null); setShowForm(true); }}>
          <PackagePlus /> Thêm sản phẩm
        </Button>
      </div>
      {showForm && (
        <ProductEditor key={editing?.id ?? 'new-product'} token={token} product={editing} onCancel={() => { setShowForm(false); setEditing(null); }} onSave={onSave} />
      )}
      <div className="motion-border-flow mt-6 grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-[1fr_220px_180px]">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm tên sản phẩm hoặc SKU..." />
        <select value={category} onChange={(event) => setCategory(event.target.value)} className="h-10 rounded-lg border bg-white px-3 text-sm"><option value="ALL">Tất cả danh mục</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-lg border bg-white px-3 text-sm"><option value="ALL">Mọi trạng thái</option><option value="ACTIVE">Đang bán</option><option value="INACTIVE">Đã vô hiệu</option></select>
      </div>
      <div data-spotlight className="mt-5 overflow-x-auto rounded-3xl border bg-white shadow-sm">
        <table className="w-full min-w-[1040px] text-left text-sm">
          <thead className="border-b bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-4">Sản phẩm</th><th className="px-4 py-4">Hiệu suất</th><th className="px-4 py-4">Trạng thái</th><th className="px-4 py-4">Hàng có sẵn</th><th className="px-4 py-4">Giá bán lẻ</th><th className="px-5 py-4 text-right">Hành động</th></tr></thead>
          <tbody className="divide-y">
            {filtered.map((product) => {
              const commerce = product as CommerceProduct;
              const active = commerce.active !== false;
              const available = product.variants.reduce((sum, variant) => sum + variant.available, 0);
              const price = Math.min(...product.variants.map((variant) => variant.price));
              const gallery = commerce.imageUrls?.length ? commerce.imageUrls : [product.imageUrl];
              const image = gallery[commerce.mainImageIndex ?? 0] ?? product.imageUrl;
              return <tr key={product.id} className="align-top transition-all duration-300 hover:bg-blue-50/50 hover:shadow-[inset_3px_0_0_#2563eb]">
                <td aria-label={`Thông tin ${product.name}`} className="px-5 py-4"><div className="flex min-w-[330px] gap-3"><div className="relative size-16 shrink-0 overflow-hidden rounded-xl border bg-slate-50"><Image src={image} alt={product.name} fill unoptimized className="object-contain p-1.5" /></div><div><p className="line-clamp-2 font-bold text-slate-900">{product.name}</p><p className="mt-1 font-mono text-[10px] text-slate-500">ID: {product.id}</p><p className="mt-0.5 text-[11px] text-primary">{product.variants.map((variant) => variant.sku).join(' • ')}</p></div></div></td>
                <td className="px-4 py-4"><strong>{soldUnits(product)} món bán ra</strong><p className="mt-1 text-xs text-slate-500">{product.reviewCount || 0} đánh giá</p>{product.featured && <span className="mt-2 inline-flex text-[11px] font-semibold text-primary">Đang quảng bá</span>}</td>
                <td className="px-4 py-4"><Badge className={active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}>{active ? '● Đang bán' : '○ Vô hiệu'}</Badge><p className="mt-2 text-xs text-slate-500">{product.category}</p></td>
                <td className="px-4 py-4"><strong className={available < 10 ? 'text-amber-600' : 'text-slate-900'}>{available.toLocaleString('vi-VN')}</strong><p className="mt-1 text-xs text-slate-500">{product.variants.length} biến thể</p></td>
                <td className="px-4 py-4"><strong>{Number.isFinite(price) ? money.format(price) : '—'}</strong>{product.variants[0]?.compareAtPrice && <p className="mt-1 text-xs text-slate-400 line-through">{money.format(product.variants[0].compareAtPrice)}</p>}</td>
                <td className="relative px-5 py-4 text-right"><div className="inline-flex items-center gap-1"><Button type="button" size="sm" variant="outline" className="motion-press" onClick={() => { setEditing(product); setShowForm(true); setOpenMenu(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Pencil /> Sửa</Button><Button type="button" size="icon-sm" variant="outline" className="motion-press" aria-label={`Mở hành động ${product.name}`} aria-expanded={openMenu === product.id} onClick={() => setOpenMenu((current) => current === product.id ? '' : product.id)}><MoreHorizontal /></Button></div>{openMenu === product.id && <div data-reveal="down" className="motion-border-flow absolute right-5 top-14 z-30 w-52 overflow-hidden rounded-xl border bg-white p-1 text-left shadow-xl"><button type="button" onClick={() => { void onSave(product.id, productPayload(product, { featured: true })); setOpenMenu(''); }} className="motion-press flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors hover:bg-blue-50"><Megaphone className="size-4 text-primary" /> Tạo quảng cáo</button><button type="button" onClick={() => { const value = Number(window.prompt('Nhập phần trăm giảm giá (1-90)', '10')); if (value >= 1 && value <= 90) void onSave(product.id, productPayload(product, { discountPercent: value })); setOpenMenu(''); }} className="motion-press flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors hover:bg-blue-50"><Percent className="size-4 text-primary" /> Đặt giảm giá</button><button type="button" onClick={() => { onToggleActive(product, !active); setOpenMenu(''); }} className="motion-press flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors hover:bg-slate-50"><CircleOff className="size-4" /> {active ? 'Vô hiệu hóa' : 'Kích hoạt lại'}</button><button type="button" onClick={() => { onArchive(product); setOpenMenu(''); }} className="motion-press flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"><Trash2 className="size-4" /> Xóa sản phẩm</button></div>}</td>
              </tr>;
            })}
          </tbody>
        </table>
        {!filtered.length && <p className="py-12 text-center text-sm text-muted-foreground">Không tìm thấy sản phẩm phù hợp.</p>}
      </div>
    </section>
  );
}

function ProductEditor({ token, product, onSave, onCancel }: { token: string; product: Product | null; onSave: (id: string | null, payload: unknown) => Promise<boolean>; onCancel: () => void }) {
  const first = product?.variants[0];
  const commerce = product as CommerceProduct | null;
  const [images, setImages] = useState<string[]>(() => {
    const existing = commerce?.imageUrls?.filter(Boolean) ?? [];
    return (existing.length ? existing : product?.imageUrl ? [product.imageUrl] : []).slice(0, 9);
  });
  const [imageUrl, setImageUrl] = useState('');
  const [dragging, setDragging] = useState<number | null>(null);
  const [galleryError, setGalleryError] = useState('');
  const [uploading, setUploading] = useState(false);

  const moveImage = (from: number, to: number) => {
    if (from === to) return;
    setImages((current) => {
      const next = [...current];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      return next;
    });
  };

  const addUrl = () => {
    const value = imageUrl.trim();
    if (!value || images.length >= 9) return;
    setImages((current) => [...current, value]);
    setImageUrl('');
    setGalleryError('');
  };

  const uploadFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).slice(0, 9 - images.length);
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const body = new FormData();
        body.append('file', file);
        const response = await fetch(`${API_URL}/admin/media/images`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body });
        if (!response.ok) throw new Error('Không thể tải ảnh lên máy chủ');
        const result = await response.json() as { url: string };
        const uploadedUrl = result.url.startsWith('/') && API_URL.startsWith('http')
          ? `${new URL(API_URL).origin}${result.url}`
          : result.url;
        uploaded.push(uploadedUrl);
      }
      setImages((current) => [...current, ...uploaded].slice(0, 9));
      setGalleryError('');
    } catch (caught) {
      setGalleryError(caught instanceof Error ? caught.message : 'Không thể tải ảnh');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!images.length) {
      setGalleryError('Hãy thêm ít nhất một ảnh sản phẩm.');
      return;
    }
    const form = new FormData(event.currentTarget);
    const text = (key: string) => formText(form, key);
    const primaryVariant = {
      id: first?.id,
      sku: text('sku'),
      name: text('variantName'),
      edition: text('edition'),
      region: text('region'),
      storage: text('storage') || null,
      price: Number(text('price')),
      compareAtPrice: text('compareAtPrice') ? Number(text('compareAtPrice')) : null,
      openingStock: Number(text('stock')),
      lowStockThreshold: Number(text('lowStockThreshold')),
      serialTracked: form.get('serialTracked') === 'on',
    };
    const remainingVariants = product?.variants.slice(1).map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      name: variant.name,
      edition: variant.edition,
      region: variant.region,
      storage: variant.storage,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      openingStock: variant.available,
      lowStockThreshold: variant.lowStockThreshold,
      serialTracked: variant.serialTracked,
    })) ?? [];
    const ok = await onSave(product?.id ?? null, {
      name: text('name'), slug: product?.slug, category: text('category'), description: text('description'), imageUrl: images[0],
      imageUrls: images, mainImageIndex: 0, featured: form.get('featured') === 'on', active: form.get('active') === 'on', variants: [primaryVariant, ...remainingVariants],
    });
    if (ok) onCancel();
  };
  return (
    <form onSubmit={submit} data-reveal="down" className="motion-border-flow mt-6 rounded-3xl border bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Product workspace</p><h3 className="mt-1 text-xl font-black">{product ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}</h3><p className="mt-1 text-xs text-muted-foreground">Nội dung chi tiết sẽ hiển thị trực tiếp cho khách hàng.</p></div><Button type="button" variant="outline" size="sm" onClick={onCancel}>Đóng</Button></div>
      <section data-spotlight className="motion-lift mt-6 rounded-2xl border bg-slate-50/60 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="font-bold">Hình ảnh sản phẩm</h4><p className="mt-1 text-xs text-slate-500">Tối đa 9 ảnh. Kéo ảnh vào ô đầu tiên hoặc nhấn “Đặt làm ảnh chính”.</p></div><label htmlFor="product-image-files" className="motion-press inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-white px-3 text-xs font-semibold text-primary shadow-sm transition-colors hover:bg-blue-50"><ImagePlus className="size-4" /> {uploading ? 'Đang tải...' : 'Tải ảnh từ máy'}<input id="product-image-files" type="file" accept="image/*" multiple className="sr-only" disabled={uploading || images.length >= 9} onChange={uploadFiles} /></label></div><div className="motion-stagger mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">{Array.from({ length: 9 }, (_, index) => { const src = images[index]; return src ? <div key={`${src}-${index}`} draggable onDragStart={() => setDragging(index)} onDragEnd={() => setDragging(null)} onDragOver={(event: DragEvent<HTMLDivElement>) => event.preventDefault()} onDrop={(event: DragEvent<HTMLDivElement>) => { event.preventDefault(); if (dragging !== null) moveImage(dragging, index); setDragging(null); }} className={`motion-lift group relative aspect-square cursor-grab overflow-hidden rounded-xl border-2 bg-white transition-shadow ${index === 0 ? 'border-primary ring-2 ring-blue-100' : 'border-transparent shadow-sm'}`}><Image src={src} alt={`Ảnh sản phẩm ${index + 1}`} fill unoptimized className="object-contain p-1.5 transition-transform duration-300 group-hover:scale-105" /><div className="absolute inset-x-1 bottom-1 flex justify-center gap-1 opacity-0 transition group-hover:opacity-100"><button type="button" onClick={() => moveImage(index, 0)} className="motion-press rounded bg-blue-600 px-1.5 py-1 text-[9px] font-bold text-white">{index === 0 ? 'Ảnh chính' : 'Đặt chính'}</button><button type="button" onClick={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="motion-press rounded bg-rose-600 px-1.5 py-1 text-[9px] font-bold text-white">Xóa</button></div>{index === 0 && <span className="absolute left-1 top-1 rounded bg-primary px-1.5 py-0.5 text-[9px] font-bold text-white">MAIN</span>}</div> : <label key={index} htmlFor="product-image-files" className="motion-lift grid aspect-square cursor-pointer place-items-center rounded-xl border border-dashed bg-white text-slate-300 transition-colors hover:border-primary hover:text-primary"><ImagePlus className="size-5" /></label>; })}</div><div className="mt-4 flex gap-2"><Input value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="Hoặc dán URL/đường dẫn ảnh..." disabled={images.length >= 9} /><Button type="button" variant="outline" className="motion-press" onClick={addUrl} disabled={!imageUrl.trim() || images.length >= 9}>Thêm ảnh</Button></div>{galleryError && <p role="alert" className="motion-border-flow mt-2 rounded-lg bg-rose-50 p-2 text-xs font-medium text-rose-600">{galleryError}</p>}</section>
      <section className="mt-5">
        <h4 className="font-bold">Thông tin cơ bản</h4>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <FormField label="Tên sản phẩm">
            <Input aria-label="Tên sản phẩm" required name="name" defaultValue={product?.name} placeholder="Ví dụ: PlayStation 5 Slim" />
          </FormField>
          <FormField label="Danh mục">
            <Input aria-label="Danh mục" required name="category" defaultValue={product?.category} placeholder="Máy PlayStation" />
          </FormField>
          <FormField label="Mô tả sản phẩm" className="md:col-span-2">
            <Textarea aria-label="Mô tả sản phẩm" required name="description" rows={6} defaultValue={product?.description} placeholder="Mô tả thiết kế, tính năng, đối tượng sử dụng, chính sách đi kèm..." className="min-h-36 text-sm font-normal" />
          </FormField>
        </div>
      </section>
      <section className="mt-5 rounded-2xl border p-5">
        <h4 className="font-bold">Thông tin bán hàng</h4>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <FormField label="Mã SKU"><Input aria-label="Mã SKU" required name="sku" defaultValue={first?.sku} placeholder="PS5-SLIM-STD" /></FormField>
          <FormField label="Tên biến thể"><Input aria-label="Tên biến thể" required name="variantName" defaultValue={first?.name} placeholder="Standard • 1TB" /></FormField>
          <FormField label="Phiên bản"><Input aria-label="Phiên bản" name="edition" defaultValue={first?.edition || 'Standard'} placeholder="Standard" /></FormField>
          <FormField label="Khu vực"><Input aria-label="Khu vực" name="region" defaultValue={first?.region || 'Asia'} placeholder="Asia" /></FormField>
          <FormField label="Dung lượng"><Input aria-label="Dung lượng" name="storage" defaultValue={first?.storage || ''} placeholder="1TB" /></FormField>
          <FormField label="Giá bán lẻ"><Input aria-label="Giá bán lẻ" required name="price" type="number" min="0" defaultValue={first?.price} placeholder="13990000" /></FormField>
          <FormField label="Giá niêm yết"><Input aria-label="Giá niêm yết" name="compareAtPrice" type="number" min="0" defaultValue={first?.compareAtPrice || ''} placeholder="14990000" /></FormField>
          <FormField label="Hàng có sẵn"><Input aria-label="Hàng có sẵn" required name="stock" type="number" min="0" defaultValue={first?.available ?? 0} placeholder="Tồn kho có thể bán" /></FormField>
          <FormField label="Ngưỡng sắp hết"><Input aria-label="Ngưỡng sắp hết" required name="lowStockThreshold" type="number" min="0" defaultValue={first?.lowStockThreshold ?? 5} /></FormField>
        </div>
        <div className="mt-4 flex flex-wrap gap-5"><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={commerce?.active !== false} /> Đang bán</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={product?.featured} /> Sản phẩm nổi bật</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="serialTracked" defaultChecked={first?.serialTracked} /> Quản lý serial</label></div>
      </section>
      <div className="mt-5 flex justify-end gap-2"><Button type="button" variant="outline" onClick={onCancel}>Hủy</Button><Button type="submit">{product ? 'Lưu thay đổi' : 'Tạo sản phẩm'}</Button></div>
    </form>
  );
}

const campaignMeta: Record<MarketingCampaign['type'], { label: string; note: string; color: string }> = {
  PRODUCT_DISCOUNT: { label: 'Giảm giá sản phẩm', note: 'Áp dụng mức giảm cho sản phẩm được chọn', color: 'bg-blue-50 text-blue-700' },
  FLASH_SALE: { label: 'Flash Sale', note: 'Khuyến mãi giới hạn trong khung giờ', color: 'bg-rose-50 text-rose-700' },
  NEW_ARRIVAL: { label: 'Hàng mới về', note: 'Tăng nhận diện cho sản phẩm mới', color: 'bg-violet-50 text-violet-700' },
  VOUCHER: { label: 'Voucher', note: 'Mã ưu đãi dùng khi thanh toán', color: 'bg-amber-50 text-amber-700' },
};

function campaignOfferLabel(campaign: MarketingCampaign) {
  if (campaign.type === 'VOUCHER') return 'Mã ưu đãi';
  if (campaign.type === 'NEW_ARRIVAL') return campaign.badge || 'Sản phẩm mới';
  if (campaign.discountAmount && campaign.discountAmount > 0) {
    return money.format(campaign.discountAmount);
  }
  if (campaign.discountPercent !== null && campaign.discountPercent !== undefined) {
    return `${campaign.discountPercent}%`;
  }
  return 'Chưa đặt mức giảm';
}

function MarketingPanel({ token, products }: { token: string; products: Product[] }) {
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [campaignType, setCampaignType] = useState<MarketingCampaign['type']>('PRODUCT_DISCOUNT');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [timeDefaults] = useState(() => {
    const createdAt = Date.now();
    return {
      startsAt: new Date(createdAt + 3_600_000).toISOString().slice(0, 16),
      endsAt: new Date(createdAt + 7 * 86_400_000).toISOString().slice(0, 16),
      referenceTime: createdAt,
    };
  });

  useEffect(() => {
    let cancelled = false;
    void adminCommerceRequest<MarketingCampaign[]>('/admin/marketing/campaigns', token)
      .then((data) => { if (!cancelled) setCampaigns(data); })
      .catch((caught) => { if (!cancelled) setMessage(caught instanceof Error ? caught.message : 'Không thể tải chiến dịch'); });
    return () => { cancelled = true; };
  }, [token]);

  const saveCampaign = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const startValue = formText(form, 'startsAt');
    const endValue = formText(form, 'endsAt');
    const type = formText(form, 'type') as MarketingCampaign['type'];
    const productId = formText(form, 'productId');
    const payload = {
      name: formText(form, 'name'),
      type,
      productIds: productId ? [productId] : [],
      discountPercent: Number(formText(form, 'discountPercent') || 0),
      discountAmount: Number(formText(form, 'discountAmount') || 0),
      voucherCode: type === 'VOUCHER' ? formText(form, 'voucherCode').toUpperCase() : null,
      badge: formText(form, 'badge') || null,
      startsAt: new Date(startValue).toISOString(),
      endsAt: new Date(endValue).toISOString(),
      active: true,
    };
    setSaving(true);
    setMessage('');
    try {
      const created = await adminCommerceRequest<MarketingCampaign>('/admin/marketing/campaigns', token, { method: 'POST', body: JSON.stringify(payload) });
      setCampaigns((current) => [created, ...current]);
      setShowForm(false);
      setCampaignType('PRODUCT_DISCOUNT');
      event.currentTarget.reset();
      setMessage('Đã tạo chiến dịch mới.');
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'Không thể tạo chiến dịch');
    } finally { setSaving(false); }
  };

  const updateCampaign = async (campaign: MarketingCampaign, active: boolean) => {
    try {
      const updated = await adminCommerceRequest<MarketingCampaign>(`/admin/marketing/campaigns/${campaign.id}`, token, { method: 'PUT', body: JSON.stringify({ ...campaign, active }) });
      setCampaigns((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Không thể cập nhật chiến dịch'); }
  };

  const deleteCampaign = async (campaign: MarketingCampaign) => {
    if (!window.confirm(`Xóa chiến dịch “${campaign.name}”?`)) return;
    try {
      await adminCommerceRequest<void>(`/admin/marketing/campaigns/${campaign.id}`, token, { method: 'DELETE' });
      setCampaigns((current) => current.filter((item) => item.id !== campaign.id));
    } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Không thể xóa chiến dịch'); }
  };

  const activeCount = campaigns.filter((campaign) => campaign.active).length;
  return <section>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-muted-foreground">Công cụ tăng doanh số theo mô hình Seller Center</p><h2 className="mt-1 text-3xl font-black tracking-tight">Marketing</h2></div><Button onClick={() => setShowForm((current) => !current)}><Megaphone /> Tạo chiến dịch</Button></div>
    {message && <p className={`mt-5 rounded-xl border p-3 text-sm ${message.startsWith('Đã') ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}`}>{message}</p>}
    <div className="mt-6 grid gap-4 md:grid-cols-4">{(Object.entries(campaignMeta) as Array<[MarketingCampaign['type'], (typeof campaignMeta)[MarketingCampaign['type']]]>).map(([type, meta]) => <button key={type} type="button" onClick={() => { setCampaignType(type); setShowForm(true); }} className="tech-card rounded-2xl border bg-white p-5 text-left shadow-sm"><span className={`grid size-10 place-items-center rounded-xl ${meta.color}`}>{type === 'FLASH_SALE' ? <Timer className="size-5" /> : type === 'VOUCHER' ? <TicketPercent className="size-5" /> : type === 'NEW_ARRIVAL' ? <PackagePlus className="size-5" /> : <Percent className="size-5" />}</span><strong className="mt-4 block">{meta.label}</strong><p className="mt-2 text-xs leading-5 text-muted-foreground">{meta.note}</p></button>)}</div>
    {showForm && (
      <form onSubmit={saveCampaign} className="mt-6 rounded-3xl border bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div><h3 className="font-bold">Thiết lập khuyến mãi</h3><p className="mt-1 text-xs text-muted-foreground">Chọn hình thức, sản phẩm và thời gian áp dụng.</p></div>
          <Button type="button" size="sm" variant="outline" onClick={() => setShowForm(false)}>Đóng</Button>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <FormField label="Tên chiến dịch"><Input aria-label="Tên chiến dịch" required name="name" placeholder="Flash Sale cuối tuần" /></FormField>
          <FormField label="Hình thức">
            <select aria-label="Hình thức" name="type" required value={campaignType} onChange={(event) => setCampaignType(event.target.value as MarketingCampaign['type'])} className="h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal">{Object.entries(campaignMeta).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}</select>
          </FormField>
          <FormField label="Sản phẩm">
            <select aria-label="Sản phẩm áp dụng" name="productId" className="h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"><option value="">Toàn cửa hàng</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select>
          </FormField>
          <FormField label="Mức giảm (%)"><Input aria-label="Mức giảm phần trăm" required name="discountPercent" type="number" min="0" max="90" defaultValue="10" /></FormField>
          <FormField label="Số tiền giảm (₫)"><Input aria-label="Số tiền giảm" name="discountAmount" type="number" min="0" defaultValue="0" /></FormField>
          <FormField label="Mã voucher"><Input aria-label="Mã voucher" name="voucherCode" placeholder="PLAY10" /></FormField>
          <FormField label="Nhãn hiển thị"><Input aria-label="Nhãn hiển thị" name="badge" placeholder="FLASH SALE / HÀNG MỚI" /></FormField>
          <FormField label="Bắt đầu"><Input aria-label="Thời gian bắt đầu" required name="startsAt" type="datetime-local" defaultValue={timeDefaults.startsAt} /></FormField>
          <FormField label="Kết thúc"><Input aria-label="Thời gian kết thúc" required name="endsAt" type="datetime-local" defaultValue={timeDefaults.endsAt} /></FormField>
        </div>
        <div className="mt-5 flex justify-end"><Button disabled={saving} type="submit">{saving && <Loader2 className="animate-spin" />} Tạo và kích hoạt</Button></div>
      </form>
    )}
    <div className="mt-6 grid gap-4 sm:grid-cols-3"><Metric icon={Megaphone} label="Đang hoạt động" value={String(activeCount)} note={`${campaigns.length} chiến dịch đã tạo`} /><Metric icon={Timer} label="Flash Sale" value={String(campaigns.filter((item) => item.type === 'FLASH_SALE').length)} note="Chiến dịch giới hạn giờ" /><Metric icon={TicketPercent} label="Voucher" value={String(campaigns.filter((item) => item.type === 'VOUCHER').length)} note="Mã giảm giá đang quản lý" /></div>
    <div className="mt-6 overflow-x-auto rounded-3xl border bg-white shadow-sm"><table className="w-full min-w-[920px] text-left text-sm"><thead className="border-b bg-slate-50 text-xs text-slate-500"><tr><th className="p-4">Chiến dịch</th><th className="p-4">Hình thức</th><th className="p-4">Ưu đãi</th><th className="p-4">Thời gian</th><th className="p-4">Trạng thái</th><th className="p-4 text-right">Hành động</th></tr></thead><tbody>{campaigns.map((campaign) => { const running = campaign.active && new Date(campaign.startsAt).getTime() <= timeDefaults.referenceTime && new Date(campaign.endsAt).getTime() >= timeDefaults.referenceTime; return <tr key={campaign.id} className="border-b last:border-0"><td className="p-4"><strong>{campaign.name}</strong><p className="mt-1 font-mono text-[10px] text-slate-400">{campaign.id}</p>{campaign.badge && <Badge className="mt-2 bg-violet-50 text-violet-700">{campaign.badge}</Badge>}</td><td className="p-4"><Badge className={campaignMeta[campaign.type].color}>{campaignMeta[campaign.type].label}</Badge></td><td className="p-4"><strong>{campaignOfferLabel(campaign)}</strong>{campaign.voucherCode && <p className="mt-1 font-mono text-xs text-primary">{campaign.voucherCode}</p>}</td><td className="p-4 text-xs"><p>{new Date(campaign.startsAt).toLocaleString('vi-VN')}</p><p className="mt-1 text-slate-400">đến {new Date(campaign.endsAt).toLocaleString('vi-VN')}</p></td><td className="p-4"><Badge className={running ? 'bg-emerald-100 text-emerald-700' : campaign.active ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600'}>{running ? 'Đang chạy' : campaign.active ? 'Đã lên lịch' : 'Tạm dừng'}</Badge></td><td className="p-4 text-right"><Button size="sm" variant="outline" onClick={() => void updateCampaign(campaign, !campaign.active)}>{campaign.active ? 'Tạm dừng' : 'Kích hoạt'}</Button><Button size="icon-sm" variant="ghost" className="ml-1 text-rose-600" aria-label={`Xóa ${campaign.name}`} onClick={() => void deleteCampaign(campaign)}><Trash2 /></Button></td></tr>; })}</tbody></table>{!campaigns.length && <p className="py-12 text-center text-sm text-muted-foreground">Chưa có chiến dịch. Hãy tạo chương trình marketing đầu tiên.</p>}</div>
  </section>;
}

function AffiliatePanel({ token, products }: { token: string; products: Product[] }) {
  const [configs, setConfigs] = useState<AffiliateConfig[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    void adminCommerceRequest<AffiliateConfig[]>('/admin/affiliates', token)
      .then((data) => { if (!cancelled) setConfigs(data); })
      .catch((caught) => { if (!cancelled) setMessage(caught instanceof Error ? caught.message : 'Không thể tải liên kết'); });
    return () => { cancelled = true; };
  }, [token]);

  const createConfig = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const productId = formText(form, 'productId');
    const product = products.find((item) => item.id === productId);
    const payload = {
      productId,
      productName: product?.name ?? '',
      kocName: formText(form, 'kocName'),
      kocCode: formText(form, 'kocCode').toUpperCase(),
      commissionRate: Number(formText(form, 'commissionRate')),
      active: true,
    };
    setSaving(true);
    setMessage('');
    try {
      const created = await adminCommerceRequest<AffiliateConfig>('/admin/affiliates', token, { method: 'POST', body: JSON.stringify(payload) });
      setConfigs((current) => [created, ...current]);
      setShowForm(false);
      event.currentTarget.reset();
      setMessage('Đã tạo chính sách tiếp thị liên kết.');
    } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Không thể tạo liên kết'); }
    finally { setSaving(false); }
  };

  const toggleConfig = async (config: AffiliateConfig) => {
    try {
      const updated = await adminCommerceRequest<AffiliateConfig>(`/admin/affiliates/${config.id}`, token, { method: 'PUT', body: JSON.stringify({ ...config, active: !config.active }) });
      setConfigs((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Không thể cập nhật liên kết'); }
  };

  const deleteConfig = async (config: AffiliateConfig) => {
    if (!window.confirm(`Xóa chính sách của ${config.kocName}?`)) return;
    try {
      await adminCommerceRequest<void>(`/admin/affiliates/${config.id}`, token, { method: 'DELETE' });
      setConfigs((current) => current.filter((item) => item.id !== config.id));
    } catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Không thể xóa liên kết'); }
  };

  const active = configs.filter((config) => config.active);
  const estimated = configs.reduce((sum, config) => sum + (config.totalCommission ?? 0), 0);
  return <section>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-muted-foreground">Quản lý mức hoa hồng cho KOC và người chia sẻ</p><h2 className="mt-1 text-3xl font-black tracking-tight">Tiếp thị liên kết</h2></div><Button onClick={() => setShowForm((current) => !current)}><Link2 /> Tạo liên kết</Button></div>
    {message && <p className={`mt-5 rounded-xl border p-3 text-sm ${message.startsWith('Đã') ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}`}>{message}</p>}
    <div className="mt-6 grid gap-4 sm:grid-cols-3"><Metric icon={Users} label="Đối tác đang hoạt động" value={String(new Set(active.map((item) => item.kocCode)).size)} note={`${configs.length} cấu hình hoa hồng`} /><Metric icon={TrendingUp} label="Đơn từ liên kết" value={String(configs.reduce((sum, item) => sum + (item.totalOrders ?? 0), 0))} note="Số đơn đã ghi nhận" /><Metric icon={CircleDollarSign} label="Hoa hồng phát sinh" value={money.format(estimated)} note="Tổng chi phí affiliate" /></div>
    {showForm && (
      <form onSubmit={createConfig} className="mt-6 rounded-3xl border bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div><h3 className="font-bold">Cấu hình hoa hồng</h3><p className="mt-1 text-xs text-muted-foreground">Mỗi sản phẩm có thể có mức hoa hồng riêng cho từng KOC.</p></div>
          <Button type="button" size="sm" variant="outline" onClick={() => setShowForm(false)}>Đóng</Button>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <FormField label="Sản phẩm">
            <select aria-label="Sản phẩm tiếp thị liên kết" required name="productId" className="h-10 w-full rounded-lg border bg-white px-3 text-sm font-normal"><option value="">Chọn sản phẩm</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select>
          </FormField>
          <FormField label="Tên KOC/đối tác"><Input aria-label="Tên KOC hoặc đối tác" required name="kocName" placeholder="Nguyễn Creator" /></FormField>
          <FormField label="Mã giới thiệu"><Input aria-label="Mã giới thiệu" required name="kocCode" placeholder="NGUYENPS" /></FormField>
          <FormField label="Hoa hồng (%)"><Input aria-label="Phần trăm hoa hồng" required name="commissionRate" type="number" min="0.1" max="50" step="0.1" defaultValue="5" /></FormField>
        </div>
        <div className="mt-5 flex justify-end"><Button disabled={saving} type="submit">{saving && <Loader2 className="animate-spin" />} Lưu chính sách</Button></div>
      </form>
    )}
    <div className="mt-6 overflow-x-auto rounded-3xl border bg-white shadow-sm"><table className="w-full min-w-[980px] text-left text-sm"><thead className="border-b bg-slate-50 text-xs text-slate-500"><tr><th className="p-4">KOC / Mã</th><th className="p-4">Sản phẩm</th><th className="p-4">Hoa hồng</th><th className="p-4">Lượt nhấp</th><th className="p-4">Đơn hàng</th><th className="p-4">Trạng thái</th><th className="p-4 text-right">Hành động</th></tr></thead><tbody>{configs.map((config) => <tr key={config.id} className="border-b last:border-0"><td className="p-4"><strong>{config.kocName}</strong><p className="mt-1 font-mono text-xs text-primary">{config.kocCode}</p></td><td className="p-4"><strong>{config.productName}</strong><p className="mt-1 font-mono text-[10px] text-slate-400">{config.productId}</p></td><td className="p-4"><strong className="text-primary">{config.commissionRate}%</strong><p className="mt-1 text-xs text-slate-500">Hiển thị tại nút chia sẻ</p></td><td className="p-4">{config.totalClicks ?? 0}</td><td className="p-4">{config.totalOrders ?? 0}</td><td className="p-4"><Badge className={config.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}>{config.active ? 'Đang bật' : 'Tạm dừng'}</Badge></td><td className="p-4 text-right"><Button size="sm" variant="outline" onClick={() => void toggleConfig(config)}>{config.active ? 'Tạm dừng' : 'Kích hoạt'}</Button><Button size="icon-sm" variant="ghost" className="ml-1 text-rose-600" aria-label={`Xóa liên kết ${config.kocCode}`} onClick={() => void deleteConfig(config)}><Trash2 /></Button></td></tr>)}</tbody></table>{!configs.length && <p className="py-12 text-center text-sm text-muted-foreground">Chưa có cấu hình affiliate. Hãy tạo mức hoa hồng đầu tiên.</p>}</div>
  </section>;
}

function SerialPanel({
  serials,
  products,
  onAdd,
}: {
  serials: SerialNumber[];
  products: Product[];
  onAdd: (sku: string, values: string[]) => void;
}) {
  const tracked = products
    .flatMap((product) => product.variants)
    .filter((variant) => variant.serialTracked);
  const [sku, setSku] = useState(tracked[0]?.sku ?? '');
  const [values, setValues] = useState('');
  return (
    <section>
      <p className="text-sm text-muted-foreground">
        Theo dõi vòng đời thiết bị và thời hạn bảo hành
      </p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">
        Serial & bảo hành
      </h2>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const lines = values
            .split(/\r?\n|,/)
            .map((value) => value.trim())
            .filter(Boolean);
          if (sku && lines.length) {
            onAdd(sku, lines);
            setValues('');
          }
        }}
        className="mt-6 grid gap-3 rounded-3xl border bg-white p-5 shadow-sm md:grid-cols-[1fr_1.5fr_auto]"
      >
        <select
          value={sku}
          onChange={(event) => setSku(event.target.value)}
          className="h-10 rounded-lg border bg-white px-3 text-sm"
        >
          {tracked.map((variant) => (
            <option key={variant.id} value={variant.sku}>
              {variant.sku}
            </option>
          ))}
        </select>
        <Input
          value={values}
          onChange={(event) => setValues(event.target.value)}
          placeholder="Nhập serial, phân cách bằng dấu phẩy"
        />
        <Button type="submit">
          <Barcode /> Ghi nhận serial
        </Button>
      </form>
      <div className="mt-6 rounded-3xl border bg-white p-6 shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Serial</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Kho</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Đơn hàng</TableHead>
              <TableHead>Bảo hành đến</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {serials.slice(0, 40).map((serial) => (
              <TableRow key={serial.id}>
                <TableCell className="font-mono text-xs font-semibold">
                  {serial.serialNumber}
                </TableCell>
                <TableCell>{serial.sku}</TableCell>
                <TableCell>{serial.warehouseCode}</TableCell>
                <TableCell>
                  <Badge
                    className={
                      serial.status === 'AVAILABLE'
                        ? 'bg-emerald-100 text-emerald-700'
                        : serial.status === 'SOLD'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-amber-100 text-amber-700'
                    }
                  >
                    {serial.status}
                  </Badge>
                </TableCell>
                <TableCell>{serial.orderCode || '—'}</TableCell>
                <TableCell>
                  {serial.warrantyUntil
                    ? new Date(serial.warrantyUntil).toLocaleDateString('vi-VN')
                    : '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

function ProcurementPanel({
  suppliers,
  products,
  orders,
  onReceive,
  onCreate,
}: {
  suppliers: Supplier[];
  products: Product[];
  orders: PurchaseOrder[];
  onReceive: (order: PurchaseOrder) => void;
  onCreate: (event: SyntheticEvent<HTMLFormElement>) => void;
}) {
  const variants = products.flatMap((product) => product.variants);
  return (
    <section>
      <p className="text-sm text-muted-foreground">
        Nhà cung cấp, phiếu đặt và tiếp nhận hàng
      </p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">
        Quản lý nhập hàng
      </h2>
      <form
        onSubmit={onCreate}
        className="mt-6 grid gap-3 rounded-3xl border bg-white p-5 shadow-sm sm:grid-cols-2 xl:grid-cols-6"
      >
        <select
          required
          name="supplierId"
          className="h-10 rounded-lg border bg-white px-3 text-sm xl:col-span-2"
        >
          {suppliers.map((supplier) => (
            <option value={supplier.id} key={supplier.id}>
              {supplier.name}
            </option>
          ))}
        </select>
        <select
          required
          name="sku"
          className="h-10 rounded-lg border bg-white px-3 text-sm xl:col-span-2"
        >
          {variants.map((variant) => (
            <option value={variant.sku} key={variant.id}>
              {variant.sku}
            </option>
          ))}
        </select>
        <Input
          required
          name="quantity"
          type="number"
          min="1"
          placeholder="Số lượng"
        />
        <Input
          required
          name="unitCost"
          type="number"
          min="0"
          placeholder="Giá nhập"
        />
        <Input name="expectedAt" type="date" className="xl:col-span-2" />
        <Input
          name="note"
          placeholder="Ghi chú phiếu nhập"
          className="sm:col-span-2 xl:col-span-3"
        />
        <Button type="submit" className="sm:col-span-2 xl:col-span-1">
          <PackagePlus /> Tạo phiếu
        </Button>
      </form>
      <div className="mt-7 grid gap-5 lg:grid-cols-[.65fr_1.35fr]">
        <div className="rounded-3xl border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">Nhà cung cấp</h3>
            <Building2 className="size-5 text-primary" />
          </div>
          <div className="mt-4 space-y-3">
            {suppliers.map((supplier) => (
              <article
                key={supplier.id}
                className="rounded-2xl bg-muted/55 p-4"
              >
                <div className="flex items-center justify-between">
                  <strong>{supplier.name}</strong>
                  <Badge variant="outline">{supplier.code}</Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {supplier.contactName} • {supplier.phone}
                </p>
              </article>
            ))}
          </div>
        </div>
        <div className="rounded-3xl border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">Phiếu nhập hàng</h3>
            <PackagePlus className="size-5 text-primary" />
          </div>
          <div className="mt-4 space-y-4">
            {orders.map((order) => {
              const received = order.items.reduce(
                (sum, item) => sum + item.receivedQuantity,
                0,
              );
              const total = order.items.reduce(
                (sum, item) => sum + item.quantity,
                0,
              );
              return (
                <article key={order.id} className="rounded-2xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <strong>{order.code}</strong>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {order.supplierName} • {order.items.length} SKU
                      </p>
                    </div>
                    <Badge
                      className={
                        order.status === 'RECEIVED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                      }
                    >
                      {order.status}
                    </Badge>
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary"
                      style={{
                        width: `${total ? (received / total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span>
                      Đã nhận {received}/{total}
                    </span>
                    <strong>{money.format(order.totalCost)}</strong>
                  </div>
                  {order.status !== 'RECEIVED' && (
                    <Button
                      size="sm"
                      className="mt-4"
                      onClick={() => onReceive(order)}
                    >
                      <PackageCheck /> Nhận toàn bộ còn lại
                    </Button>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function AdminChatPanel({
  chats,
  onReply,
  onRead,
  onToggleStatus,
}: {
  chats: ChatConversation[];
  onReply: (conversation: ChatConversation, message: string) => Promise<boolean>;
  onRead: (conversation: ChatConversation) => void;
  onToggleStatus: (conversation: ChatConversation) => void;
}) {
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD' | 'OPEN'>('ALL');
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLocaleLowerCase('vi-VN');
  const filtered = chats.filter((item) => {
    const matchesFilter = filter === 'ALL' || (filter === 'UNREAD' ? item.unreadForAdmin > 0 : item.status === 'OPEN');
    const matchesQuery = !keyword || [item.customerName, item.customerEmail, item.productName, item.messages.at(-1)?.body]
      .filter(Boolean).some((value) => value?.toLocaleLowerCase('vi-VN').includes(keyword));
    return matchesFilter && matchesQuery;
  });
  const active = chats.find((item) => item.id === selectedId) ?? filtered[0];
  const unread = chats.reduce((total, item) => total + item.unreadForAdmin, 0);

  const choose = (conversation: ChatConversation) => {
    setSelectedId(conversation.id);
    setDraft('');
    onRead(conversation);
  };

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!active || !draft.trim()) return;
    setBusy(true);
    const ok = await onReply(active, draft.trim());
    setBusy(false);
    if (ok) setDraft('');
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Hộp thư cửa hàng</p><h2 className="mt-1 text-2xl font-black tracking-tight">Tin nhắn khách hàng</h2><p className="mt-1 text-sm text-muted-foreground">Tư vấn trực tiếp và xem sản phẩm khách đang quan tâm.</p></div>
        <div className="flex gap-2">{([['ALL', `Tất cả (${chats.length})`], ['UNREAD', `Chưa đọc (${unread})`], ['OPEN', 'Đang mở']] as const).map(([value, label]) => <Button key={value} type="button" size="sm" variant={filter === value ? 'default' : 'outline'} onClick={() => setFilter(value)}>{label}</Button>)}</div>
      </div>
      <div className="mt-6 grid min-h-[620px] overflow-hidden rounded-3xl border bg-white lg:grid-cols-[330px_1fr]">
        <aside className="border-b lg:border-b-0 lg:border-r">
          <div className="border-b p-4"><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm tên, email, sản phẩm..." aria-label="Tìm hội thoại" /></div>
          <div className="max-h-[560px] overflow-y-auto p-2">
            {filtered.length ? filtered.map((conversation) => {
              const last = conversation.messages.at(-1);
              return <button key={conversation.id} type="button" onClick={() => choose(conversation)} className={`mb-1 flex w-full gap-3 rounded-2xl p-3 text-left transition ${active?.id === conversation.id ? 'bg-blue-50 ring-1 ring-primary/20' : 'hover:bg-slate-50'}`}><span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#07132f] text-sm font-bold text-white">{conversation.customerName?.slice(0, 1).toUpperCase() || 'K'}</span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><strong className="truncate text-sm">{conversation.customerName}</strong><span className="shrink-0 text-[10px] text-muted-foreground">{new Date(conversation.lastMessageAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span></span><span className="mt-0.5 block truncate text-xs text-primary">{conversation.productName || 'Tư vấn chung'}</span><span className="mt-1 flex items-center gap-2"><span className="block flex-1 truncate text-xs text-muted-foreground">{last?.body}</span>{conversation.unreadForAdmin > 0 && <span className="grid size-5 place-items-center rounded-full bg-rose-500 text-[10px] font-bold text-white">{conversation.unreadForAdmin}</span>}</span></span></button>;
            }) : <div className="p-8 text-center"><MessagesSquare className="mx-auto size-8 text-muted-foreground/40" /><p className="mt-3 text-sm text-muted-foreground">Không có hội thoại phù hợp.</p></div>}
          </div>
        </aside>
        {active ? <div className="flex min-h-[620px] flex-col">
          <header className="flex flex-wrap items-center gap-3 border-b px-5 py-4"><span className="grid size-10 place-items-center rounded-full bg-[#07132f] font-bold text-white">{active.customerName?.slice(0, 1).toUpperCase()}</span><div className="min-w-0 flex-1"><strong className="block">{active.customerName}</strong><p className="truncate text-xs text-muted-foreground">{active.customerEmail}</p></div><Badge className={active.status === 'OPEN' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}>{active.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}</Badge><Button type="button" size="sm" variant="outline" onClick={() => onToggleStatus(active)}>{active.status === 'OPEN' ? 'Đóng hội thoại' : 'Mở lại'}</Button></header>
          {active.productName && <div className="flex items-center justify-between gap-3 border-b bg-blue-50 px-5 py-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-primary">Khách đang hỏi về</p><strong className="text-sm">{active.productName}</strong></div>{active.productSlug && <a href={`/products/${active.productSlug}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-primary">Mở sản phẩm ↗</a>}</div>}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-5">{active.messages.map((message) => <div key={message.id} className={`flex ${message.senderRole === 'ADMIN' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm ${message.senderRole === 'ADMIN' ? 'rounded-br-md bg-primary text-white' : 'rounded-bl-md border bg-white'}`}><p className="leading-6">{message.body}</p><p className={`mt-1 text-[10px] ${message.senderRole === 'ADMIN' ? 'text-blue-100' : 'text-muted-foreground'}`}>{message.senderName} · {new Date(message.createdAt).toLocaleString('vi-VN')}</p></div></div>)}</div>
          <form onSubmit={submit} className="border-t bg-white p-4"><div className="flex items-end gap-3"><Textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} maxLength={2000} placeholder="Nhập phản hồi cho khách hàng..." className="min-h-12 resize-none" /><Button type="submit" disabled={busy || !draft.trim()}>{busy ? <Loader2 className="animate-spin" /> : <MessageSquareText />} Gửi</Button></div><p className="mt-2 text-[11px] text-muted-foreground">Phản hồi sẽ xuất hiện ngay trong khung chat của khách hàng.</p></form>
        </div> : <div className="grid min-h-[620px] place-items-center p-8 text-center"><div><MessagesSquare className="mx-auto size-12 text-muted-foreground/30" /><h3 className="mt-4 font-bold">Chưa có tin nhắn</h3><p className="mt-1 text-sm text-muted-foreground">Hội thoại mới từ khách hàng sẽ hiển thị tại đây.</p></div></div>}
      </div>
    </section>
  );
}

function ReviewsPanel({ reviews, onReply }: { reviews: AdminReview[]; onReply: (review: AdminReview, reply: string) => Promise<boolean> }) {
  const groups = Object.entries(
    reviews.reduce<Record<string, AdminReview[]>>((result, review) => {
      const key = review.sku || 'CHUA-XAC-DINH-SKU';
      result[key] = [...(result[key] ?? []), review];
      return result;
    }, {}),
  );

  return (
    <section>
      <p className="text-sm text-muted-foreground">Phản hồi từ các đơn đã giao, phân theo từng mã hàng</p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">Đánh giá sản phẩm</h2>
      <div className="mt-7 grid gap-5 xl:grid-cols-2">
        {groups.length ? groups.map(([sku, items]) => {
          const average = items.reduce((sum, item) => sum + item.rating, 0) / items.length;
          return (
            <article key={sku} className="overflow-hidden rounded-3xl border bg-white shadow-sm">
              <div className="flex items-start justify-between gap-4 border-b bg-muted/30 p-5">
                <div>
                  <Badge variant="outline">SKU {sku}</Badge>
                  <h3 className="mt-2 font-bold">{items[0]?.productName}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{items.length} đánh giá đã ghi nhận</p>
                </div>
                <div className="rounded-2xl bg-amber-50 px-4 py-3 text-center text-amber-600">
                  <strong className="text-xl">{average.toFixed(1)}</strong>
                  <p className="mt-0.5 flex items-center gap-1 text-xs"><Star className="size-3.5 fill-current" /> / 5</p>
                </div>
              </div>
              <div className="max-h-[420px] divide-y overflow-y-auto">
                {items.map((review) => (
                  <div key={review.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <strong className="text-sm">{review.customerName}</strong>
                        <p className="mt-1 text-xs text-muted-foreground">{review.orderCode ? `Đơn ${review.orderCode}` : review.email}</p>
                      </div>
                      <span className="flex text-amber-500" aria-label={`${review.rating} sao`}>
                        {Array.from({ length: review.rating }).map((_, index) => <Star key={index} className="size-4 fill-current" />)}
                      </span>
                    </div>
                    <h4 className="mt-3 text-sm font-semibold">{review.title}</h4>
                    <p className="mt-1 text-sm text-muted-foreground">{review.comment}</p>
                    <p className="mt-3 text-[11px] text-muted-foreground">{new Date(review.createdAt).toLocaleString('vi-VN')} {review.verifiedPurchase && '• Đã mua hàng'}</p>
                    <ReviewReply review={review} onReply={onReply} />
                  </div>
                ))}
              </div>
            </article>
          );
        }) : (
          <div className="rounded-3xl border border-dashed bg-white p-12 text-center text-sm text-muted-foreground xl:col-span-2">
            Chưa có đánh giá sản phẩm nào.
          </div>
        )}
      </div>
    </section>
  );
}

function ReviewReply({ review, onReply }: { review: AdminReview; onReply: (review: AdminReview, reply: string) => Promise<boolean> }) {
  const [editing, setEditing] = useState(!review.shopReply);
  const [reply, setReply] = useState(review.shopReply ?? '');
  const [busy, setBusy] = useState(false);
  if (!editing && review.shopReply) return (
    <div className="mt-4 rounded-xl border-l-4 border-primary bg-blue-50 p-4 text-sm"><div className="flex items-center justify-between gap-3"><strong className="text-primary">Phản hồi của shop</strong><button type="button" onClick={() => setEditing(true)} className="text-xs font-semibold text-primary">Chỉnh sửa</button></div><p className="mt-2 text-muted-foreground">{review.shopReply}</p><p className="mt-2 text-[11px] text-muted-foreground">{review.shopRepliedBy || 'PlayStation System'} {review.shopRepliedAt && `• ${new Date(review.shopRepliedAt).toLocaleString('vi-VN')}`}</p></div>
  );
  return (
    <form className="mt-4" onSubmit={async (event) => { event.preventDefault(); if (!reply.trim()) return; setBusy(true); const ok = await onReply(review, reply.trim()); setBusy(false); if (ok) setEditing(false); }}>
      <textarea value={reply} onChange={(event) => setReply(event.target.value)} rows={3} maxLength={1000} placeholder="Nhập phản hồi công khai của shop..." className="w-full rounded-xl border px-3 py-2 text-sm" />
      <div className="mt-2 flex justify-end gap-2">{review.shopReply && <Button type="button" size="sm" variant="outline" onClick={() => { setReply(review.shopReply ?? ''); setEditing(false); }}>Hủy</Button>}<Button type="submit" size="sm" disabled={busy || !reply.trim()}>{busy ? 'Đang lưu...' : review.shopReply ? 'Cập nhật phản hồi' : 'Trả lời đánh giá'}</Button></div>
    </form>
  );
}

function CustomerCarePanel({
  customers,
  claims,
  tickets,
  onAdvanceClaim,
  onAdvanceTicket,
}: {
  customers: CustomerProfile[];
  claims: WarrantyClaim[];
  tickets: SupportTicket[];
  onAdvanceClaim: (claim: WarrantyClaim) => void;
  onAdvanceTicket: (ticket: SupportTicket) => void;
}) {
  const [section, setSection] = useState<'customers' | 'warranty' | 'support'>(
    'customers',
  );
  const openClaims = claims.filter(
    (claim) => !['COMPLETED', 'REJECTED'].includes(claim.status),
  ).length;
  const openTickets = tickets.filter(
    (ticket) => !['RESOLVED', 'CLOSED'].includes(ticket.status),
  ).length;
  return (
    <section>
      <p className="text-sm text-muted-foreground">
        Hồ sơ thành viên, hậu mãi và yêu cầu hỗ trợ
      </p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">
        Trung tâm chăm sóc khách hàng
      </h2>
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <Metric
          icon={Users}
          label="Khách hàng thành viên"
          value={String(customers.length)}
          note={`${customers.filter((customer) => ['GOLD', 'PLATINUM'].includes(customer.customerTier)).length} thành viên hạng cao`}
        />
        <Metric
          icon={ShieldCheck}
          label="Bảo hành đang xử lý"
          value={String(openClaims)}
          note={`${claims.length} yêu cầu trong hệ thống`}
          danger={openClaims > 0}
        />
        <Metric
          icon={Headphones}
          label="Phiếu hỗ trợ mở"
          value={String(openTickets)}
          note={`${tickets.length} cuộc hội thoại`}
          danger={openTickets > 0}
        />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          variant={section === 'customers' ? 'default' : 'outline'}
          onClick={() => setSection('customers')}
        >
          <Users /> Khách hàng
        </Button>
        <Button
          variant={section === 'warranty' ? 'default' : 'outline'}
          onClick={() => setSection('warranty')}
        >
          <ShieldCheck /> Bảo hành
        </Button>
        <Button
          variant={section === 'support' ? 'default' : 'outline'}
          onClick={() => setSection('support')}
        >
          <Headphones /> Hỗ trợ
        </Button>
      </div>
      {section === 'customers' && (
        <div className="mt-5 rounded-3xl border bg-white p-6 shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Liên hệ</TableHead>
                <TableHead>Hạng</TableHead>
                <TableHead>Điểm thưởng</TableHead>
                <TableHead>Tham gia</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell>
                    <strong className="block">{customer.fullName}</strong>
                    <small className="text-muted-foreground">
                      {customer.email}
                    </small>
                  </TableCell>
                  <TableCell>{customer.phone || '—'}</TableCell>
                  <TableCell>
                    <Badge className="bg-blue-100 text-blue-700">
                      {customer.customerTier}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-bold">
                    {customer.loyaltyPoints.toLocaleString('vi-VN')}
                  </TableCell>
                  <TableCell>
                    {new Date(customer.createdAt).toLocaleDateString('vi-VN')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {section === 'warranty' && (
        <div className="mt-5 space-y-4">
          {claims.map((claim) => (
            <article
              key={claim.id}
              className="rounded-3xl border bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{claim.code}</strong>
                    <Badge className="bg-amber-100 text-amber-700">
                      {claim.status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm font-medium">
                    {claim.customerName} · {claim.phone}
                  </p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    {claim.serialNumber} · {claim.orderCode}
                  </p>
                </div>
                {!['COMPLETED', 'REJECTED'].includes(claim.status) && (
                  <Button size="sm" onClick={() => onAdvanceClaim(claim)}>
                    Chuyển bước xử lý
                  </Button>
                )}
              </div>
              <p className="mt-4 rounded-xl bg-muted/60 p-3 text-sm">
                {claim.issueDescription}
              </p>
              {claim.technicianNote && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Kỹ thuật: {claim.technicianNote}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
      {section === 'support' && (
        <div className="mt-5 space-y-4">
          {tickets.map((ticket) => (
            <article
              key={ticket.id}
              className="rounded-3xl border bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{ticket.code}</strong>
                    <Badge variant="outline">{ticket.category}</Badge>
                    <Badge
                      className={
                        ticket.priority === 'URGENT' ||
                        ticket.priority === 'HIGH'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-blue-100 text-blue-700'
                      }
                    >
                      {ticket.priority}
                    </Badge>
                  </div>
                  <h3 className="mt-3 font-bold">{ticket.subject}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ticket.email} · {ticket.phone}
                  </p>
                </div>
                <div className="text-right">
                  <Badge className="bg-violet-100 text-violet-700">
                    {ticket.status}
                  </Badge>
                  {!['CLOSED'].includes(ticket.status) && (
                    <Button
                      size="sm"
                      className="ml-2"
                      onClick={() => onAdvanceTicket(ticket)}
                    >
                      Cập nhật trạng thái
                    </Button>
                  )}
                </div>
              </div>
              <p className="mt-4 rounded-xl bg-muted/60 p-3 text-sm">
                {ticket.message}
              </p>
              {ticket.assignedTo && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Phụ trách: {ticket.assignedTo}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
