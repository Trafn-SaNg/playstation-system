'use client';

import { type SyntheticEvent, useEffect, useState } from 'react';
import Link from '@/components/app-link';
import { CartesianGrid, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  Barcode,
  Boxes,
  Building2,
  CircleDollarSign,
  ClipboardList,
  Gamepad2,
  Headphones,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquareText,
  MessagesSquare,
  Pencil,
  PackageCheck,
  PackagePlus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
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
  | 'inventory'
  | 'serials'
  | 'procurement'
  | 'chats'
  | 'reviews'
  | 'customer-care';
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
      api.adminProducts(accessToken),
      api.serials(accessToken),
      api.suppliers(accessToken),
      api.purchaseOrders(accessToken),
      api.customers(accessToken),
      api.warrantyClaims(accessToken),
      api.supportTickets(accessToken),
      api.adminReviews(accessToken),
      api.adminChats(accessToken),
      api.analytics(accessToken, 30),
    ]);
    const [inventoryResult, orderResult, productResult, serialResult, supplierResult,
      purchaseResult, customerResult, claimResult, ticketResult, reviewResult,
      chatResult, analyticsResult] = results;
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

  const addStock = async (item: InventoryItem) => {
    if (demoMode) {
      setInventory((current) =>
        current.map((row) =>
          row.id === item.id
            ? {
                ...row,
                quantityOnHand: row.quantityOnHand + 5,
                quantityAvailable: row.quantityAvailable + 5,
                lowStock: false,
              }
            : row,
        ),
      );
      return;
    }
    try {
      await api.adjustInventory(token, {
        sku: item.sku,
        warehouseCode: item.warehouseCode,
        quantityChange: 5,
        note: 'Nhập bổ sung nhanh từ dashboard',
      });
      setInventory(await api.inventory(token));
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Không thể cập nhật kho',
      );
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
      <main className="grid min-h-screen place-items-center bg-[#f4f7fb]">
        <div className="text-center">
          <Loader2 className="mx-auto size-8 animate-spin text-primary" />
          <p className="mt-3 text-sm text-muted-foreground">
            Đang xác thực quyền quản trị...
          </p>
        </div>
      </main>
    );

  if (!token && !demoMode)
    return (
      <main className="grid min-h-screen place-items-center bg-[#07132f] px-5 text-white">
        <div className="max-w-md text-center">
          <Loader2 className="mx-auto size-9 animate-spin text-blue-400" />
          <h1 className="mt-5 text-2xl font-black">Đang chuyển đến cổng đăng nhập chung</h1>
          <p className="mt-2 text-sm text-blue-100/70">Khách hàng và quản trị viên sử dụng cùng một trang đăng nhập.</p>
          <Link href="/account" className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold">Đến trang đăng nhập</Link>
        </div>
      </main>
    );

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-[#12213d] lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="tech-sidebar hidden min-h-screen flex-col bg-[#07132f] p-5 text-white lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-2">
          <span className="grid size-9 place-items-center rounded-xl bg-blue-600">
            <Gamepad2 className="size-5" />
          </span>
          <span className="font-extrabold tracking-tight">PLAYSTATION SYSTEM</span>
        </Link>
        <p className="mt-8 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-300/60">
          Quản lý hệ thống
        </p>
        <nav className="mt-3 space-y-1">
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
        <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm font-semibold">{adminName}</p>
          <p className="mt-1 text-xs text-blue-200/60">Administrator</p>
          <button
            onClick={() => {
              clearAuthSession();
              setToken('');
              setDemoMode(false);
              window.location.assign('/account');
            }}
            className="mt-4 flex items-center gap-2 text-xs text-blue-100/70 hover:text-white"
          >
            <LogOut className="size-3.5" /> Đăng xuất
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="tech-header border-b bg-white">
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
                className="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm"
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
          <div className="flex gap-2 overflow-x-auto px-5 pb-3 lg:hidden">
            {(
              [
                ['dashboard', 'Tổng quan'],
                ['orders', 'Đơn hàng'],
                ['products', 'Sản phẩm'],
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
              className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
            >
              {error}
            </p>
          )}
          <div key={page} className="admin-panel-enter">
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
            <ProductsPanel products={products} onSave={saveProduct} onArchive={archiveProduct} />
          )}
          {page === 'inventory' && (
            <InventoryPanel inventory={inventory} onAddStock={addStock} />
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
      onClick={onClick}
      data-active={active}
      className={`tech-admin-nav flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${active ? 'bg-blue-600 font-semibold text-white shadow-[0_10px_30px_rgba(37,99,235,.22)]' : 'text-blue-100/65 hover:bg-white/5 hover:text-white'}`}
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
        <div className="flex rounded-xl border bg-white p-1 shadow-sm">
          {([1, 7, 30, 60] as const).map((value) => (
            <button key={value} type="button" onClick={() => onDaysChange(value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${days === value ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'}`}>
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
        <section className="rounded-3xl border bg-white p-6 shadow-sm">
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
        <section className="rounded-3xl border bg-white p-6 shadow-sm">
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
                <div key={item.category} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2"><i className="size-2.5 rounded-full" style={{ backgroundColor: pieColors[index % pieColors.length] }} />{item.category}</span>
                  <strong>{item.units} SP</strong>
                </div>
              ))}
            </div>
          </> : <div className="mt-6 rounded-xl bg-muted p-6 text-center text-sm text-muted-foreground">Chưa có doanh số trong kỳ.</div>}
        </section>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="rounded-3xl border bg-white p-6 shadow-sm">
          <h3 className="font-bold">SKU bán chạy nhất</h3>
          <p className="mt-1 text-xs text-muted-foreground">Xếp theo số lượng sản phẩm đã giao</p>
          <div className="mt-4 space-y-3">
            {analytics.topSkus.length ? analytics.topSkus.slice(0, 6).map((item, index) => (
              <div key={item.sku} className="grid grid-cols-[32px_1fr_auto] items-center gap-3 rounded-xl border p-3">
                <span className="grid size-8 place-items-center rounded-lg bg-blue-50 text-xs font-black text-primary">#{index + 1}</span>
                <div><strong className="block text-sm">{item.productName}</strong><span className="text-xs text-muted-foreground">{item.sku}</span></div>
                <div className="text-right"><strong className="block text-sm">{item.units} SP</strong><span className="text-xs text-primary">{money.format(item.revenue)}</span></div>
              </div>
            )) : <p className="rounded-xl bg-muted p-5 text-center text-sm text-muted-foreground">Chưa có SKU phát sinh doanh số.</p>}
          </div>
        </section>
        <section className="rounded-3xl border bg-white p-6 shadow-sm">
          <h3 className="font-bold">Vận hành cần chú ý</h3>
          <p className="mt-1 text-xs text-muted-foreground">Đơn mới và cảnh báo tồn kho</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-amber-50 p-4"><span className="text-xs text-amber-700">Chờ xác nhận</span><strong className="mt-2 block text-3xl">{dashboard.pendingOrders}</strong></div>
            <div className="rounded-2xl bg-rose-50 p-4"><span className="text-xs text-rose-700">SKU sắp hết</span><strong className="mt-2 block text-3xl">{inventory.filter((item) => item.lowStock).length}</strong></div>
          </div>
          <h4 className="mt-5 text-sm font-semibold">Đơn mới nhất</h4>
          <div className="mt-2 space-y-2">{orders.slice(0, 4).map((order) => <div key={order.id} className="flex items-center justify-between rounded-xl border p-3 text-xs"><span><strong>{order.code}</strong><span className="ml-2 text-muted-foreground">{order.items.reduce((sum, item) => sum + item.quantity, 0)} SP</span></span><StatusBadge status={order.status} /></div>)}</div>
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
    <div className="rounded-3xl border bg-white p-5 shadow-sm">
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
    <section>
      <p className="text-sm text-muted-foreground">Tiếp nhận, xem chi tiết và điều phối đơn hàng</p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">Quản lý đơn hàng</h2>
      <div className="mt-6 grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-[1fr_230px]">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm mã đơn, khách hàng, SKU hoặc sản phẩm..." />
        <select value={status} onChange={(event) => setStatus(event.target.value as 'ALL' | OrderStatus)} className="h-10 rounded-lg border bg-white px-3 text-sm">
          <option value="ALL">Tất cả trạng thái ({orders.length})</option>
          {Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div className="mt-5 space-y-4">
        {filtered.map((order) => (
          <article key={order.id} className="overflow-hidden rounded-3xl border bg-white shadow-sm">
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

function InventoryPanel({
  inventory,
  onAddStock,
}: {
  inventory: InventoryItem[];
  onAddStock: (item: InventoryItem) => void;
}) {
  return (
    <section>
      <p className="text-sm text-muted-foreground">
        Theo dõi số lượng thực tế, đang giữ và có thể bán
      </p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">
        Quản lý tồn kho
      </h2>
      <div className="mt-7 rounded-3xl border bg-white p-6 shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU / Biến thể</TableHead>
              <TableHead>Kho</TableHead>
              <TableHead>Thực tế</TableHead>
              <TableHead>Đang giữ</TableHead>
              <TableHead>Có thể bán</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Nhập nhanh</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {inventory.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="block font-semibold">{item.sku}</span>
                  <small className="text-muted-foreground">
                    {item.variantName}
                  </small>
                </TableCell>
                <TableCell>{item.warehouseCode}</TableCell>
                <TableCell>{item.quantityOnHand}</TableCell>
                <TableCell>{item.quantityReserved}</TableCell>
                <TableCell className="font-bold">
                  {item.quantityAvailable}
                </TableCell>
                <TableCell>
                  {item.lowStock ? (
                    <Badge className="bg-amber-100 text-amber-700">
                      <AlertTriangle /> Sắp hết
                    </Badge>
                  ) : (
                    <Badge className="bg-emerald-100 text-emerald-700">
                      <PackageCheck /> An toàn
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onAddStock(item)}
                  >
                    +5 sản phẩm
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

function ProductsPanel({
  products,
  onSave,
  onArchive,
}: {
  products: Product[];
  onSave: (id: string | null, payload: unknown) => Promise<boolean>;
  onArchive: (product: Product) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const categories = Array.from(new Set(products.map((product) => product.category))).sort();
  const filtered = products.filter((product) => {
    const keyword = query.trim().toLowerCase();
    return (category === 'ALL' || product.category === category)
      && (!keyword || `${product.name} ${product.category} ${product.variants.map((variant) => variant.sku).join(' ')}`.toLowerCase().includes(keyword));
  });
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Danh mục và biến thể PlayStation
          </p>
          <h2 className="mt-1 text-3xl font-black tracking-tight">
            Quản lý sản phẩm
          </h2>
        </div>
        <Button onClick={() => { setEditing(null); setShowForm((value) => !value); }}>
          <PackagePlus /> Thêm sản phẩm
        </Button>
      </div>
      {showForm && (
        <ProductEditor product={editing} onCancel={() => { setShowForm(false); setEditing(null); }} onSave={onSave} />
      )}
      <div className="mt-6 grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-[1fr_230px]">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm tên sản phẩm hoặc SKU..." />
        <select value={category} onChange={(event) => setCategory(event.target.value)} className="h-10 rounded-lg border bg-white px-3 text-sm"><option value="ALL">Tất cả danh mục</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
      </div>
      <div className="mt-5 overflow-hidden rounded-3xl border bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((product) => (
            <article key={product.id} className="rounded-2xl border p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Badge variant="outline">{product.category}</Badge>
                  <h3 className="mt-3 font-bold">{product.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {product.variants.length} biến thể • {product.reviewCount || 0} đánh giá
                  </p>
                </div>
                <span className="grid size-9 place-items-center rounded-xl bg-blue-50 text-primary">
                  <Gamepad2 className="size-4" />
                </span>
              </div>
              <div className="mt-4 space-y-2">
                {product.variants.map((variant) => (
                  <div
                    key={variant.id}
                    className="flex justify-between rounded-lg bg-muted/60 p-2 text-xs"
                  >
                    <span><strong>{variant.sku}</strong><small className="ml-2 text-muted-foreground">Còn {variant.available}</small></span>
                    <strong>{money.format(variant.price)}</strong>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => { setEditing(product); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Pencil /> Sửa</Button>
                <Button type="button" size="sm" variant="outline" className="border-rose-200 text-rose-700 hover:bg-rose-50" onClick={() => onArchive(product)}><Trash2 /> Xóa</Button>
              </div>
            </article>
          ))}
        </div>
        {!filtered.length && <p className="py-12 text-center text-sm text-muted-foreground">Không tìm thấy sản phẩm phù hợp.</p>}
      </div>
    </section>
  );
}

function ProductEditor({ product, onSave, onCancel }: { product: Product | null; onSave: (id: string | null, payload: unknown) => Promise<boolean>; onCancel: () => void }) {
  const first = product?.variants[0];
  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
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
      openingStock: product ? first?.available ?? 0 : Number(text('stock')),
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
      name: text('name'), slug: product?.slug, category: text('category'), description: text('description'), imageUrl: text('imageUrl'),
      featured: form.get('featured') === 'on', active: true, variants: [primaryVariant, ...remainingVariants],
    });
    if (ok) onCancel();
  };
  return (
    <form key={product?.id ?? 'new'} onSubmit={submit} className="mt-6 rounded-3xl border bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3"><div><h3 className="font-bold">{product ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}</h3><p className="mt-1 text-xs text-muted-foreground">Thông tin bán hàng, SKU, giá và tồn kho</p></div><Button type="button" variant="outline" size="sm" onClick={onCancel}>Đóng</Button></div>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Input required name="name" defaultValue={product?.name} placeholder="Tên sản phẩm" />
        <Input required name="category" defaultValue={product?.category} placeholder="Danh mục" />
        <Input required name="sku" defaultValue={first?.sku} placeholder="Mã SKU" />
        <Input required name="variantName" defaultValue={first?.name} placeholder="Tên biến thể" />
        <Input name="edition" defaultValue={first?.edition || 'Standard'} placeholder="Phiên bản" />
        <Input name="region" defaultValue={first?.region || 'Asia'} placeholder="Khu vực" />
        <Input name="storage" defaultValue={first?.storage || ''} placeholder="Dung lượng" />
        <Input required name="price" type="number" min="0" defaultValue={first?.price} placeholder="Giá bán" />
        <Input name="compareAtPrice" type="number" min="0" defaultValue={first?.compareAtPrice || ''} placeholder="Giá niêm yết" />
        <Input required={!product} disabled={Boolean(product)} name="stock" type="number" min="0" defaultValue={first?.available ?? 0} placeholder={product ? 'Tồn kho quản lý tại mục Tồn kho' : 'Tồn đầu kỳ'} />
        <Input required name="lowStockThreshold" type="number" min="0" defaultValue={first?.lowStockThreshold ?? 5} placeholder="Ngưỡng sắp hết" />
        <Input required name="imageUrl" type="text" defaultValue={product?.imageUrl} placeholder="URL hoặc đường dẫn /products/..." className="md:col-span-2" />
        <textarea required name="description" rows={4} defaultValue={product?.description} placeholder="Mô tả sản phẩm" className="rounded-lg border bg-white px-3 py-2 text-sm md:col-span-2 xl:col-span-4" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={product?.featured} /> Sản phẩm nổi bật</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="serialTracked" defaultChecked={first?.serialTracked} /> Quản lý serial</label>
      </div>
      <div className="mt-5 flex justify-end gap-2"><Button type="button" variant="outline" onClick={onCancel}>Hủy</Button><Button type="submit">{product ? 'Lưu thay đổi' : 'Tạo sản phẩm'}</Button></div>
    </form>
  );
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
