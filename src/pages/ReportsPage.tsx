// Reports: live Sales by Store & Service Type charts, pending dues list, CSV export & Print
import { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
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
import { getServiceLabel } from '../data';
import { ServiceType } from '../types';
import { getLineTotal, getOrderTotals } from '../utils/calculations';
import { formatDate, formatINR } from '../utils/format';

export function ReportsPage() {
  const { state, retailStores, activeStoreId, getStoreName, getCustomerById, navigate } = useApp();

  const activeOrders = useMemo(
    () =>
      state.orders.filter(
        (o) =>
          o.status !== 'Cancelled' &&
          (activeStoreId === 'all' || o.storeId === activeStoreId),
      ),
    [state.orders, activeStoreId],
  );

  const salesByStore = useMemo(() => {
    return retailStores
      .filter((s) => activeStoreId === 'all' || s.id === activeStoreId)
      .map((s) => {
        const orders = activeOrders.filter((o) => o.storeId === s.id);
        return {
          name: s.name,
          sales: orders.reduce((sum, o) => sum + getOrderTotals(o).grandTotal, 0),
          tax: orders.reduce((sum, o) => sum + getOrderTotals(o).taxAmount, 0),
          orders: orders.length,
        };
      });
  }, [retailStores, activeOrders, activeStoreId]);

  const salesByService = useMemo(() => {
    const map: Record<ServiceType, number> = {
      dry_clean: 0,
      wash_fold: 0,
      steam_press: 0,
      shoe_cleaning: 0,
    };
    for (const order of activeOrders) {
      for (const item of order.items) {
        map[item.service] += getLineTotal(item);
      }
    }
    return (Object.keys(map) as ServiceType[]).map((key) => ({
      name: getServiceLabel(key),
      revenue: map[key],
    }));
  }, [activeOrders]);

  const unpaidOrders = useMemo(
    () =>
      activeOrders
        .map((o) => ({ order: o, totals: getOrderTotals(o) }))
        .filter((x) => x.totals.balanceDue > 0)
        .sort((a, b) => b.totals.balanceDue - a.totals.balanceDue),
    [activeOrders],
  );

  const handleExportCSV = () => {
    const header = ['Order ID', 'Date', 'Store', 'Customer', 'Status', 'Pre-Tax Sales', 'GST', 'Total', 'Paid', 'Balance'];
    const rows = activeOrders.map((o) => {
      const t = getOrderTotals(o);
      const cust = getCustomerById(o.customerId)?.name ?? 'Customer';
      return [
        o.id,
        formatDate(o.createdAt),
        getStoreName(o.storeId),
        `"${cust}"`,
        o.status,
        t.taxableAmount,
        t.taxAmount,
        t.grandTotal,
        t.paidAmount,
        t.balanceDue,
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'laundry-legend-orders-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">Reports</h1>
          <p className="text-sm text-gray-500">
            Sales, GST, service mix, and pending dues report ({activeOrders.length} active orders).
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCSV} className="btn-secondary py-2 text-xs">
            <Download className="h-4 w-4 text-brand" />
            Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="btn-primary py-2 text-xs">
            <Printer className="h-4 w-4" />
            Print Report
          </button>
        </div>
      </div>

      {/* Two live charts */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 text-base font-semibold text-brand-dark">Sales by Store</h2>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesByStore} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${Number((v / 1000).toFixed(1))}k` : `₹${v}`)}
                />
                <Tooltip formatter={(v: number) => [formatINR(v), 'Sales']} />
                <Bar
                  dataKey="sales"
                  fill="#11B0B6"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={52}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 text-base font-semibold text-brand-dark">Revenue by Service</h2>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesByService} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${Number((v / 1000).toFixed(1))}k` : `₹${v}`)}
                />
                <Tooltip formatter={(v: number) => [formatINR(v), 'Revenue']} />
                <Bar
                  dataKey="revenue"
                  fill="#0C655C"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={52}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Pending dues table */}
      <section className="card overflow-hidden">
        <div className="border-b border-gray-100 px-5 py-3.5">
          <h2 className="text-base font-semibold text-brand-dark">
            Pending Dues ({unpaidOrders.length} orders)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-page/70 text-left text-xs font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">Store</th>
                <th className="px-3 py-3 text-right">Total</th>
                <th className="px-3 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {unpaidOrders.map(({ order, totals }) => (
                <tr
                  key={order.id}
                  onClick={() => navigate('orders', order.id)}
                  className="cursor-pointer bg-white hover:bg-brand-soft/60"
                >
                  <td className="px-4 py-3 font-bold text-brand-dark whitespace-nowrap">{order.id}</td>
                  <td className="px-3 py-3 text-ink whitespace-nowrap">
                    {getCustomerById(order.customerId)?.name ?? 'Customer'}
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-600 whitespace-nowrap">
                    {getStoreName(order.storeId)}
                  </td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">{formatINR(totals.grandTotal)}</td>
                  <td className="px-3 py-3 text-right text-emerald-700 whitespace-nowrap">
                    {formatINR(totals.paidAmount)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-amber-700 whitespace-nowrap">
                    {formatINR(totals.balanceDue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
