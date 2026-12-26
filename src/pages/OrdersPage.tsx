// Screen 3 (List): Orders list with search, status filters, and click-to-open detail page
import { useMemo, useState } from 'react';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getOrderTotals, isOrderOverdue } from '../utils/calculations';
import { formatDate, formatINR, formatPhone } from '../utils/format';
import { PaymentBadge, StatusBadge } from '../components/ui/StatusBadge';
import { OrderDetailPage } from './OrderDetailPage';

type FilterTab = 'All' | 'New' | 'In Process' | 'Ready' | 'Delivered' | 'Overdue' | 'Cancelled';

const FILTER_TABS: FilterTab[] = [
  'All',
  'New',
  'In Process',
  'Ready',
  'Delivered',
  'Overdue',
  'Cancelled',
];

export function OrdersPage() {
  const { selectedOrderId } = useApp();

  // If an order is selected, render its Detail page (kept in a separate component for clean hook order)
  if (selectedOrderId) {
    return <OrderDetailPage orderId={selectedOrderId} />;
  }

  return <OrdersListView />;
}

function OrdersListView() {
  const {
    state,
    activeStoreId,
    globalSearch,
    roleDefinition,
    setGlobalSearch,
    navigate,
    getStoreName,
    getCustomerById,
  } = useApp();

  const [filter, setFilter] = useState<FilterTab>('All');
  const [localSearch, setLocalSearch] = useState('');

  const combinedSearch = (localSearch || globalSearch).trim().toLowerCase();

  // Filter by selected store first
  const storeOrders = useMemo(
    () =>
      state.orders.filter(
        (o) => activeStoreId === 'all' || o.storeId === activeStoreId,
      ),
    [state.orders, activeStoreId],
  );

  // Compute tab badge counts
  const counts = useMemo(() => {
    const map: Record<FilterTab, number> = {
      All: storeOrders.length,
      New: 0,
      'In Process': 0,
      Ready: 0,
      Delivered: 0,
      Overdue: 0,
      Cancelled: 0,
    };
    for (const o of storeOrders) {
      map[o.status] += 1;
      if (isOrderOverdue(o)) map.Overdue += 1;
    }
    return map;
  }, [storeOrders]);

  // Apply status filter and search query
  const filteredOrders = useMemo(() => {
    return storeOrders.filter((order) => {
      if (filter === 'Overdue') {
        if (!isOrderOverdue(order)) return false;
      } else if (filter !== 'All' && order.status !== filter) {
        return false;
      }

      if (!combinedSearch) return true;
      const customer = getCustomerById(order.customerId);
      return (
        order.id.toLowerCase().includes(combinedSearch) ||
        (customer?.name.toLowerCase().includes(combinedSearch) ?? false) ||
        (customer?.phone.includes(combinedSearch.replace(/\s+/g, '')) ?? false) ||
        getStoreName(order.storeId).toLowerCase().includes(combinedSearch)
      );
    });
  }, [storeOrders, filter, combinedSearch, getCustomerById, getStoreName]);

  const canCreateOrder = roleDefinition.menus.includes('new_order');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">Orders</h1>
          <p className="text-sm text-gray-500">
            {activeStoreId === 'all' ? 'All Stores' : getStoreName(activeStoreId)} ·{' '}
            {filteredOrders.length} order{filteredOrders.length === 1 ? '' : 's'} shown
          </p>
        </div>

        {canCreateOrder && (
          <button
            type="button"
            onClick={() => navigate('new_order')}
            className="btn-primary self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            New Order
          </button>
        )}
      </div>

      {/* Search + Status Filter Chips */}
      <div className="card p-4 space-y-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={localSearch || globalSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              setGlobalSearch(e.target.value);
            }}
            placeholder="Search order ID, customer name, or phone..."
            className="input-field pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-brand bg-brand-soft text-brand-dark'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-brand-light hover:text-brand-dark'
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-brand-dark text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {counts[tab]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders Table (desktop) & Stacked Cards (mobile) */}
      <div className="card overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-ink">No matching orders found.</p>
            <button
              type="button"
              onClick={() => {
                setFilter('All');
                setLocalSearch('');
                setGlobalSearch('');
              }}
              className="btn-secondary mt-3 py-2 text-xs"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-page/70 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">Order</th>
                    <th className="px-3 py-3 whitespace-nowrap">Customer</th>
                    <th className="px-3 py-3 whitespace-nowrap">Store</th>
                    <th className="px-3 py-3 whitespace-nowrap">Due</th>
                    <th className="px-3 py-3 text-right whitespace-nowrap">Total</th>
                    <th className="px-3 py-3 text-right whitespace-nowrap">Balance</th>
                    <th className="px-3 py-3 whitespace-nowrap">Status</th>
                    <th className="px-3 py-3 whitespace-nowrap">Payment</th>
                    <th className="px-2 py-3 w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredOrders.map((order) => {
                    const customer = getCustomerById(order.customerId);
                    const totals = getOrderTotals(order);
                    const overdue = isOrderOverdue(order);

                    return (
                      <tr
                        key={order.id}
                        onClick={() => navigate('orders', order.id)}
                        className="cursor-pointer bg-white transition hover:bg-brand-soft/60"
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <p className="font-bold text-brand-dark whitespace-nowrap">{order.id}</p>
                          <p className="text-[11px] text-gray-400 whitespace-nowrap">
                            {totals.totalPieces} pc{totals.totalPieces === 1 ? '' : 's'} · {order.speed}
                          </p>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <p className="font-medium text-ink">{customer?.name ?? 'Unknown'}</p>
                          <p className="text-[11px] text-gray-500">
                            {customer ? formatPhone(customer.phone) : '—'}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-gray-600 text-xs whitespace-nowrap">
                          {getStoreName(order.storeId)}
                        </td>
                        <td
                          className={`px-3 py-3 text-xs whitespace-nowrap ${
                            overdue ? 'font-semibold text-red-600' : 'text-gray-600'
                          }`}
                        >
                          {formatDate(order.dueDate).replace(/ \d{4}$/, '')}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-ink whitespace-nowrap">
                          {formatINR(totals.grandTotal)}
                        </td>
                        <td
                          className={`px-3 py-3 text-right font-semibold whitespace-nowrap ${
                            totals.balanceDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {formatINR(totals.balanceDue)}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <StatusBadge status={order.status} overdue={overdue} />
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          {order.status === 'Cancelled' ? (
                            <span className="text-xs text-gray-400">—</span>
                          ) : (
                            <PaymentBadge
                              balanceDue={totals.balanceDue}
                              grandTotal={totals.grandTotal}
                            />
                          )}
                        </td>
                        <td className="px-2 py-3 text-right text-gray-400 whitespace-nowrap">
                          <ChevronRight className="h-4 w-4 inline" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <ul className="divide-y divide-gray-100 md:hidden">
              {filteredOrders.map((order) => {
                const customer = getCustomerById(order.customerId);
                const totals = getOrderTotals(order);
                const overdue = isOrderOverdue(order);

                return (
                  <li key={order.id}>
                    <button
                      type="button"
                      onClick={() => navigate('orders', order.id)}
                      className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-brand-soft/60"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-brand-dark">{order.id}</span>
                          <StatusBadge status={order.status} overdue={overdue} />
                        </div>
                        <p className="truncate text-sm font-medium text-ink">
                          {customer?.name ?? 'Unknown'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {getStoreName(order.storeId)} · Due {formatDate(order.dueDate)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-ink">
                          {formatINR(totals.grandTotal)}
                        </p>
                        <p
                          className={`text-xs font-semibold ${
                            totals.balanceDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {totals.balanceDue > 0
                            ? `${formatINR(totals.balanceDue)} due`
                            : 'Paid'}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
