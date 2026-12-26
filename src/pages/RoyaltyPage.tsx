// Screen 6: Royalty — editable store % (Head Office only), monthly calculation, record payment & printable statement
import { useMemo, useState } from 'react';
import { CreditCard, FileText, Pencil, Printer, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCurrentMonthKey } from '../data/royalty';
import { RoyaltyPayment, Store } from '../types';
import { getOrderTotals } from '../utils/calculations';
import { formatDate, formatINR } from '../utils/format';
import { validatePaymentAmount } from '../utils/validation';

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function RoyaltyPage() {
  const {
    state,
    retailStores,
    activeRole,
    activeStoreId,
    updateStoreRoyalty,
    recordRoyaltyPayment,
  } = useApp();

  const currentMonth = getCurrentMonthKey();
  const prevMonthDate = new Date();
  prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
  const prevMonth = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;
  const monthOptions = [currentMonth, prevMonth];

  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [editingStoreId, setEditingStoreId] = useState<string | null>(null);
  const [rateDraft, setRateDraft] = useState('');
  const [rateError, setRateError] = useState('');

  // Record payment modal
  const [payStore, setPayStore] = useState<{ store: Store; pending: number } | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<RoyaltyPayment['method']>('Bank Transfer');
  const [payNote, setPayNote] = useState('');
  const [payError, setPayError] = useState('');

  // Printable statement modal
  const [statementStoreId, setStatementStoreId] = useState<string | null>(null);

  const canEditRate = activeRole === 'head_office';

  const visibleStores = useMemo(() => {
    if (activeStoreId !== 'all' && activeStoreId !== 'store-workshop') {
      return retailStores.filter((s) => s.id === activeStoreId);
    }
    return retailStores;
  }, [retailStores, activeStoreId]);

  // Exact formula: Royalty = sales after discount and before tax × royalty %
  const rows = useMemo(() => {
    return visibleStores.map((store) => {
      const storeOrders = state.orders.filter(
        (o) =>
          o.status !== 'Cancelled' &&
          o.storeId === store.id &&
          o.createdAt.slice(0, 7) === selectedMonth,
      );
      const salesBeforeTax = storeOrders.reduce(
        (sum, o) => sum + getOrderTotals(o).taxableAmount,
        0,
      );
      const due = Math.round((salesBeforeTax * store.royaltyPercent) / 100);
      const payments = state.royaltyPayments.filter(
        (p) => p.storeId === store.id && p.month === selectedMonth,
      );
      const paid = payments.reduce((sum, p) => sum + p.amount, 0);
      const pending = Math.max(0, due - paid);

      return { store, storeOrders, salesBeforeTax, due, paid, pending, payments };
    });
  }, [visibleStores, state.orders, state.royaltyPayments, selectedMonth]);

  const summary = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({
          sales: acc.sales + r.salesBeforeTax,
          due: acc.due + r.due,
          paid: acc.paid + r.paid,
          pending: acc.pending + r.pending,
        }),
        { sales: 0, due: 0, paid: 0, pending: 0 },
      ),
    [rows],
  );

  const handleSaveRate = (storeId: string) => {
    const num = Number(rateDraft);
    if (rateDraft.trim() === '' || Number.isNaN(num) || num < 0 || num > 50) {
      setRateError('Enter 0–50%');
      return;
    }
    updateStoreRoyalty(storeId, num);
    setEditingStoreId(null);
    setRateError('');
  };

  const handleSavePayment = () => {
    if (!payStore) return;
    const err = validatePaymentAmount(payAmount, payStore.pending, false);
    if (err) {
      setPayError(err);
      return;
    }
    recordRoyaltyPayment(payStore.store.id, selectedMonth, Number(payAmount), payMethod, payNote);
    setPayStore(null);
    setPayAmount('');
    setPayNote('');
    setPayError('');
  };

  const statementRow = rows.find((r) => r.store.id === statementStoreId);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">Royalty</h1>
          <p className="text-sm text-gray-500">
            Formula: <strong>Sales (after discount, before tax) × Royalty %</strong>
          </p>
        </div>

        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="input-field w-auto cursor-pointer font-semibold self-start sm:self-auto"
        >
          {monthOptions.map((m) => (
            <option key={m} value={m}>
              {formatMonthLabel(m)}
            </option>
          ))}
        </select>
      </div>

      {/* KPI cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs font-medium uppercase text-gray-500">Royalty-Base Sales</p>
          <p className="mt-1 text-2xl font-bold text-brand-dark">{formatINR(summary.sales)}</p>
          <p className="text-[11px] text-gray-400">After discount, before tax</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium uppercase text-gray-500">Royalty Due</p>
          <p className="mt-1 text-2xl font-bold text-ink">{formatINR(summary.due)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium uppercase text-gray-500">Paid</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{formatINR(summary.paid)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium uppercase text-gray-500">Pending</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{formatINR(summary.pending)}</p>
        </div>
      </section>

      {/* Monthly Royalty Table */}
      <section className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-page/70 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Store</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Sales (pre-tax)</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Royalty %</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Due</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Paid</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Pending</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r) => {
                const isEditing = editingStoreId === r.store.id;
                return (
                  <tr key={r.store.id} className="bg-white hover:bg-brand-soft/40">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-ink">{r.store.name}</p>
                      <p className="text-[11px] text-gray-400">{r.storeOrders.length} orders</p>
                    </td>
                    <td className="px-3 py-3.5 text-right font-medium text-ink whitespace-nowrap">
                      {formatINR(r.salesBeforeTax)}
                    </td>
                    <td className="px-3 py-3.5 text-center whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            value={rateDraft}
                            onChange={(e) => {
                              setRateDraft(e.target.value);
                              setRateError('');
                            }}
                            className="w-16 rounded-lg border border-brand px-2 py-1 text-xs text-center font-semibold outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveRate(r.store.id)}
                            className="rounded-lg bg-brand-dark px-2 py-1 text-[11px] font-semibold text-white"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingStoreId(null)}
                            className="rounded-lg px-1.5 py-1 text-[11px] text-gray-500"
                          >
                            Cancel
                          </button>
                          {rateError && <span className="text-[10px] text-red-600">{rateError}</span>}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-brand-dark">
                            {r.store.royaltyPercent}%
                          </span>
                          {canEditRate && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStoreId(r.store.id);
                                setRateDraft(String(r.store.royaltyPercent));
                                setRateError('');
                              }}
                              title="Edit royalty %"
                              className="rounded p-1 text-gray-400 hover:bg-brand-soft hover:text-brand-dark"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-right font-semibold text-ink whitespace-nowrap">
                      {formatINR(r.due)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-medium text-emerald-700 whitespace-nowrap">
                      {formatINR(r.paid)}
                    </td>
                    <td
                      className={`px-3 py-3.5 text-right font-bold whitespace-nowrap ${
                        r.pending > 0 ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatINR(r.pending)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {r.pending > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayStore({ store: r.store, pending: r.pending });
                              setPayAmount(String(r.pending));
                              setPayError('');
                            }}
                            className="btn-primary py-1.5 px-2.5 text-xs"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Pay
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setStatementStoreId(r.store.id)}
                          className="btn-secondary py-1.5 px-2.5 text-xs"
                        >
                          <FileText className="h-3.5 w-3.5 text-brand" />
                          Statement
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Record Royalty Payment Modal */}
      {payStore && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
        >
          <div className="card w-full max-w-md p-6 space-y-4 bg-white">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-brand-dark">Record Royalty Payment</h2>
                <p className="text-xs text-gray-500">
                  {payStore.store.name} · {formatMonthLabel(selectedMonth)} (Pending: {formatINR(payStore.pending)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayStore(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Amount (₹)</label>
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => {
                    setPayAmount(e.target.value);
                    setPayError('');
                  }}
                  className="input-field font-semibold"
                />
                {payError && <p className="mt-1 text-xs font-medium text-red-600">{payError}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as RoyaltyPayment['method'])}
                  className="input-field cursor-pointer"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Reference / Note</label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="e.g. NEFT ref #12345"
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayStore(null)} className="btn-secondary py-2 text-xs">
                Cancel
              </button>
              <button type="button" onClick={handleSavePayment} className="btn-primary py-2 text-xs">
                Save Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Royalty Statement Modal */}
      {statementRow && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
        >
          <div className="card w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden bg-white">
            <div className="no-print flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h2 className="text-lg font-bold text-brand-dark">Royalty Statement</h2>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => window.print()} className="btn-primary py-2 text-xs">
                  <Printer className="h-4 w-4" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setStatementStoreId(null)}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="flex items-start justify-between border-b border-gray-200 pb-4">
                <div>
                  <p className="text-xl font-bold text-brand-dark">Laundry Legend</p>
                  <p className="text-xs text-gray-500">Monthly Franchise Royalty Statement</p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-bold text-ink">{statementRow.store.name}</p>
                  <p className="text-gray-500">{formatMonthLabel(selectedMonth)}</p>
                  <p className="text-gray-500">Rate: {statementRow.store.royaltyPercent}%</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-page/70 p-3">
                  <p className="text-[11px] text-gray-500">Sales (pre-tax)</p>
                  <p className="text-base font-bold text-ink">{formatINR(statementRow.salesBeforeTax)}</p>
                </div>
                <div className="rounded-xl bg-brand-soft p-3">
                  <p className="text-[11px] text-brand-dark">Royalty ({statementRow.store.royaltyPercent}%)</p>
                  <p className="text-base font-bold text-brand-dark">{formatINR(statementRow.due)}</p>
                </div>
                <div className="rounded-xl bg-amber-50 p-3">
                  <p className="text-[11px] text-amber-800">Pending Balance</p>
                  <p className="text-base font-bold text-amber-800">{formatINR(statementRow.pending)}</p>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase text-gray-500">
                  Contributing Orders ({statementRow.storeOrders.length})
                </h3>
                <table className="w-full text-xs">
                  <thead className="bg-page/70 text-left text-gray-500">
                    <tr>
                      <th className="px-3 py-2">Order</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2 text-right">Sales (pre-tax)</th>
                      <th className="px-3 py-2 text-right">Royalty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {statementRow.storeOrders.map((o) => {
                      const base = getOrderTotals(o).taxableAmount;
                      return (
                        <tr key={o.id}>
                          <td className="px-3 py-2 font-semibold text-brand-dark">{o.id}</td>
                          <td className="px-3 py-2 text-gray-600">{formatDate(o.createdAt)}</td>
                          <td className="px-3 py-2 text-right">{formatINR(base)}</td>
                          <td className="px-3 py-2 text-right font-medium">
                            {formatINR((base * statementRow.store.royaltyPercent) / 100)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase text-gray-500">
                  Payments Received ({statementRow.payments.length})
                </h3>
                {statementRow.payments.length === 0 ? (
                  <p className="text-xs text-gray-400">No royalty payments recorded for this month.</p>
                ) : (
                  <ul className="divide-y divide-gray-100 text-xs">
                    {statementRow.payments.map((p) => (
                      <li key={p.id} className="flex justify-between py-2">
                        <span>
                          {formatDate(p.date)} · {p.method} {p.note ? `(${p.note})` : ''}
                        </span>
                        <span className="font-bold text-emerald-700">{formatINR(p.amount)}</span>
                      </li>
                    ))}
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
