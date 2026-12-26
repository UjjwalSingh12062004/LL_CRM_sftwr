// Pickup & Delivery: mobile-friendly Driver list with Collected, Delivered, Could Not Complete buttons
import { useMemo, useState } from 'react';
import { CheckCircle2, MapPin, PackageCheck, Phone, Plus, X, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DeliveryStop, StopType } from '../types';
import { formatPhone } from '../utils/format';

export function PickupDeliveryPage() {
  const {
    state,
    activeRole,
    activeStoreId,
    retailStores,
    getCustomerById,
    getStoreName,
    updateStopStatus,
    addStop,
  } = useApp();

  const [failStop, setFailStop] = useState<DeliveryStop | null>(null);
  const [failNote, setFailNote] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newType, setNewType] = useState<StopType>('Pickup');
  const [newCustomerId, setNewCustomerId] = useState(state.customers[0]?.id ?? '');
  const [newSlot, setNewSlot] = useState('3:00 PM – 4:30 PM');

  const stops = useMemo(() => {
    return state.stops.filter(
      (s) =>
        activeStoreId === 'all' ||
        activeStoreId === 'store-workshop' ||
        s.storeId === activeStoreId,
    );
  }, [state.stops, activeStoreId]);

  const handleConfirmFail = () => {
    if (!failStop) return;
    updateStopStatus(failStop.id, 'Could Not Complete', failNote || 'Customer not reachable');
    setFailStop(null);
    setFailNote('');
  };

  const handleAddStop = () => {
    const cust = state.customers.find((c) => c.id === newCustomerId);
    if (!cust) return;
    addStop({
      type: newType,
      customerId: cust.id,
      storeId:
        activeStoreId !== 'all' && activeStoreId !== 'store-workshop'
          ? activeStoreId
          : cust.preferredStoreId || retailStores[0]?.id,
      timeSlot: newSlot,
      address: cust.address,
      phone: cust.phone,
    });
    setShowAdd(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">
            {activeRole === 'driver' ? "Today's Stops" : 'Pickup & Delivery'}
          </h1>
          <p className="text-sm text-gray-500">
            {stops.length} stop{stops.length === 1 ? '' : 's'} scheduled today
          </p>
        </div>

        {activeRole !== 'driver' && (
          <button type="button" onClick={() => setShowAdd(true)} className="btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" />
            Add Stop
          </button>
        )}
      </div>

      {/* Mobile-first stop cards */}
      <div className="space-y-3">
        {stops.map((stop) => {
          const cust = getCustomerById(stop.customerId);
          return (
            <div key={stop.id} className="card p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        stop.type === 'Pickup'
                          ? 'bg-brand-soft text-brand-dark'
                          : 'bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      {stop.type}
                    </span>
                    <span className="text-xs font-medium text-gray-500">{stop.timeSlot}</span>
                    {stop.orderId && (
                      <span className="text-xs font-semibold text-brand-dark">{stop.orderId}</span>
                    )}
                  </div>
                  <p className="text-base font-bold text-ink">{cust?.name ?? 'Customer'}</p>
                  <p className="flex items-start gap-1.5 text-xs text-gray-600">
                    <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-brand" />
                    <span>
                      {stop.address} ({getStoreName(stop.storeId)})
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-gray-600">
                    <Phone className="h-3.5 w-3.5 text-brand" />
                    <span>{formatPhone(stop.phone)}</span>
                  </p>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border whitespace-nowrap ${
                    stop.status === 'Delivered' || stop.status === 'Collected'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : stop.status === 'Could Not Complete'
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-amber-200 bg-amber-50 text-amber-700'
                  }`}
                >
                  {stop.status}
                </span>
              </div>

              {stop.note && (
                <p className="rounded-lg bg-page/70 px-3 py-1.5 text-xs text-gray-600">
                  Note: {stop.note}
                </p>
              )}

              {/* Large thumb-friendly Driver action buttons */}
              <div className="grid grid-cols-1 gap-2 pt-2 border-t border-gray-100 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => updateStopStatus(stop.id, 'Collected')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <PackageCheck className="h-4 w-4" />
                  Collected
                </button>
                <button
                  type="button"
                  onClick={() => updateStopStatus(stop.id, 'Delivered')}
                  className="btn-primary py-2.5 text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Delivered
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFailStop(stop);
                    setFailNote('');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                >
                  <XCircle className="h-4 w-4" />
                  Could Not Complete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Could Not Complete Reason Modal */}
      {failStop && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="card w-full max-w-md p-5 space-y-3 bg-white">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-red-700">Could Not Complete</h2>
              <button type="button" onClick={() => setFailStop(null)} className="text-gray-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              type="text"
              value={failNote}
              onChange={(e) => setFailNote(e.target.value)}
              placeholder="e.g. Gate locked / customer asked for evening"
              className="input-field"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setFailStop(null)} className="btn-secondary py-2 text-xs">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmFail}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Save Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Stop Modal */}
      {showAdd && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="card w-full max-w-md p-5 space-y-3 bg-white">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-brand-dark">Add Stop</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="text-gray-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as StopType)}
              className="input-field"
            >
              <option value="Pickup">Pickup</option>
              <option value="Delivery">Delivery</option>
            </select>
            <select
              value={newCustomerId}
              onChange={(e) => setNewCustomerId(e.target.value)}
              className="input-field"
            >
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newSlot}
              onChange={(e) => setNewSlot(e.target.value)}
              className="input-field"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary py-2 text-xs">
                Cancel
              </button>
              <button type="button" onClick={handleAddStop} className="btn-primary py-2 text-xs">
                Save Stop
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
