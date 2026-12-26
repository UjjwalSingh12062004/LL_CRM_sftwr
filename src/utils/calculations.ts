// Single source of truth for order totals so every screen matches exactly.
import { Order, OrderItem, OrderTotals, SpeedType } from '../types';
import { daysUntilDue } from './format';

export const EXPRESS_SURCHARGE_PERCENT = 25;
export const DEFAULT_TAX_PERCENT = 18;

// Calculate totals for a bill (used by both New Order preview and saved Orders)
export function calculateBillTotals(params: {
  items: OrderItem[];
  speed: SpeedType;
  discountPercent: number;
  taxPercent: number;
  paidAmount: number;
}): OrderTotals {
  const { items, speed, discountPercent, taxPercent, paidAmount } = params;

  const itemsSubtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const addOnsTotal = items.reduce(
    (sum, item) => sum + item.addOnPerUnit * item.quantity,
    0,
  );
  const baseSubtotal = itemsSubtotal + addOnsTotal;
  const expressPercent = speed === 'Express' ? EXPRESS_SURCHARGE_PERCENT : 0;
  const expressCharge = (baseSubtotal * expressPercent) / 100;
  const grossSubtotal = baseSubtotal + expressCharge;

  // Clamp discount safely inside 0..100 for calculations
  const safeDiscount = Math.min(100, Math.max(0, Number.isFinite(discountPercent) ? discountPercent : 0));
  const discountAmount = (grossSubtotal * safeDiscount) / 100;

  // Taxable amount = after discount and before tax (also used for Royalty in Phase 2)
  const taxableAmount = grossSubtotal - discountAmount;
  const safeTax = Math.max(0, Number.isFinite(taxPercent) ? taxPercent : 0);
  const taxAmount = (taxableAmount * safeTax) / 100;

  const grandTotal = Math.round(taxableAmount + taxAmount);
  const safePaid = Math.max(0, Number.isFinite(paidAmount) ? Math.round(paidAmount) : 0);
  const balanceDue = Math.max(0, grandTotal - safePaid);

  const totalPieces = items.reduce(
    (sum, item) => sum + (item.unit === 'kg' ? 1 : Math.round(item.quantity)),
    0,
  );

  return {
    itemsSubtotal: Math.round(itemsSubtotal),
    addOnsTotal: Math.round(addOnsTotal),
    expressCharge: Math.round(expressCharge),
    grossSubtotal: Math.round(grossSubtotal),
    discountAmount: Math.round(discountAmount),
    taxableAmount: Math.round(taxableAmount),
    taxAmount: Math.round(taxAmount),
    grandTotal,
    paidAmount: safePaid,
    balanceDue,
    totalPieces,
  };
}

// Compute totals for a saved Order object
export function getOrderTotals(order: Order): OrderTotals {
  const paidAmount = order.payments.reduce((sum, p) => sum + p.amount, 0);
  return calculateBillTotals({
    items: order.items,
    speed: order.speed,
    discountPercent: order.discountPercent,
    taxPercent: order.taxPercent,
    paidAmount,
  });
}

// An order is overdue when it is not Delivered/Cancelled and its due date has passed
export function isOrderOverdue(order: Order): boolean {
  if (order.status === 'Delivered' || order.status === 'Cancelled') return false;
  return daysUntilDue(order.dueDate) < 0;
}

// Compute a customer's lifetime order count and total unpaid dues (excluding Cancelled orders)
export function getCustomerSummary(customerId: string, orders: Order[]) {
  const activeOrders = orders.filter(
    (o) => o.customerId === customerId && o.status !== 'Cancelled',
  );
  const totalOrders = activeOrders.length;
  const totalDues = activeOrders.reduce(
    (sum, o) => sum + getOrderTotals(o).balanceDue,
    0,
  );
  const totalSpent = activeOrders.reduce(
    (sum, o) => sum + getOrderTotals(o).grandTotal,
    0,
  );
  return { totalOrders, totalDues, totalSpent };
}

// Single line total helper (garment + add-ons) * qty
export function getLineTotal(item: OrderItem): number {
  return Math.round((item.unitPrice + item.addOnPerUnit) * item.quantity);
}
