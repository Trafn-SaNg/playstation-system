import { AlertTriangle, CircleDollarSign, Gamepad2, PackageCheck, ShoppingCart, TrendingUp } from 'lucide-react';
import { CartesianGrid, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { money } from '@/lib/format';
import type { AdminAnalytics, Dashboard, InventoryItem, Order } from '@/types';
import { Metric } from '../../shared/components/admin-ui';
import { StatusBadge } from '../../shared/components/order-status';

const chartConfig = {
  orders: { label: 'Đơn hàng', color: '#1769e0' },
  revenue: { label: 'Doanh số', color: '#1769e0' },
} satisfies ChartConfig;

export function DashboardPanel({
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
          <p className="text-sm text-muted-foreground">Cập nhật tổng quan hoạt động</p>
          <h2 className="mt-1 text-3xl font-black tracking-[-0.04em]">Bảng điều khiển</h2>
        </div>
        <div className="motion-lift flex rounded-xl border bg-white p-1 shadow-sm">
          {([1, 7, 30, 60] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => onDaysChange(value)}
              aria-pressed={days === value}
              className={`motion-press rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${days === value ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:bg-muted'}`}
            >
              {value === 1 ? 'Hôm nay' : `${value} ngày`}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <Metric icon={CircleDollarSign} label="Doanh số" value={money.format(analytics.revenue)} note={days === 1 ? 'Hôm nay' : `${days} ngày gần nhất`} />
        <Metric icon={ShoppingCart} label="Đơn trong kỳ" value={String(analytics.orders)} note={`${dashboard.pendingOrders} đơn đang chờ xác nhận`} />
        <Metric icon={PackageCheck} label="Sản phẩm bán ra" value={String(analytics.soldUnits)} note="Tổng số lượng theo SKU" />
        <Metric icon={TrendingUp} label="Giá trị đơn TB" value={money.format(analytics.averageOrderValue)} note="Trên đơn đã giao" />
        <Metric icon={Gamepad2} label="Sản phẩm đang bán" value={String(dashboard.totalProducts)} note={`${analytics.topSkus.length} SKU có doanh số`} />
        <Metric icon={AlertTriangle} label="Tỷ lệ hủy" value={`${analytics.cancellationRate.toFixed(1)}%`} note={`${dashboard.lowStockItems} SKU sắp hết hàng`} danger={analytics.cancellationRate > 10 || dashboard.lowStockItems > 0} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
        <section data-spotlight className="motion-lift rounded-3xl border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold">Doanh số theo thời gian</h3>
              <p className="mt-1 text-xs text-muted-foreground">Đơn đã giao và hoàn tất trong {days} ngày</p>
            </div>
            <TrendingUp className="size-5 text-primary" />
          </div>
          <ChartContainer config={chartConfig} className="mt-5 h-[270px] w-full">
            <LineChart data={lineData} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={46} tickFormatter={(value) => `${Math.round(Number(value) / 1_000_000)}tr`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ChartContainer>
        </section>

        <section data-spotlight className="motion-lift rounded-3xl border bg-white p-6 shadow-sm">
          <h3 className="font-bold">Cơ cấu doanh số</h3>
          <p className="mt-1 text-xs text-muted-foreground">Theo danh mục sản phẩm</p>
          {analytics.categories.length ? (
            <>
              <ChartContainer config={chartConfig} className="mx-auto mt-2 h-[190px] w-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  <Pie data={pieData} dataKey="revenue" nameKey="category" innerRadius={46} outerRadius={78} paddingAngle={3} />
                </PieChart>
              </ChartContainer>
              <div className="space-y-2">
                {analytics.categories.slice(0, 5).map((item, index) => (
                  <div key={item.category} className="motion-lift flex items-center justify-between rounded-lg px-2 py-1 text-xs transition-colors hover:bg-blue-50/60">
                    <span className="flex items-center gap-2"><i className="size-2.5 rounded-full" style={{ backgroundColor: pieColors[index % pieColors.length] }} />{item.category}</span>
                    <strong>{item.units} SP</strong>
                  </div>
                ))}
              </div>
            </>
          ) : <div className="mt-6 rounded-xl bg-muted p-6 text-center text-sm text-muted-foreground">Chưa có doanh số trong kỳ.</div>}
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
          <div className="motion-stagger mt-2 space-y-2">
            {orders.slice(0, 4).map((order) => (
              <div key={order.id} className="motion-lift flex items-center justify-between rounded-xl border p-3 text-xs transition-colors hover:border-blue-200 hover:bg-blue-50/40">
                <span><strong>{order.code}</strong><span className="ml-2 text-muted-foreground">{order.items.reduce((sum, item) => sum + item.quantity, 0)} SP</span></span>
                <StatusBadge status={order.status} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
