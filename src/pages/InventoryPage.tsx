// Inventory management: consumables, low-stock badges, +/- stock updates & add new item
import { useMemo, useState } from 'react';
import { AlertTriangle, Minus, Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InventoryItem } from '../types';

export function InventoryPage() {
  const { state, activeStoreId, getStoreName, adjustInventory, addInventoryItem } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryItem['category']>('Packaging');
  const [storeId, setStoreId] = useState(
    activeStoreId !== 'all' ? activeStoreId : state.stores[0]?.id ?? 'store-indira',
  );
  const [unit, setUnit] = useState('pcs');
  const [stock, setStock] = useState('10');
  const [minStock, setMinStock] = useState('5');

  const items = useMemo(() => {
    return state.inventory.filter(
      (i) => activeStoreId === 'all' || i.storeId === activeStoreId,
    );
  }, [state.inventory, activeStoreId]);

  const lowCount = items.filter((i) => i.stock <= i.minStock).length;

  const handleAdd = () => {
    if (!name.trim()) return;
    addInventoryItem({
      name: name.trim(),
      category,
      storeId,
      unit: unit.trim() || 'pcs',
      stock: Math.max(0, Number(stock) || 0),
      minStock: Math.max(0, Number(minStock) || 0),
    });
    setName('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">Inventory</h1>
          <p className="text-sm text-gray-500">
            {items.length} tracked items ·{' '}
            <span className={lowCount > 0 ? 'font-semibold text-red-600' : 'text-emerald-700'}>
              {lowCount} low stock alert{lowCount === 1 ? '' : 's'}
            </span>
          </p>
        </div>
        <button type="button" onClick={() => setShowAdd(true)} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-page/70 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Item</th>
                <th className="px-3 py-3 whitespace-nowrap">Category</th>
                <th className="px-3 py-3 whitespace-nowrap">Store</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Status</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((item) => {
                const isLow = item.stock <= item.minStock;
                return (
                  <tr key={item.id} className="bg-white hover:bg-brand-soft/40">
                    <td className="px-4 py-3 font-semibold text-ink whitespace-nowrap">
                      {item.name}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-600 whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-600 whitespace-nowrap">
                      {getStoreName(item.storeId)}
                    </td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      {isLow ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">
                          <AlertTriangle className="h-3 w-3" /> Low (min {item.minStock})
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                          OK
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-page/60 p-1">
                        <button
                          type="button"
                          onClick={() => adjustInventory(item.id, -1)}
                          className="rounded-lg p-1 hover:bg-white"
                          aria-label="Decrease stock"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[68px] text-center text-xs font-bold text-ink">
                          {item.stock} {item.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustInventory(item.id, 1)}
                          className="rounded-lg p-1 hover:bg-white"
                          aria-label="Increase stock"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="card w-full max-w-md p-6 space-y-3 bg-white">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-brand-dark">Add Inventory Item</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="text-gray-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Item name"
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as InventoryItem['category'])}
                className="input-field"
              >
                <option value="Chemical">Chemical</option>
                <option value="Packaging">Packaging</option>
                <option value="Equipment">Equipment</option>
              </select>
              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                className="input-field"
              >
                {state.stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="text" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unit" className="input-field" />
              <input type="number" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="Stock" className="input-field" />
              <input type="number" value={minStock} onChange={(e) => setMinStock(e.target.value)} placeholder="Min" className="input-field" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary py-2 text-xs">Cancel</button>
              <button type="button" onClick={handleAdd} className="btn-primary py-2 text-xs">Save Item</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
