// Screen 1: Dashboard with Today / 7d / 30d filters, KPIs, sales chart, store comparison, and Needs Attention list
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Clock,
  IndianRupee,
  ShoppingBag,
  Store as StoreIcon,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { DateRangeKey } from '../types';
import { getOrderTotals, isOrderOverdue } from '../utils/calculations';
import { formatDate, formatINR, getShortDayLabel, isSameDay } from '../utils/format';
import { StatusBadge } from '../components/ui/StatusBadge';

const RANGE_OPTIONS: { key: DateRangeKey; label: string; days: number }[] = [
  { key: 'today', label: 'Today', days: 1 },
  { key: '7d', label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
];

export function DashboardPage() {
  const {
    state,
    retailStores,
    activeStoreId,
    activeRole,
    setActiveStoreId,
    navigate,
    getStoreName,
    getCustomerById,
  } = useApp();

  const [range, setRange] = useState<DateRangeKey>('7d');

  // Filter non-cancelled orders by selected store and selected date range
  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const daysCount = RANGE_OPTIONS.find((r) => r.key === range)?.days ?? 7;
    const cutoff = new Date(startOfToday);
    cutoff.setDate(cutoff.getDate() - (daysCount - 1));

    return state.orders.filter((order) => {
      if (order.status === 'Cancelled') return false;
      if (activeStoreId !== 'all' && order.storeId !== activeStoreId) return false;
      const created = new Date(order.createdAt);
      return created >= cutoff;
    });
  }, [state.orders, activeStoreId, range]);

  // Summary KPIs
  const kpis = useMemo(() => {
    let sales = 0;
    let collected = 0;
    let dues = 0;

    for (const order of filteredOrders) {
      const t = getOrderTotals(order);
      sales += t.grandTotal;
      collected += t.paidAmount;
      dues += t.balanceDue;
    }

    return {
      ordersCount: filteredOrders.length,
      sales,
      collected,
      dues,
    };
  }, [filteredOrders]);

  // Sales chart series (by hour-slot for Today or by day for 7d / 30d)
  const chartData = useMemo(() => {
    const daysCount = RANGE_OPTIONS.find((r) => r.key === range)?.days ?? 7;

    if (range === 'today') {
      const buckets = [
        { label: '9–11 AM', start: 9, end: 11, sales: 0, orders: 0 },
        { label: '11–1 PM', start: 11, end: 13, sales: 0, orders: 0 },
        { label: '1–3 PM', start: 13, end: 15, sales: 0, orders: 0 },
        { label: '3–5 PM', start: 15, end: 17, sales: 0, orders: 0 },
        { label: '5–9 PM', start: 17, end: 24, sales: 0, orders: 0 },
      ];
      for (const order of filteredOrders) {
        const hour = new Date(order.createdAt).getHours();
        const bucket = buckets.find((b) => hour >= b.start && hour < b.end) ?? buckets[buckets.length - 1];
        bucket.sales += getOrderTotals(order).grandTotal;
        bucket.orders += 1;
      }
      return buckets.map(({ label, sales, orders }) => ({ label, sales, orders }));
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const points = [];
    for (let i = daysCount - 1; i >= 0; i -= 1) {
      const day = new Date(today);
      day.setDate(day.getDate() - i);
      const dayOrders = filteredOrders.filter((o) => isSameDay(o.createdAt, day));
      const sales = dayOrders.reduce((sum, o) => sum + getOrderTotals(o).grandTotal, 0);
      points.push({
        label: daysCount === 30 ? String(day.getDate()) : getShortDayLabel(day),
        fullDate: getShortDayLabel(day),
        sales,
        orders: dayOrders.length,
      });
    }
    return points;
  }, [filteredOrders, range]);

  // Store comparison table (for selected date range)
  const storeRows = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const daysCount = RANGE_OPTIONS.find((r) => r.key === range)?.days ?? 7;
    const cutoff = new Date(startOfToday);
    cutoff.setDate(cutoff.getDate() - (daysCount - 1));

    return retailStores.map((store) => {
      const storeOrders = state.orders.filter(
        (o) => o.status !== 'Cancelled' && o.storeId === store.id && new Date(o.createdAt) >= cutoff,
      );
      let sales = 0;
      let collected = 0;
      let dues = 0;
      let overdue = 0;
      for (const o of storeOrders) {
        const t = getOrderTotals(o);
        sales += t.grandTotal;
        collected += t.paidAmount;
        dues += t.balanceDue;
        if (isOrderOverdue(o)) overdue += 1;
      }
      return {
        store,
        ordersCount: storeOrders.length,
        sales,
        collected,
        dues,
        overdue,
      };
    });
  }, [retailStores, state.orders, range]);

  // Needs attention: ALL overdue or unpaid active orders for current store view
  const needsAttention = useMemo(() => {
    return state.orders
      .filter((order) => {
        if (order.status === 'Cancelled') return false;
        if (activeStoreId !== 'all' && order.storeId !== activeStoreId) return false;
        const overdue = isOrderOverdue(order);
        const balance = getOrderTotals(order).balanceDue;
        return overdue || balance > 0;
      })
      .map((order) => ({
        order,
        overdue: isOrderOverdue(order),
        totals: getOrderTotals(order),
        customer: getCustomerById(order.customerId),
      }))
      .sort((a, b) => {
        // Show overdue items first, then highest unpaid dues
        if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
        return b.totals.balanceDue - a.totals.balanceDue;
      })
      .slice(0, 8);
  }, [state.orders, activeStoreId, getCustomerById]);

  const canChangeStore = activeRole === 'head_office' || activeRole === 'counter';

  return (
    <div className="space-y-6">
      {/* Page header + Date range filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">Dashboard</h1>
          <p className="text-sm text-gray-500">
            Showing{' '}
            <span className="font-medium text-ink">
              {activeStoreId === 'all' ? 'All Stores' : getStoreName(activeStoreId)}
            </span>{' '}
            · Live demo snapshot
          </p>
        </div>

        {/* Today / 7 days / 30 days pills */}
        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm self-start sm:self-auto">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition ${
                  active
                    ? 'bg-brand-soft text-brand-dark font-semibold shadow-sm'
                    : 'text-gray-600 hover:text-brand-dark'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Orders"
          value={String(kpis.ordersCount)}
          subLabel={`In ${RANGE_OPTIONS.find((r) => r.key === range)?.label.toLowerCase()}`}
          icon={ShoppingBag}
          tone="brand"
        />
        <KpiCard
          label="Sales"
          value={formatINR(kpis.sales)}
          subLabel="After discount, incl. tax"
          icon={IndianRupee}
          tone="brand"
        />
        <KpiCard
          label="Collected"
          value={formatINR(kpis.collected)}
          subLabel={kpis.sales > 0 ? `${Math.round((kpis.collected / kpis.sales) * 100)}% collected` : 'No sales yet'}
          icon={Wallet}
          tone="green"
        />
        <KpiCard
          label="Dues"
          value={formatINR(kpis.dues)}
          subLabel={kpis.dues > 0 ? 'Pending balance' : 'All settled'}
          icon={AlertCircle}
          tone={kpis.dues > 0 ? 'orange' : 'green'}
        />
      </section>

      {/* Chart + Needs Attention */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Sales Chart */}
        <div className="card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-brand-dark">Sales Trend</h2>
              <p className="text-xs text-gray-500">Order value in ₹ ({RANGE_OPTIONS.find((r) => r.key === range)?.label})</p>
            </div>
            <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
              {formatINR(kpis.sales)} total
            </span>
          </div>

          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    v >= 1000 ? `₹${Number((v / 1000).toFixed(1))}k` : `₹${v}`
                  }
                />
                <Tooltip
                  cursor={{ fill: '#E8F7F7' }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E5E7EB',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                    fontSize: 13,
                  }}
                  formatter={(value: number) => [formatINR(value), 'Sales']}
                />
                <Bar
                  dataKey="sales"
                  fill="#11B0B6"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={44}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Needs Attention List */}
        <div className="card flex flex-col p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-brand-dark">Needs Attention</h2>
              <p className="text-xs text-gray-500">Overdue orders & unpaid dues</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('orders')}
              className="text-xs font-semibold text-brand-dark hover:underline"
            >
              View all
            </button>
          </div>

          {needsAttention.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <Clock className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-ink">All caught up!</p>
              <p className="text-xs text-gray-500">No overdue orders or unpaid balances.</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 -mx-2 px-1 flex-1 overflow-y-auto max-h-[300px]">
              {needsAttention.map(({ order, overdue, totals, customer }) => (
                <li key={order.id}>
                  <button
                    type="button"
                    onClick={() => navigate('orders', order.id)}
                    className="flex w-full items-start justify-between gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-brand-soft/70"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-brand-dark">{order.id}</span>
                        <StatusBadge status={order.status} overdue={overdue} />
                      </div>
                      <p className="truncate text-xs text-gray-600 mt-0.5">
                        {customer?.name ?? 'Customer'} · {getStoreName(order.storeId)}
                      </p>
                      <p className="text-[11px] text-gray-400">Due {formatDate(order.dueDate)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-semibold ${totals.balanceDue > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {totals.balanceDue > 0 ? `${formatINR(totals.balanceDue)} due` : 'Paid'}
                      </p>
                      <span className="inline-flex items-center text-[11px] text-brand-dark mt-0.5">
                        Open <ArrowUpRight className="h-3 w-3 ml-0.5" />
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Store Comparison Table */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <StoreIcon className="h-5 w-5 text-brand" />
            <div>
              <h2 className="text-base font-semibold text-brand-dark">Store Comparison</h2>
              <p className="text-xs text-gray-500">
                {canChangeStore
                  ? 'Click any store row to filter dashboard by that store'
                  : 'Overview across franchise locations'}
              </p>
            </div>
          </div>
          {activeStoreId !== 'all' && activeRole === 'head_office' && (
            <button
              type="button"
              onClick={() => setActiveStoreId('all')}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              Show All Stores
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-page/70 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Store</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Orders</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Sales</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Collected</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Dues</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {storeRows.map((row) => {
                const isSelected = activeStoreId === row.store.id;
                return (
                  <tr
                    key={row.store.id}
                    onClick={() => {
                      if (!canChangeStore) return;
                      setActiveStoreId(
                        isSelected && activeRole === 'head_office' ? 'all' : row.store.id,
                      );
                    }}
                    className={`transition ${canChangeStore ? 'cursor-pointer hover:bg-brand-soft/60' : ''} ${
                      isSelected ? 'bg-brand-soft' : 'bg-white'
                    }`}
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-xs font-bold text-brand-dark shrink-0">
                          {row.store.code}
                        </span>
                        <div>
                          <p className="font-semibold text-ink">{row.store.name}</p>
                          <p className="text-[11px] text-gray-400">Royalty {row.store.royaltyPercent}%</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right font-medium text-ink whitespace-nowrap">{row.ordersCount}</td>
                    <td className="px-3 py-3.5 text-right font-semibold text-ink whitespace-nowrap">{formatINR(row.sales)}</td>
                    <td className="px-3 py-3.5 text-right font-medium text-emerald-700 whitespace-nowrap">
                      {formatINR(row.collected)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-medium text-amber-700 whitespace-nowrap">
                      {formatINR(row.dues)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {row.overdue > 0 ? (
                        <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">
                          {row.overdue}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">0</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string;
  subLabel: string;
  icon: typeof ShoppingBag;
  tone: 'brand' | 'green' | 'orange';
}

function KpiCard({ label, value, subLabel, icon: Icon, tone }: KpiCardProps) {
  const iconStyles = {
    brand: 'bg-brand-soft text-brand',
    green: 'bg-emerald-50 text-emerald-600',
    orange: 'bg-amber-50 text-amber-600',
  };

  return (
    <div className="card p-5 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-brand-dark">{value}</p>
          <p className="mt-1 text-xs text-gray-500">{subLabel}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl shrink-0 ${iconStyles[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
