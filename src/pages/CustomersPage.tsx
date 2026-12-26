// Customers directory: search, add new customer, inspect order history & top up wallet
import { useMemo, useState } from 'react';
import { Plus, Search, UserPlus, Wallet, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Customer } from '../types';
import { getCustomerSummary, getOrderTotals } from '../utils/calculations';
import { formatDate, formatINR, formatPhone } from '../utils/format';
import { validatePhone } from '../utils/validation';
import { StatusBadge } from '../components/ui/StatusBadge';

export function CustomersPage() {
  const {
    state,
    retailStores,
    activeStoreId,
    addCustomer,
    adjustCustomerWallet,
    navigate,
    getStoreName,
  } = useApp();

  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [topUpAmount, setTopUpAmount] = useState('500');

  const customers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.customers.filter((c) => {
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.phone.includes(q.replace(/\s+/g, ''));
    });
  }, [state.customers, search]);

  const handleAdd = () => {
    const nextErr: { name?: string; phone?: string } = {};
    if (!name.trim()) nextErr.name = 'Please enter customer name.';
    const phoneErr = validatePhone(phone);
    if (phoneErr) nextErr.phone = phoneErr;
    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    const res = addCustomer({
      name,
      phone,
      address,
      storeId: activeStoreId !== 'all' ? activeStoreId : retailStores[0]?.id ?? 'store-indira',
    });
    if (res.error) {
      setErrors({ phone: res.error });
      return;
    }
    setName('');
    setPhone('');
    setAddress('');
    setErrors({});
    setShowAdd(false);
  };

  // Keep selected customer synced with live state after wallet updates
  const liveSelected = selectedCustomer
    ? state.customers.find((c) => c.id === selectedCustomer.id) ?? null
    : null;

  const selectedOrders = liveSelected
    ? state.orders.filter((o) => o.customerId === liveSelected.id)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">Customers</h1>
          <p className="text-sm text-gray-500">
            {customers.length} customer{customers.length === 1 ? '' : 's'} in directory
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAdd(true);
            setErrors({});
          }}
          className="btn-primary self-start sm:self-auto"
        >
          <UserPlus className="h-4 w-4" />
          Add Customer
        </button>
      </div>

      {/* Search */}
      <div className="card p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name or 10-digit phone..."
            className="input-field pl-9"
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-page/70 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Customer</th>
                <th className="px-3 py-3 whitespace-nowrap">Store</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Orders</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Total Spent</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Dues</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Wallet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {customers.map((c) => {
                const s = getCustomerSummary(c.id, state.orders);
                return (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedCustomer(c)}
                    className="cursor-pointer bg-white transition hover:bg-brand-soft/60"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-ink">{c.name}</p>
                      <p className="text-xs text-gray-500">{formatPhone(c.phone)}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-600 whitespace-nowrap">
                      {getStoreName(c.preferredStoreId)}
                    </td>
                    <td className="px-3 py-3 text-right font-medium">{s.totalOrders}</td>
                    <td className="px-3 py-3 text-right font-semibold text-ink whitespace-nowrap">
                      {formatINR(s.totalSpent)}
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-semibold whitespace-nowrap ${
                        s.totalDues > 0 ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatINR(s.totalDues)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-brand-dark whitespace-nowrap">
                      {formatINR(c.walletBalance)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Modal */}
      {showAdd && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
        >
          <div className="card w-full max-w-md p-6 space-y-4 bg-white">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-brand-dark">Add New Customer</h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Full Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErrors((p) => ({ ...p, name: undefined }));
                  }}
                  className="input-field"
                />
                {errors.name && <p className="mt-1 text-xs font-medium text-red-600">{errors.name}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Phone (10 digits) *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  maxLength={12}
                  className="input-field"
                />
                {errors.phone && <p className="mt-1 text-xs font-medium text-red-600">{errors.phone}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary py-2 text-xs">
                Cancel
              </button>
              <button type="button" onClick={handleAdd} className="btn-primary py-2 text-xs">
                <Plus className="h-4 w-4" />
                Save Customer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Detail Drawer/Modal */}
      {liveSelected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
        >
          <div className="card w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden bg-white">
            <div className="flex items-start justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-brand-dark">{liveSelected.name}</h2>
                <p className="text-xs text-gray-500">
                  {formatPhone(liveSelected.phone)} · {liveSelected.address}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Wallet Top-up */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-soft p-4">
                <div className="flex items-center gap-2.5">
                  <Wallet className="h-5 w-5 text-brand" />
                  <div>
                    <p className="text-[11px] uppercase text-brand-dark/70">Wallet Balance</p>
                    <p className="text-lg font-bold text-brand-dark">
                      {formatINR(liveSelected.walletBalance)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    className="w-24 rounded-lg border border-brand-light bg-white px-2.5 py-1.5 text-xs font-semibold outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Number(topUpAmount);
                      if (amt > 0) adjustCustomerWallet(liveSelected.id, amt);
                    }}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    + Top up
                  </button>
                </div>
              </div>

              {/* Order history */}
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase text-gray-500">
                  Order History ({selectedOrders.length})
                </h3>
                {selectedOrders.length === 0 ? (
                  <p className="text-xs text-gray-400">No orders yet.</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {selectedOrders.map((o) => {
                      const t = getOrderTotals(o);
                      return (
                        <li key={o.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCustomer(null);
                              navigate('orders', o.id);
                            }}
                            className="flex w-full items-center justify-between py-2.5 text-left text-xs hover:bg-brand-soft/60 px-2 rounded-lg"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-brand-dark">{o.id}</span>
                              <StatusBadge status={o.status} />
                              <span className="text-gray-400">{formatDate(o.createdAt)}</span>
                            </div>
                            <div className="text-right">
                              <span className="font-semibold text-ink">{formatINR(t.grandTotal)}</span>
                              {t.balanceDue > 0 && (
                                <span className="ml-2 text-amber-700 font-semibold">
                                  ({formatINR(t.balanceDue)} due)
                                </span>
                              )}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
