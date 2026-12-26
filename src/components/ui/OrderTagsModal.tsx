// Screen 4 modal/view: Shows all garment tags for an order with a one-click Print View
import { Printer, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BarcodeTag } from './BarcodeTag';

interface OrderTagsModalProps {
  orderId: string;
  onClose: () => void;
}

export function OrderTagsModal({ orderId, onClose }: OrderTagsModalProps) {
  const { state, getStoreName, getCustomerById } = useApp();
  const pieces = state.pieces.filter((p) => p.orderId === orderId);
  const order = state.orders.find((o) => o.id === orderId);
  const customer = order ? getCustomerById(order.customerId) : undefined;
  const firstName = customer?.name.split(' ')[0] ?? 'Guest';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Garment tags for ${orderId}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
    >
      <div className="card flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden bg-white">
        {/* Header (hidden when printing) */}
        <div className="no-print flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-brand-dark">
              Garment Tags — {orderId} ({pieces.length} pc{pieces.length === 1 ? '' : 's'})
            </h2>
            <p className="text-xs text-gray-500">
              Scannable Code128 barcodes numbered order-line-piece (e.g. {pieces[0]?.tagId ?? 'LL-1001-1-1'}).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => window.print()} className="btn-primary py-2 text-xs">
              <Printer className="h-4 w-4" />
              Print Tags
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tags modal"
              className="rounded-xl p-2 text-gray-400 hover:bg-gray-100 hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable tag grid */}
        <div className="flex-1 overflow-y-auto p-5 bg-page/50">
          {pieces.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-500">
              No tags available for this order (it may be cancelled).
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pieces.map((piece) => (
                <BarcodeTag
                  key={piece.tagId}
                  piece={piece}
                  storeName={getStoreName(piece.storeId)}
                  customerFirstName={firstName}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
