// Screen 4 component: Printable garment tag with a real scannable Code128 barcode (jsbarcode)
import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { getServiceLabel } from '../../data';
import { GarmentPiece } from '../../types';
import { formatDate } from '../../utils/format';

interface BarcodeTagProps {
  piece: GarmentPiece;
  storeName: string;
  customerFirstName: string;
}

export function BarcodeTag({ piece, storeName, customerFirstName }: BarcodeTagProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    try {
      JsBarcode(svgRef.current, piece.tagId, {
        format: 'CODE128',
        width: 1.5,
        height: 44,
        displayValue: true,
        fontSize: 12,
        font: 'Poppins, sans-serif',
        fontOptions: 'bold',
        margin: 4,
        lineColor: '#1F2937',
        background: '#FFFFFF',
      });
    } catch {
      // Fallback safely if JsBarcode cannot render
    }
  }, [piece.tagId]);

  return (
    <div className="print-card flex flex-col justify-between rounded-2xl border-2 border-dashed border-gray-300 bg-white p-3.5 text-center shadow-sm">
      {/* Header: Store + Order */}
      <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-2 text-left">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-dark">
            Laundry Legend
          </p>
          <p className="text-xs font-semibold text-ink">{storeName}</p>
        </div>
        <span className="rounded-lg bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-dark whitespace-nowrap">
          {piece.orderId}
        </span>
      </div>

      {/* Body: Customer, Garment, Service, Due */}
      <div className="my-2.5 space-y-1">
        <p className="text-sm font-bold text-ink leading-tight">
          {customerFirstName} · {piece.nameEn}
        </p>
        <p className="text-xs text-gray-500">{piece.nameHi}</p>
        <div className="flex items-center justify-center gap-2 pt-1 text-[11px]">
          <span className="rounded-full bg-gray-100 px-2 py-0.5 font-medium text-ink">
            {getServiceLabel(piece.service)}
          </span>
          <span className="font-semibold text-brand-dark">
            Due {formatDate(piece.dueDate).replace(/ \d{4}$/, '')}
          </span>
        </div>
      </div>

      {/* Real Scannable Barcode */}
      <div className="flex justify-center pt-1 border-t border-gray-100">
        <svg ref={svgRef} className="max-w-full" />
      </div>
    </div>
  );
}
