// Stores & Staff overview + add staff member form
import { useState } from 'react';
import { Building2, Phone, Plus, UserCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROLE_DEFINITIONS } from '../data';
import { RoleId } from '../types';
import { getOrderTotals } from '../utils/calculations';
import { formatINR, formatPhone } from '../utils/format';
import { validatePhone } from '../utils/validation';

export function StoresStaffPage() {
  const { state, getStoreName, addStaffMember } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<RoleId>('counter');
  const [storeId, setStoreId] = useState(state.stores[0]?.id ?? 'store-indira');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const handleSaveStaff = () => {
    if (!name.trim()) {
      setError('Enter staff name.');
      return;
    }
    const phoneErr = validatePhone(phone);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    const roleLabel = ROLE_DEFINITIONS.find((r) => r.id === role)?.label ?? role;
    addStaffMember({ name: name.trim(), role, roleLabel, storeId, phone: phone.replace(/\s+/g, '') });
    setName('');
    setPhone('');
    setError('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">Stores & Staff</h1>
          <p className="text-sm text-gray-500">
            {state.stores.length} locations (4 franchise stores + 1 Central Workshop) · {state.staff.length} staff
          </p>
        </div>
        <button type="button" onClick={() => setShowAdd(true)} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Add Staff
        </button>
      </div>

      {/* Store cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {state.stores.map((store) => {
          const orders = state.orders.filter((o) => o.status !== 'Cancelled' && o.storeId === store.id);
          const sales = orders.reduce((s, o) => s + getOrderTotals(o).grandTotal, 0);
          return (
            <div key={store.id} className="card p-5 space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-dark">
                    <Building2 className="h-5 w-5 text-brand" />
                  </div>
                  <div>
                    <p className="font-bold text-ink">{store.name}</p>
                    <p className="text-xs text-gray-500">Code: {store.code}</p>
                  </div>
                </div>
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-dark">
                  {store.isWorkshop ? 'Workshop' : `Royalty ${store.royaltyPercent}%`}
                </span>
              </div>
              <p className="text-xs text-gray-600">{store.address}</p>
              <p className="flex items-center gap-1.5 text-xs text-gray-500">
                <Phone className="h-3.5 w-3.5 text-brand" /> {formatPhone(store.phone)}
              </p>
              {!store.isWorkshop && (
                <div className="flex justify-between pt-2 border-t border-gray-100 text-xs">
                  <span className="text-gray-500">{orders.length} active/past orders</span>
                  <span className="font-bold text-brand-dark">{formatINR(sales)}</span>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Staff table */}
      <section className="card overflow-hidden">
        <div className="border-b border-gray-100 px-5 py-3.5 flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-brand" />
          <h2 className="text-base font-semibold text-brand-dark">Staff Directory</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-page/70 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Name</th>
                <th className="px-3 py-3 whitespace-nowrap">Role</th>
                <th className="px-3 py-3 whitespace-nowrap">Assigned Store</th>
                <th className="px-4 py-3 whitespace-nowrap">Phone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {state.staff.map((m) => (
                <tr key={m.id} className="bg-white">
                  <td className="px-4 py-3 font-semibold text-ink whitespace-nowrap">{m.name}</td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-dark">
                      {m.roleLabel}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-gray-600 text-xs whitespace-nowrap">
                    {getStoreName(m.storeId)}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
                    {formatPhone(m.phone)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {showAdd && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="card w-full max-w-md p-6 space-y-3 bg-white">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-brand-dark">Add Staff Member</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="text-gray-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="input-field" />
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit phone" maxLength={12} className="input-field" />
            <select value={role} onChange={(e) => setRole(e.target.value as RoleId)} className="input-field">
              {ROLE_DEFINITIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
            <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className="input-field">
              {state.stores.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            {error && <p className="text-xs font-medium text-red-600">{error}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary py-2 text-xs">Cancel</button>
              <button type="button" onClick={handleSaveStaff} className="btn-primary py-2 text-xs">Save Staff</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
