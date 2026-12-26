// Screen 5 (Part B): Workshop — scan/type tag to move forward across stages, send to rewash with reason, and print tags
import { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, ScanLine, Tag, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { WORKSHOP_STAGES } from '../data';
import { GarmentPiece, WorkshopStage } from '../types';
import { OrderTagsModal } from '../components/ui/OrderTagsModal';

export function WorkshopPage() {
  const {
    state,
    getStoreName,
    getCustomerById,
    advancePieceStage,
    rewashPiece,
  } = useApp();

  const [scanInput, setScanInput] = useState('');
  const [scanFeedback, setScanFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [stageFilter, setStageFilter] = useState<WorkshopStage | 'Pending Dispatch' | 'All'>('All');

  // Rewash modal state
  const [rewashTarget, setRewashTarget] = useState<GarmentPiece | null>(null);
  const [rewashReason, setRewashReason] = useState('');
  const [rewashError, setRewashError] = useState('');

  // Quick print tags modal
  const [tagsOrderId, setTagsOrderId] = useState<string | null>(null);

  // Active pieces exclude Delivered orders so the workshop floor stays focused
  const workshopPieces = useMemo(() => {
    const deliveredIds = new Set(
      state.orders.filter((o) => o.status === 'Delivered' || o.status === 'Cancelled').map((o) => o.id),
    );
    return state.pieces.filter((p) => !deliveredIds.has(p.orderId));
  }, [state.pieces, state.orders]);

  // Stage counts for top tabs
  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: workshopPieces.length,
      'Pending Dispatch': 0,
      Received: 0,
      Washing: 0,
      Ironing: 0,
      'Quality Check': 0,
      Ready: 0,
    };
    for (const p of workshopPieces) {
      counts[p.stage] = (counts[p.stage] ?? 0) + 1;
    }
    return counts;
  }, [workshopPieces]);

  const visiblePieces = useMemo(() => {
    if (stageFilter === 'All') return workshopPieces;
    return workshopPieces.filter((p) => p.stage === stageFilter);
  }, [workshopPieces, stageFilter]);

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;
    const res = advancePieceStage(scanInput);
    setScanFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setScanInput('');
  };

  const handleConfirmRewash = () => {
    if (!rewashTarget) return;
    if (!rewashReason.trim()) {
      setRewashError('Please enter a reason before sending to rewash.');
      return;
    }
    const res = rewashPiece(rewashTarget.tagId, rewashReason);
    if (res.ok) {
      setRewashTarget(null);
      setRewashReason('');
      setRewashError('');
    } else {
      setRewashError(res.message);
    }
  };

  const getNextStageLabel = (stage: WorkshopStage): string | null => {
    if (stage === 'Pending Dispatch') return 'Received';
    const idx = WORKSHOP_STAGES.indexOf(stage);
    if (idx === -1 || idx >= WORKSHOP_STAGES.length - 1) return null;
    return WORKSHOP_STAGES[idx + 1];
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-brand-dark">Workshop</h1>
        <p className="text-sm text-gray-500">
          Scan or type a tag ID to move a piece forward. An order becomes <strong>Ready</strong> only when all its pieces are Ready.
        </p>
      </div>

      {/* Tag Scanner Bar */}
      <form onSubmit={handleScanSubmit} className="card p-5 space-y-3">
        <label className="flex items-center gap-2 text-sm font-semibold text-brand-dark">
          <ScanLine className="h-5 w-5 text-brand" />
          Type or Scan Garment Tag (moves piece to the next stage)
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={scanInput}
            onChange={(e) => {
              setScanInput(e.target.value);
              setScanFeedback(null);
            }}
            placeholder="e.g. LL-1002-1-1"
            className="input-field flex-1 text-base font-semibold uppercase"
          />
          <button type="submit" className="btn-primary whitespace-nowrap">
            Move Forward
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        {scanFeedback && (
          <p
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              scanFeedback.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {scanFeedback.text}
          </p>
        )}
      </form>

      {/* Stage Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['All', 'Pending Dispatch', ...WORKSHOP_STAGES] as const).map((stage) => {
          const active = stageFilter === stage;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(stage)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                active
                  ? 'border-brand bg-brand-soft text-brand-dark'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-brand-light'
              }`}
            >
              <span>{stage}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? 'bg-brand-dark text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {stageCounts[stage] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Pieces Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {visiblePieces.map((piece) => {
          const customer = getCustomerById(piece.customerId);
          const nextStage = getNextStageLabel(piece.stage);
          const orderPieces = state.pieces.filter((p) => p.orderId === piece.orderId);
          const readyCount = orderPieces.filter((p) => p.stage === 'Ready').length;

          return (
            <div key={piece.tagId} className="card p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-base font-bold text-brand-dark">{piece.tagId}</p>
                    <p className="text-xs text-gray-500">
                      {getStoreName(piece.storeId)} · {customer?.name.split(' ')[0] ?? 'Guest'}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border whitespace-nowrap ${
                      piece.stage === 'Ready'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : piece.stage === 'Pending Dispatch'
                        ? 'border-gray-200 bg-gray-100 text-gray-600'
                        : 'border-amber-200 bg-amber-50 text-amber-700'
                    }`}
                  >
                    {piece.stage}
                  </span>
                </div>

                <p className="text-sm font-semibold text-ink">
                  {piece.nameEn}{' '}
                  <span className="text-xs font-normal text-gray-500">({piece.nameHi})</span>
                </p>

                <p className="text-[11px] text-gray-500">
                  Order <strong>{piece.orderId}</strong> · {readyCount}/{orderPieces.length} pieces Ready
                </p>

                {piece.rewashCount > 0 && (
                  <p className="rounded-lg bg-red-50 border border-red-200 px-2.5 py-1 text-[11px] font-medium text-red-700">
                    Rewash #{piece.rewashCount}: {piece.lastRewashReason}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
                {nextStage && (
                  <button
                    type="button"
                    onClick={() => advancePieceStage(piece.tagId)}
                    className="btn-primary py-1.5 px-3 text-xs flex-1"
                  >
                    → {nextStage}
                  </button>
                )}
                {piece.stage !== 'Pending Dispatch' && (
                  <button
                    type="button"
                    onClick={() => {
                      setRewashTarget(piece);
                      setRewashReason('');
                      setRewashError('');
                    }}
                    className="btn-secondary py-1.5 px-2.5 text-xs text-red-700 border-red-200 hover:bg-red-50"
                    title="Send to Rewash"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Rewash
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTagsOrderId(piece.orderId)}
                  className="btn-secondary py-1.5 px-2.5 text-xs"
                  title="Print Order Tags"
                >
                  <Tag className="h-3.5 w-3.5 text-brand" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {visiblePieces.length === 0 && (
        <div className="card py-12 text-center text-sm text-gray-500">
          No garment pieces in this stage.
        </div>
      )}

      {/* Rewash Reason Modal */}
      {rewashTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
        >
          <div className="card w-full max-w-md p-6 space-y-4 bg-white">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-red-700">Send to Rewash</h2>
                <p className="text-xs text-gray-500">
                  {rewashTarget.tagId} · {rewashTarget.nameEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRewashTarget(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">
                Reason for Rewash *
              </label>
              <textarea
                rows={3}
                value={rewashReason}
                onChange={(e) => {
                  setRewashReason(e.target.value);
                  setRewashError('');
                }}
                placeholder="e.g. Collar stain still visible after wash"
                className="input-field border-red-200 focus:border-red-500"
              />
              {rewashError && <p className="mt-1 text-xs font-medium text-red-600">{rewashError}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRewashTarget(null)} className="btn-secondary py-2 text-xs">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRewash}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Confirm Rewash
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Tags Modal */}
      {tagsOrderId && <OrderTagsModal orderId={tagsOrderId} onClose={() => setTagsOrderId(null)} />}
    </div>
  );
}
