// Screen 5 (Part A): Challans — send pieces to Central Workshop, receive them back, and flag missing pieces
import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList, Plus, Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Challan } from '../types';
import { formatDateTime } from '../utils/format';

export function ChallansPage() {
  const {
    state,
    retailStores,
    activeStoreId,
    getStoreName,
    createChallan,
    receiveChallan,
  } = useApp();

  // Create Challan modal state
  const [showCreate, setShowCreate] = useState(false);
  const [createStoreId, setCreateStoreId] = useState(
    activeStoreId !== 'all' && activeStoreId !== 'store-workshop'
      ? activeStoreId
      : retailStores[0]?.id ?? 'store-indira',
  );
  const [direction, setDirection] = useState<'to_workshop' | 'to_store'>('to_workshop');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [createNote, setCreateNote] = useState('');
  const [createError, setCreateError] = useState('');

  // Receive Challan modal state
  const [receivingChallan, setReceivingChallan] = useState<Challan | null>(null);
  const [checkedTags, setCheckedTags] = useState<string[]>([]);
  const [receiveNote, setReceiveNote] = useState('');

  const visibleChallans = useMemo(() => {
    return state.challans.filter(
      (c) =>
        activeStoreId === 'all' ||
        activeStoreId === 'store-workshop' ||
        c.storeId === activeStoreId,
    );
  }, [state.challans, activeStoreId]);

  // Eligible pieces to put into a new challan
  const eligiblePieces = useMemo(() => {
    return state.pieces.filter((p) => {
      if (p.storeId !== createStoreId) return false;
      if (direction === 'to_workshop') return p.stage === 'Pending Dispatch' || p.stage === 'Received';
      return p.stage === 'Ready';
    });
  }, [state.pieces, createStoreId, direction]);

  const toggleTagSelection = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId],
    );
    setCreateError('');
  };

  const handleCreateChallan = () => {
    if (selectedTags.length === 0) {
      setCreateError('Please select at least one garment piece to include in the challan.');
      return;
    }
    createChallan(createStoreId, direction, selectedTags, createNote);
    setShowCreate(false);
    setSelectedTags([]);
    setCreateNote('');
    setCreateError('');
  };

  const openReceiveModal = (challan: Challan) => {
    setReceivingChallan(challan);
    setCheckedTags(
      challan.receivedTagIds.length > 0 ? [...challan.receivedTagIds] : [...challan.tagIds],
    );
    setReceiveNote('');
  };

  const toggleReceivedTag = (tagId: string) => {
    setCheckedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId],
    );
  };

  const handleSaveReceive = () => {
    if (!receivingChallan) return;
    receiveChallan(receivingChallan.id, checkedTags, receiveNote);
    setReceivingChallan(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">Challans</h1>
          <p className="text-sm text-gray-500">
            Send garment pieces to Central Workshop and check received counts back in.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreate(true);
            setSelectedTags([]);
            setCreateError('');
          }}
          className="btn-primary self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Create Challan
        </button>
      </div>

      {/* Challans list */}
      <div className="grid grid-cols-1 gap-4">
        {visibleChallans.map((ch) => {
          const sentCount = ch.tagIds.length;
          const receivedCount = ch.receivedTagIds.length;
          const hasMissing = ch.missingTagIds.length > 0;

          return (
            <div key={ch.id} className="card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-bold text-brand-dark">{ch.id}</span>
                    <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-dark">
                      {ch.direction === 'to_workshop' ? 'Store → Workshop' : 'Workshop → Store'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                        ch.status === 'Received'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : ch.status === 'Partially Received'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {ch.status === 'Received' && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {ch.status === 'Partially Received' && <AlertTriangle className="h-3.5 w-3.5" />}
                      {ch.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    <strong>{getStoreName(ch.storeId)}</strong> · Created {formatDateTime(ch.createdAt)} by{' '}
                    {ch.createdBy}
                  </p>
                  {ch.note && <p className="text-xs text-gray-600">{ch.note}</p>}
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-[11px] uppercase text-gray-400">Count</p>
                    <p className="text-sm font-bold text-ink">
                      {receivedCount} / {sentCount} received
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openReceiveModal(ch)}
                    className={ch.status === 'Received' ? 'btn-secondary py-2 text-xs' : 'btn-primary py-2 text-xs'}
                  >
                    <ClipboardList className="h-4 w-4" />
                    {ch.status === 'Received' ? 'Review Pieces' : 'Receive / Check'}
                  </button>
                </div>
              </div>

              {/* Missing pieces warning banner */}
              {hasMissing && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                  <div>
                    <strong>
                      {ch.missingTagIds.length} missing piece{ch.missingTagIds.length === 1 ? '' : 's'}:
                    </strong>{' '}
                    {ch.missingTagIds.join(', ')}
                  </div>
                </div>
              )}

              {/* Tag chips */}
              <div className="flex flex-wrap gap-1.5">
                {ch.tagIds.map((tag) => {
                  const isMissing = ch.missingTagIds.includes(tag);
                  const isReceived = ch.receivedTagIds.includes(tag);
                  return (
                    <span
                      key={tag}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                        isMissing
                          ? 'border-red-300 bg-red-50 text-red-700'
                          : isReceived
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-gray-200 bg-page/70 text-gray-700'
                      }`}
                    >
                      {tag}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}

        {visibleChallans.length === 0 && (
          <div className="card py-12 text-center text-sm text-gray-500">
            No challans found for this store yet. Click <strong>Create Challan</strong> to dispatch pieces.
          </div>
        )}
      </div>

      {/* Create Challan Modal */}
      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
        >
          <div className="card w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden bg-white">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-brand-dark">Create Challan</h2>
                <p className="text-xs text-gray-500">Select store, direction, and piece tags to include.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Store</label>
                  <select
                    value={createStoreId}
                    onChange={(e) => {
                      setCreateStoreId(e.target.value);
                      setSelectedTags([]);
                    }}
                    className="input-field cursor-pointer"
                  >
                    {retailStores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Direction</label>
                  <select
                    value={direction}
                    onChange={(e) => {
                      setDirection(e.target.value as 'to_workshop' | 'to_store');
                      setSelectedTags([]);
                    }}
                    className="input-field cursor-pointer"
                  >
                    <option value="to_workshop">Send to Central Workshop</option>
                    <option value="to_store">Return Ready Pieces to Store</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-brand-dark">
                    Eligible Pieces ({eligiblePieces.length})
                  </p>
                  {eligiblePieces.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTags(
                          selectedTags.length === eligiblePieces.length
                            ? []
                            : eligiblePieces.map((p) => p.tagId),
                        )
                      }
                      className="text-xs font-medium text-brand-dark hover:underline"
                    >
                      {selectedTags.length === eligiblePieces.length ? 'Clear all' : 'Select all'}
                    </button>
                  )}
                </div>

                {createError && (
                  <p className="mb-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                    {createError}
                  </p>
                )}

                {eligiblePieces.length === 0 ? (
                  <p className="rounded-xl bg-page/70 py-6 text-center text-xs text-gray-500">
                    No eligible pieces for this direction right now.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-60 overflow-y-auto pr-1">
                    {eligiblePieces.map((p) => {
                      const checked = selectedTags.includes(p.tagId);
                      return (
                        <button
                          key={p.tagId}
                          type="button"
                          onClick={() => toggleTagSelection(p.tagId)}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                            checked
                              ? 'border-brand bg-brand-soft text-brand-dark'
                              : 'border-gray-200 bg-white text-ink hover:border-brand-light'
                          }`}
                        >
                          <div>
                            <p className="font-bold">{p.tagId}</p>
                            <p className="text-[11px] text-gray-500">
                              {p.nameEn} ({p.nameHi}) · {p.stage}
                            </p>
                          </div>
                          <span
                            className={`h-4 w-4 rounded border flex items-center justify-center text-[10px] ${
                              checked
                                ? 'bg-brand-dark border-brand-dark text-white'
                                : 'border-gray-300'
                            }`}
                          >
                            {checked ? '✓' : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Note (optional)</label>
                <input
                  type="text"
                  value={createNote}
                  onChange={(e) => setCreateNote(e.target.value)}
                  placeholder="e.g. Evening dispatch bag #2"
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-3.5">
              <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary py-2 text-xs">
                Cancel
              </button>
              <button type="button" onClick={handleCreateChallan} className="btn-primary py-2 text-xs">
                <Send className="h-4 w-4" />
                Dispatch ({selectedTags.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receive / Verify Challan Modal */}
      {receivingChallan && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
        >
          <div className="card w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden bg-white">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-brand-dark">Receive {receivingChallan.id}</h2>
                <p className="text-xs text-gray-500">
                  Uncheck any piece that did not arrive — missing tags will be flagged automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceivingChallan(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {receivingChallan.tagIds.map((tag) => {
                const piece = state.pieces.find((p) => p.tagId === tag);
                const checked = checkedTags.includes(tag);
                return (
                  <label
                    key={tag}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition ${
                      checked
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : 'border-red-300 bg-red-50/70'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-ink">{tag}</p>
                      <p className="text-xs text-gray-600">
                        {piece ? `${piece.nameEn} (${piece.nameHi}) · ${piece.orderId}` : 'Garment piece'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-semibold ${
                          checked ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {checked ? 'Received' : 'Missing'}
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleReceivedTag(tag)}
                        className="h-4 w-4 accent-brand-dark"
                      />
                    </div>
                  </label>
                );
              })}

              {checkedTags.length !== receivingChallan.tagIds.length && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                  Count mismatch: {receivingChallan.tagIds.length - checkedTags.length} piece(s) will be
                  marked as missing.
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Remark (optional)</label>
                <input
                  type="text"
                  value={receiveNote}
                  onChange={(e) => setReceiveNote(e.target.value)}
                  placeholder="e.g. Checked by supervisor"
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-3.5">
              <button type="button" onClick={() => setReceivingChallan(null)} className="btn-secondary py-2 text-xs">
                Cancel
              </button>
              <button type="button" onClick={handleSaveReceive} className="btn-primary py-2 text-xs">
                Confirm ({checkedTags.length}/{receivingChallan.tagIds.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
