// Price List: view & search all 25 garments (EN + HI); Head Office edits rates live for New Order
import { useMemo, useState } from 'react';
import { Pencil, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SERVICE_TABS } from '../data';
import { ServiceType } from '../types';
import { formatINR } from '../utils/format';
import { GarmentIcon } from '../components/ui/GarmentIcon';

export function PriceListPage() {
  const { state, activeRole, updateGarmentPrice } = useApp();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<{ garmentId: string; service: ServiceType; value: string } | null>(null);

  const canEdit = activeRole === 'head_office';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.garments.filter((g) => {
      if (!q) return true;
      return g.nameEn.toLowerCase().includes(q) || g.nameHi.toLowerCase().includes(q);
    });
  }, [state.garments, search]);

  const handleSave = () => {
    if (!editing) return;
    const price = Number(editing.value);
    if (!Number.isNaN(price) && price >= 0) {
      updateGarmentPrice(editing.garmentId, editing.service, price);
    }
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-brand-dark">Price List</h1>
        <p className="text-sm text-gray-500">
          {canEdit
            ? 'Click any price to edit it — New Order updates immediately.'
            : 'Standard rate card across Laundry Legend services.'}
        </p>
      </div>

      <div className="card p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search garment (Shirt / शर्ट)..."
            className="input-field pl-9"
          />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-page/70 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Garment</th>
                <th className="px-3 py-3 whitespace-nowrap">Unit</th>
                {SERVICE_TABS.map((t) => (
                  <th key={t.key} className="px-3 py-3 text-right whitespace-nowrap">
                    {t.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((g) => (
                <tr key={g.id} className="bg-white hover:bg-brand-soft/40">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand-dark">
                        <GarmentIcon icon={g.icon} className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-ink">{g.nameEn}</p>
                        <p className="text-xs text-gray-500">{g.nameHi}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-500">/{g.unit}</td>
                  {SERVICE_TABS.map((t) => {
                    const price = g.prices[t.key];
                    const isEditing =
                      editing?.garmentId === g.id && editing?.service === t.key;
                    return (
                      <td key={t.key} className="px-3 py-3 text-right whitespace-nowrap">
                        {price === undefined ? (
                          <span className="text-xs text-gray-300">—</span>
                        ) : isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              value={editing.value}
                              onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                              className="w-16 rounded border border-brand px-1.5 py-0.5 text-xs text-right"
                            />
                            <button
                              type="button"
                              onClick={handleSave}
                              className="rounded bg-brand-dark px-1.5 py-0.5 text-[10px] font-semibold text-white"
                            >
                              OK
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() =>
                              canEdit &&
                              setEditing({ garmentId: g.id, service: t.key, value: String(price) })
                            }
                            className={`inline-flex items-center gap-1 font-semibold ${
                              canEdit ? 'text-brand-dark hover:underline cursor-pointer' : 'text-ink'
                            }`}
                          >
                            {formatINR(price)}
                            {canEdit && <Pencil className="h-3 w-3 text-gray-400" />}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
