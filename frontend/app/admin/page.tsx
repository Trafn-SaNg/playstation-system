'use client';

import { type SyntheticEvent, useEffect, useState } from 'react';
import Link from '@/components/app-link';
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  Barcode,
  BarChart3,
  Boxes,
  Building2,
  CheckCircle2,
  ClipboardList,
  Gamepad2,
  Headphones,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquareText,
  PackageCheck,
  PackagePlus,
  ShieldCheck,
  ShoppingCart,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api';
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
const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'SHIPPING',
  PACKING: 'SHIPPING',
  SHIPPING: 'DELIVERED',
};
const chartConfig = {
  orders: { label: 'Đơn hàng', color: '#1769e0' },
} satisfies ChartConfig;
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
  const [demoMode, setDemoMode] = useState(false);
  const [error, setError] = useState('');
  const [restoring, setRestoring] = useState(true);

  const loadAdminData = async (accessToken: string) => {
    const [
      dashboardData,
      inventoryData,
      orderData,
      productData,
      serialData,
      supplierData,
      purchaseData,
      customerData,
      claimData,
      ticketData,
      reviewData,
    ] = await Promise.all([
      api.dashboard(accessToken),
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
    ]);
    setDashboard(dashboardData);
    setInventory(inventoryData);
    setOrders(orderData);
    setProducts(productData);
    setSerials(serialData);
    setSuppliers(supplierData);
    setPurchaseOrders(purchaseData);
    setCustomers(customerData);
    setWarrantyClaims(claimData);
    setSupportTickets(ticketData);
    setReviews(reviewData);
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
      loadAdminData(session.accessToken)
        .then(() => {
          if (cancelled) return;
          setToken(session.accessToken);
          setAdminName(session.fullName);
        })
        .catch(() => {
          clearAuthSession();
          if (!cancelled)
            setError('Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.');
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

  const advanceOrder = async (order: Order) => {
    const next = nextStatus[order.status];
    if (!next) return;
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

  const createProduct = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const sku = formText(form, 'sku');
    const name = formText(form, 'name');
    const price = Number(formText(form, 'price'));
    const payload = {
      name,
      category: form.get('category'),
      description: form.get('description'),
      imageUrl: form.get('imageUrl'),
      featured: false,
      active: true,
      variants: [
        {
          sku,
          name: form.get('variantName'),
          edition: 'Standard',
          region: 'Asia',
          storage: null,
          price,
          compareAtPrice: null,
          openingStock: Number(form.get('stock')),
          lowStockThreshold: 5,
          serialTracked: form.get('serialTracked') === 'on',
        },
      ],
    };
    try {
      const created = demoMode
        ? ({
            id: `demo-${Date.now()}`,
            slug: name.toLowerCase().replaceAll(' ', '-'),
            name,
            category: formText(form, 'category'),
            description: formText(form, 'description'),
            imageUrl: formText(form, 'imageUrl'),
            featured: false,
            averageRating: 0,
            reviewCount: 0,
            variants: [
              {
                id: `variant-${Date.now()}`,
                sku,
                name: formText(form, 'variantName'),
                edition: 'Standard',
                region: 'Asia',
                price,
                available: Number(formText(form, 'stock')),
                lowStockThreshold: 5,
                serialTracked: form.get('serialTracked') === 'on',
              },
            ],
          } satisfies Product)
        : await api.createProduct(token, payload);
      setProducts((current) => [created, ...current]);
      event.currentTarget.reset();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Không thể tạo sản phẩm',
      );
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
      <aside className="hidden min-h-screen flex-col bg-[#07132f] p-5 text-white lg:flex">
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
        <header className="border-b bg-white">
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
          {page === 'dashboard' && (
            <DashboardPanel
              dashboard={dashboard}
              orders={orders}
              inventory={inventory}
            />
          )}
          {page === 'orders' && (
            <OrdersPanel orders={orders} onAdvance={advanceOrder} />
          )}
          {page === 'products' && (
            <ProductsPanel products={products} onCreate={createProduct} />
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
          {page === 'reviews' && <ReviewsPanel reviews={reviews} />}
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
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${active ? 'bg-blue-600 font-semibold text-white' : 'text-blue-100/65 hover:bg-white/5 hover:text-white'}`}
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
}: {
  dashboard: Dashboard;
  orders: Order[];
  inventory: InventoryItem[];
}) {
  const chartData = Object.entries(dashboard.ordersByStatus).map(
    ([status, value]) => ({
      status: statusLabel[status as OrderStatus],
      orders: value,
    }),
  );
  return (
    <>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            Cập nhật tổng quan hoạt động
          </p>
          <h2 className="mt-1 text-3xl font-black tracking-[-0.04em]">
            Bảng điều khiển
          </h2>
        </div>
        <Badge className="hidden bg-emerald-100 text-emerald-700 sm:flex">
          <CheckCircle2 /> Hệ thống ổn định
        </Badge>
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={TrendingUp}
          label="Doanh thu hoàn tất"
          value={money.format(dashboard.completedRevenue)}
          note="Doanh thu thực thu"
        />
        <Metric
          icon={ShoppingCart}
          label="Tổng đơn hàng"
          value={String(dashboard.totalOrders)}
          note={`${dashboard.pendingOrders} đơn chờ xác nhận`}
        />
        <Metric
          icon={Gamepad2}
          label="Sản phẩm"
          value={String(dashboard.totalProducts)}
          note="Đang kinh doanh"
        />
        <Metric
          icon={AlertTriangle}
          label="Cảnh báo kho"
          value={String(dashboard.lowStockItems)}
          note="SKU cần nhập thêm"
          danger={dashboard.lowStockItems > 0}
        />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_.7fr]">
        <section className="rounded-3xl border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold">Đơn hàng theo trạng thái</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Phân bố khối lượng xử lý hiện tại
              </p>
            </div>
            <BarChart3 className="size-5 text-primary" />
          </div>
          <ChartContainer
            config={chartConfig}
            className="mt-5 h-[270px] w-full"
          >
            <BarChart data={chartData} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="status"
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => String(value).split(' ')[0]}
              />
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Bar
                dataKey="orders"
                fill="var(--color-orders)"
                radius={[7, 7, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </section>
        <section className="rounded-3xl border bg-white p-6 shadow-sm">
          <h3 className="font-bold">Tồn kho cần chú ý</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            SKU chạm ngưỡng tối thiểu
          </p>
          <div className="mt-5 space-y-3">
            {inventory.filter((item) => item.lowStock).length ? (
              inventory
                .filter((item) => item.lowStock)
                .slice(0, 5)
                .map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-amber-50 p-3"
                  >
                    <div>
                      <p className="text-xs font-bold">{item.sku}</p>
                      <p className="mt-1 text-[11px] text-amber-700">
                        Kho {item.warehouseCode}
                      </p>
                    </div>
                    <Badge className="bg-amber-100 text-amber-700">
                      Còn {item.quantityAvailable}
                    </Badge>
                  </div>
                ))
            ) : (
              <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
                Tất cả SKU đang ở mức an toàn.
              </div>
            )}
          </div>
        </section>
      </div>
      <section className="mt-6 rounded-3xl border bg-white p-6 shadow-sm">
        <h3 className="font-bold">Đơn hàng mới nhất</h3>
        <OrderTable orders={orders.slice(0, 5)} />
      </section>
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
  onAdvance,
}: {
  orders: Order[];
  onAdvance: (order: Order) => void;
}) {
  return (
    <section>
      <p className="text-sm text-muted-foreground">
        Tiếp nhận và điều phối đơn hàng
      </p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">
        Quản lý đơn hàng
      </h2>
      <div className="mt-7 rounded-3xl border bg-white p-6 shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã đơn</TableHead>
              <TableHead>Khách hàng</TableHead>
              <TableHead>Thời gian</TableHead>
              <TableHead>Tổng tiền</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-semibold">{order.code}</TableCell>
                <TableCell>
                  <span className="block font-medium">
                    {order.customerName}
                  </span>
                  <small className="text-muted-foreground">{order.phone}</small>
                </TableCell>
                <TableCell>
                  {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                </TableCell>
                <TableCell className="font-semibold">
                  {money.format(order.total)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={order.status} />
                </TableCell>
                <TableCell className="text-right">
                  {nextStatus[order.status] && (
                    <Button size="sm" onClick={() => onAdvance(order)}>
                      {statusLabel[nextStatus[order.status]!]}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
function OrderTable({ orders }: { orders: Order[] }) {
  return (
    <Table className="mt-4">
      <TableHeader>
        <TableRow>
          <TableHead>Mã đơn</TableHead>
          <TableHead>Khách hàng</TableHead>
          <TableHead>Tổng tiền</TableHead>
          <TableHead>Trạng thái</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id}>
            <TableCell className="font-semibold">{order.code}</TableCell>
            <TableCell>{order.customerName}</TableCell>
            <TableCell>{money.format(order.total)}</TableCell>
            <TableCell>
              <StatusBadge status={order.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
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
  onCreate,
}: {
  products: Product[];
  onCreate: (event: SyntheticEvent<HTMLFormElement>) => void;
}) {
  const [showForm, setShowForm] = useState(false);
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
        <Button onClick={() => setShowForm((value) => !value)}>
          <PackagePlus /> Thêm sản phẩm
        </Button>
      </div>
      {showForm && (
        <form
          onSubmit={onCreate}
          className="mt-6 grid gap-4 rounded-3xl border bg-white p-6 shadow-sm sm:grid-cols-2 xl:grid-cols-4"
        >
          <Input required name="name" placeholder="Tên sản phẩm" />
          <Input required name="category" placeholder="Danh mục" />
          <Input required name="sku" placeholder="SKU" />
          <Input required name="variantName" placeholder="Tên biến thể" />
          <Input
            required
            name="price"
            type="number"
            min="0"
            placeholder="Giá bán"
          />
          <Input
            required
            name="stock"
            type="number"
            min="0"
            placeholder="Tồn đầu kỳ"
          />
          <Input
            required
            name="imageUrl"
            type="url"
            placeholder="URL hình ảnh"
            className="sm:col-span-2"
          />
          <Input
            required
            name="description"
            placeholder="Mô tả ngắn"
            className="sm:col-span-2 xl:col-span-3"
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="serialTracked" /> Quản lý serial
          </label>
          <Button type="submit" className="sm:col-span-2 xl:col-span-4">
            Lưu sản phẩm mới
          </Button>
        </form>
      )}
      <div className="mt-6 overflow-hidden rounded-3xl border bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <article key={product.id} className="rounded-2xl border p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Badge variant="outline">{product.category}</Badge>
                  <h3 className="mt-3 font-bold">{product.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {product.variants.length} biến thể •{' '}
                    {product.reviewCount || 0} đánh giá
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
                    <span>{variant.sku}</span>
                    <strong>{money.format(variant.price)}</strong>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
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

function ReviewsPanel({ reviews }: { reviews: AdminReview[] }) {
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
