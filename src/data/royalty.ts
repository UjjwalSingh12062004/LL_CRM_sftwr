// Sample monthly royalty payments (matches the current month so table shows Paid / Pending)
import { Order, RoyaltyPayment, Store } from '../types';
import { getOrderTotals } from '../utils/calculations';
import { isoDaysAgo } from '../utils/format';

export function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function buildInitialRoyaltyPayments(stores: Store[], orders: Order[]): RoyaltyPayment[] {
  const monthKey = getCurrentMonthKey();
  const payments: RoyaltyPayment[] = [];

  const getStoreMonthlyDue = (storeId: string) => {
    const store = stores.find((s) => s.id === storeId);
    if (!store || store.isWorkshop) return 0;
    const taxableSales = orders
      .filter((o) => {
        if (o.status === 'Cancelled' || o.storeId !== storeId) return false;
        return o.createdAt.slice(0, 7) === monthKey;
      })
      .reduce((sum, o) => sum + getOrderTotals(o).taxableAmount, 0);
    return Math.round((taxableSales * store.royaltyPercent) / 100);
  };

  const hazratDue = getStoreMonthlyDue('store-hazrat');
  const indiraDue = getStoreMonthlyDue('store-indira');
  const aliganjDue = getStoreMonthlyDue('store-aliganj');

  if (hazratDue > 0) {
    payments.push({
      id: 'roy-1',
      storeId: 'store-hazrat',
      month: monthKey,
      amount: hazratDue,
      method: 'Bank Transfer',
      date: isoDaysAgo(2, 15, 0),
      note: 'Settled via NEFT',
      staffName: 'Arvind Verma',
    });
  }
  if (indiraDue > 0) {
    payments.push({
      id: 'roy-2',
      storeId: 'store-indira',
      month: monthKey,
      amount: Math.round(indiraDue * 0.6),
      method: 'UPI',
      date: isoDaysAgo(1, 12, 30),
      note: 'Part payment',
      staffName: 'Pooja Tiwari',
    });
  }
  if (aliganjDue > 0) {
    payments.push({
      id: 'roy-3',
      storeId: 'store-aliganj',
      month: monthKey,
      amount: Math.round(aliganjDue * 0.5),
      method: 'Bank Transfer',
      date: isoDaysAgo(3, 14, 10),
      note: 'First instalment',
      staffName: 'Rahul Saxena',
    });
  }

  return payments;
}
