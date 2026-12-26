// Payments receipt day-book across orders with method filters and store totals
import { useMemo, useState } from 'react';
import { CreditCard, IndianRupee, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateTime, formatINR } from '../utils/format';

type MethodFilter = 'All' | 'Cash' | 'UPI' | 'Card';

export function PaymentsPage() {
  const { state, activeStoreId, getStoreName, getCustomerById, navigate } = useApp();
  const [method, setMethod] = useState<MethodFilter>('All');
  const [search, setSearch] = useState('');

  const receipts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: Array<{
      id: string;
      orderId: string;
      storeId: string;
      customerName: string;
      amount: number;
      method: 'Cash' | 'UPI' | 'Card';
      date: string;
      staffName: string;
      note?: string;
    }> = [];

    for (const order of state.orders) {
      if (activeStoreId !== 'all' && order.storeId !== activeStoreId) continue;
      const customerName = getCustomerById(order.customerId)?.name ?? 'Customer';
      for (const p of order.payments) {
        if (method !== 'All' && p.method !== method) continue;
        if (
          q &&
          !order.id.toLowerCase().includes(q) &&
          !customerName.toLowerCase().includes(q) &&
          !p.staffName.toLowerCase().includes(q)
        ) {
          continue;
        }
        list.push({
          id: p.id,
          orderId: order.id,
          storeId: order.storeId,
          customerName,
          amount: p.amount,
          method: p.method,
          date: p.date,
          staffName: p.staffName,
          note: p.note,
        });
      }
    }

    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [state.orders, activeStoreId, method, search, getCustomerById]);

  const totals = useMemo(() => {
    return receipts.reduce(
      (acc, r) => {
        acc.total += r.amount;
        acc[r.method] += r.amount;
        return acc;
      },
      { total: 0, Cash: 0, UPI: 0, Card: 0 },
    );
  }, [receipts]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-brand-dark">Payments</h1>
        <p className="text-sm text-gray-500">
          Receipt book of every Cash, UPI, and Card payment collected.
        </p>
      </div>

      {/* KPI totals */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs font-medium uppercase text-gray-500 flex items-center gap-1">
            <IndianRupee className="h-3.5 w-3.5 text-brand" /> Total Collected
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-dark">{formatINR(totals.total)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium uppercase text-gray-500">UPI</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{formatINR(totals.UPI)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium uppercase text-gray-500">Cash</p>
          <p className="mt-1 text-2xl font-bold text-ink">{formatINR(totals.Cash)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium uppercase text-gray-500 flex items-center gap-1">
            <CreditCard className="h-3.5 w-3.5 text-brand" /> Card
          </p>
          <p className="mt-1 text-2xl font-bold text-ink">{formatINR(totals.Card)}</p>
        </div>
      </section>

      {/* Filters */}
      <div className="card p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer, or staff..."
            className="input-field pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(['All', 'UPI', 'Cash', 'Card'] as MethodFilter[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                method === m
                  ? 'border-brand bg-brand-soft text-brand-dark'
                  : 'border-gray-200 bg-white text-gray-600'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Receipts table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-page/70 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Date & Time</th>
                <th className="px-3 py-3 whitespace-nowrap">Order</th>
                <th className="px-3 py-3 whitespace-nowrap">Customer</th>
                <th className="px-3 py-3 whitespace-nowrap">Store</th>
                <th className="px-3 py-3 whitespace-nowrap">Mode</th>
                <th className="px-3 py-3 whitespace-nowrap">Collected By</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {receipts.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => navigate('orders', r.orderId)}
                  className="cursor-pointer bg-white hover:bg-brand-soft/60"
                >
                  <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
                    {formatDateTime(r.date)}
                  </td>
                  <td className="px-3 py-3 font-bold text-brand-dark whitespace-nowrap">
                    {r.orderId}
                  </td>
                  <td className="px-3 py-3 font-medium text-ink whitespace-nowrap">
                    {r.customerName}
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-600 whitespace-nowrap">
                    {getStoreName(r.storeId)}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-dark">
                      {r.method}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-600 whitespace-nowrap">{r.staffName}</td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700 whitespace-nowrap">
                    {formatINR(r.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
