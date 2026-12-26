// Consistent status badges across Dashboard and Orders screens
// Green = paid / ready / delivered, Orange = pending / new / in process, Red = overdue / cancelled
import { OrderStatus } from '../../types';

interface StatusBadgeProps {
  status: OrderStatus;
  overdue?: boolean;
}

export function StatusBadge({ status, overdue = false }: StatusBadgeProps) {
  if (overdue && status !== 'Delivered' && status !== 'Cancelled') {
    return (
      <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">
        Overdue
      </span>
    );
  }

  switch (status) {
    case 'Ready':
    case 'Delivered':
      return (
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
          {status}
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">
          Cancelled
        </span>
      );
    case 'New':
    case 'In Process':
    default:
      return (
        <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
          {status}
        </span>
      );
  }
}

export function PaymentBadge({ balanceDue, grandTotal }: { balanceDue: number; grandTotal: number }) {
  if (grandTotal > 0 && balanceDue === 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
        Paid
      </span>
    );
  }
  if (balanceDue > 0 && balanceDue < grandTotal) {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
        Part Paid
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">
      Unpaid
    </span>
  );
}
