// Screen 3 (Detail): Order detail view with items, payments, balance, status history, record payment & cancel with reason
import { useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Clock,
  CreditCard,
  MapPin,
  Phone,
  Sparkles,
  Tag,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getServiceLabel } from '../data';
import { PaymentMethod } from '../types';
import {
  EXPRESS_SURCHARGE_PERCENT,
  getCustomerSummary,
  getLineTotal,
  getOrderTotals,
  isOrderOverdue,
} from '../utils/calculations';
import { formatDate, formatDateTime, formatINR, formatPhone } from '../utils/format';
import { validatePaymentAmount } from '../utils/validation';
import { PaymentBadge, StatusBadge } from '../components/ui/StatusBadge';
import { OrderTagsModal } from '../components/ui/OrderTagsModal';

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const {
    state,
    navigate,
    getStoreName,
    getCustomerById,
    recordPayment,
    cancelOrder,
  } = useApp();

  const order = state.orders.find((o) => o.id === orderId);

  // Record payment inline form state
  const [showPayForm, setShowPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<Exclude<PaymentMethod, 'Pay at Delivery'>>('UPI');
  const [payNote, setPayNote] = useState('');
  const [payError, setPayError] = useState<string | null>(null);

  // Cancel order inline form state
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [showTags, setShowTags] = useState(false);

  if (!order) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <p className="text-lg font-bold text-brand-dark">Order not found</p>
        <p className="mt-1 text-sm text-gray-500">This order may have been reset.</p>
        <button type="button" onClick={() => navigate('orders')} className="btn-primary mt-4">
          Back to Orders
        </button>
      </div>
    );
  }

  const customer = getCustomerById(order.customerId);
  const customerSummary = customer ? getCustomerSummary(customer.id, state.orders) : null;
  const totals = getOrderTotals(order);
  const overdue = isOrderOverdue(order);

  const handleOpenPayForm = () => {
    setPayAmount(String(totals.balanceDue));
    setPayError(null);
    setShowPayForm(true);
    setShowCancelForm(false);
  };

  const handleRecordPayment = () => {
    const err = validatePaymentAmount(payAmount, totals.balanceDue, false);
    if (err) {
      setPayError(err);
      return;
    }
    recordPayment(order.id, Number(payAmount), payMethod, payNote);
    setShowPayForm(false);
    setPayAmount('');
    setPayNote('');
    setPayError(null);
  };

  const handleCancelOrder = () => {
    if (!cancelReason.trim()) {
      setCancelError('Please write a reason before cancelling this order.');
      return;
    }
    cancelOrder(order.id, cancelReason);
    setShowCancelForm(false);
    setCancelReason('');
    setCancelError(null);
  };

  return (
    <div className="space-y-5">
      {/* Back + Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => navigate('orders')}
            className="btn-secondary p-2.5 shrink-0"
            aria-label="Back to orders"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-brand-dark">{order.id}</h1>
              <StatusBadge status={order.status} overdue={overdue} />
              <PaymentBadge balanceDue={totals.balanceDue} grandTotal={totals.grandTotal} />
              {order.speed === 'Express' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-dark">
                  <Sparkles className="h-3 w-3 text-brand" /> Express
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-gray-500">
              {getStoreName(order.storeId)} · Created {formatDateTime(order.createdAt)} · Due{' '}
              <span className={overdue ? 'font-semibold text-red-600' : 'font-medium text-ink'}>
                {formatDate(order.dueDate)}
              </span>
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2">
          {order.status !== 'Cancelled' && (
            <button
              type="button"
              onClick={() => setShowTags(true)}
              className="btn-secondary py-2 text-xs sm:text-sm"
            >
              <Tag className="h-4 w-4 text-brand" />
              Garment Tags
            </button>
          )}
          {order.status !== 'Cancelled' && totals.balanceDue > 0 && (
            <button type="button" onClick={handleOpenPayForm} className="btn-primary py-2 text-xs sm:text-sm">
              <CreditCard className="h-4 w-4" />
              Record Payment
            </button>
          )}
          {order.status !== 'Cancelled' && order.status !== 'Delivered' && (
            <button
              type="button"
              onClick={() => {
                setShowCancelForm((v) => !v);
                setShowPayForm(false);
                setCancelError(null);
              }}
              className="btn-secondary border-red-200 py-2 text-xs sm:text-sm text-red-700 hover:bg-red-50 hover:border-red-300"
            >
              <Ban className="h-4 w-4" />
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {/* Record Payment Drawer */}
      {showPayForm && (
        <div className="card border-brand-light bg-brand-soft/60 p-5 space-y-3 animate-fade-in">
          <h2 className="text-sm font-bold text-brand-dark">
            Record Payment (Balance Due: {formatINR(totals.balanceDue)})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Amount (₹)</label>
              <input
                type="number"
                value={payAmount}
                onChange={(e) => {
                  setPayAmount(e.target.value);
                  setPayError(null);
                }}
                className="input-field"
              />
              {payError && <p className="mt-1 text-xs font-medium text-red-600">{payError}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Method</label>
              <select
                value={payMethod}
                onChange={(e) =>
                  setPayMethod(e.target.value as Exclude<PaymentMethod, 'Pay at Delivery'>)
                }
                className="input-field cursor-pointer"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Note (optional)</label>
              <input
                type="text"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="e.g. Paid at delivery"
                className="input-field"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowPayForm(false)} className="btn-secondary py-2 text-xs">
              Close
            </button>
            <button type="button" onClick={handleRecordPayment} className="btn-primary py-2 text-xs">
              Save Payment
            </button>
          </div>
        </div>
      )}

      {/* Cancel Order Drawer */}
      {showCancelForm && (
        <div className="card border-red-200 bg-red-50/70 p-5 space-y-3 animate-fade-in">
          <h2 className="text-sm font-bold text-red-700">Cancel Order {order.id}</h2>
          <p className="text-xs text-red-700/80">
            Please enter a reason for cancelling. This will be saved in the order history.
          </p>
          <textarea
            rows={2}
            value={cancelReason}
            onChange={(e) => {
              setCancelReason(e.target.value);
              setCancelError(null);
            }}
            placeholder="e.g. Customer requested cancellation due to travel..."
            className="input-field border-red-200 focus:border-red-500 focus:ring-red-200"
          />
          {cancelError && <p className="text-xs font-medium text-red-700">{cancelError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCancelForm(false)} className="btn-secondary py-2 text-xs">
              Keep Order
            </button>
            <button
              type="button"
              onClick={handleCancelOrder}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
            >
              Confirm Cancel
            </button>
          </div>
        </div>
      )}

      {/* Cancelled banner */}
      {order.status === 'Cancelled' && order.cancelReason && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-800">
          <strong>Cancelled Reason:</strong> {order.cancelReason}
        </div>
      )}

      {/* Detail grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT: Items + Payments */}
        <div className="space-y-5 lg:col-span-8">
          {/* Items table */}
          <section className="card overflow-hidden">
            <div className="border-b border-gray-100 px-5 py-3.5">
              <h2 className="text-base font-semibold text-brand-dark">
                Order Items ({totals.totalPieces} pc{totals.totalPieces === 1 ? '' : 's'})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-sm">
                <thead className="bg-page/70 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-2.5">Garment</th>
                    <th className="px-4 py-2.5">Service</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                    <th className="px-4 py-2.5 text-right">Rate</th>
                    <th className="px-5 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-ink">
                          {item.nameEn}{' '}
                          <span className="text-xs font-normal text-gray-500">({item.nameHi})</span>
                        </p>
                        {(item.colorNote || item.stainNote || item.addOns.length > 0) && (
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {[
                              item.colorNote && `Colour: ${item.colorNote}`,
                              item.stainNote && `Stain: ${item.stainNote}`,
                              item.addOns.length > 0 && `Add-ons: ${item.addOns.join(', ')}`,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{getServiceLabel(item.service)}</td>
                      <td className="px-4 py-3 text-right font-medium">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">
                        {formatINR(item.unitPrice + item.addOnPerUnit)}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-brand-dark">
                        {formatINR(getLineTotal(item))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Breakdown (identical formula to New Order) */}
            <div className="border-t border-gray-100 bg-page/40 px-5 py-4">
              <div className="ml-auto max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Items subtotal</span>
                  <span>{formatINR(totals.itemsSubtotal)}</span>
                </div>
                {totals.addOnsTotal > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Add-ons</span>
                    <span>+{formatINR(totals.addOnsTotal)}</span>
                  </div>
                )}
                {totals.expressCharge > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Express (+{EXPRESS_SURCHARGE_PERCENT}%)</span>
                    <span>+{formatINR(totals.expressCharge)}</span>
                  </div>
                )}
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Discount ({order.discountPercent}%)</span>
                    <span>-{formatINR(totals.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>GST ({order.taxPercent}%)</span>
                  <span>+{formatINR(totals.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold text-brand-dark">
                  <span>Grand Total</span>
                  <span>{formatINR(totals.grandTotal)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Paid</span>
                  <span>{formatINR(totals.paidAmount)}</span>
                </div>
                <div className="flex justify-between font-bold text-amber-700">
                  <span>Balance Due</span>
                  <span>{formatINR(totals.balanceDue)}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Payment History */}
          <section className="card p-5">
            <h2 className="mb-3 text-base font-semibold text-brand-dark">Payments</h2>
            {order.payments.length === 0 ? (
              <p className="text-sm text-gray-500">No payments recorded yet.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {order.payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div>
                      <p className="font-semibold text-ink">
                        {p.method}{' '}
                        <span className="text-xs font-normal text-gray-500">· by {p.staffName}</span>
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDateTime(p.date)} {p.note ? `· ${p.note}` : ''}
                      </p>
                    </div>
                    <span className="font-bold text-emerald-700">{formatINR(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* RIGHT: Customer Card + Status History */}
        <div className="space-y-5 lg:col-span-4">
          {/* Customer card */}
          <section className="card p-5 space-y-3">
            <h2 className="text-base font-semibold text-brand-dark">Customer</h2>
            {customer ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-dark">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-ink">{customer.name}</p>
                    <p className="flex items-center gap-1 text-xs text-gray-500">
                      <Phone className="h-3 w-3" /> {formatPhone(customer.phone)}
                    </p>
                  </div>
                </div>
                <p className="flex items-start gap-1.5 text-xs text-gray-600">
                  <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-gray-400" />
                  <span>{customer.address}</span>
                </p>
                {customerSummary && (
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-xl bg-page/70 p-2">
                      <p className="text-[10px] uppercase text-gray-400">Orders</p>
                      <p className="text-sm font-bold text-brand-dark">{customerSummary.totalOrders}</p>
                    </div>
                    <div className="rounded-xl bg-page/70 p-2">
                      <p className="text-[10px] uppercase text-gray-400">Dues</p>
                      <p className="text-sm font-bold text-amber-700">
                        {formatINR(customerSummary.totalDues)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-page/70 p-2">
                      <p className="text-[10px] uppercase text-gray-400">Wallet</p>
                      <p className="text-sm font-bold text-brand-dark">
                        {formatINR(customer.walletBalance)}
                      </p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-500">Customer record unavailable.</p>
            )}
          </section>

          {/* Status History Timeline */}
          <section className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-brand-dark">
              <Clock className="h-4 w-4 text-brand" />
              Status History
            </h2>
            <ol className="relative border-l-2 border-brand-light/50 ml-2 space-y-4">
              {order.statusHistory.map((entry, idx) => (
                <li key={`${entry.status}-${idx}`} className="ml-4">
                  <span
                    className={`absolute -left-[7px] mt-1 h-3 w-3 rounded-full border-2 border-white ${
                      entry.status === 'Cancelled'
                        ? 'bg-red-500'
                        : entry.status === 'Ready' || entry.status === 'Delivered'
                        ? 'bg-emerald-500'
                        : 'bg-brand'
                    }`}
                  />
                  <p className="text-sm font-semibold text-ink">{entry.status}</p>
                  <p className="text-[11px] text-gray-500">
                    {formatDateTime(entry.timestamp)} · <strong>{entry.staffName}</strong>
                  </p>
                  {entry.note && <p className="mt-0.5 text-xs text-gray-600">{entry.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {/* Printable Garment Tags Modal */}
      {showTags && <OrderTagsModal orderId={order.id} onClose={() => setShowTags(false)} />}
    </div>
  );
}
