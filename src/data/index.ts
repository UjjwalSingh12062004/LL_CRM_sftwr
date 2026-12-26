// Central export for all Laundry Legend sample data
import { AppState } from '../types';
import { INITIAL_CUSTOMERS } from './customers';
import { GARMENTS } from './garments';
import { INITIAL_INVENTORY } from './inventory';
import { buildInitialOrders } from './orders';
import { buildInitialRoyaltyPayments } from './royalty';
import { INITIAL_STAFF } from './staff';
import { INITIAL_STOPS } from './stops';
import { INITIAL_STORES } from './stores';
import { buildInitialChallans, buildInitialPieces } from './workshop';

export * from './stores';
export * from './staff';
export * from './customers';
export * from './garments';
export * from './orders';
export * from './workshop';
export * from './royalty';
export * from './stops';
export * from './inventory';

// Creates a fresh copy of the starting demo dataset
export function createInitialAppState(): AppState {
  const orders = buildInitialOrders();
  const maxOrderNum = orders.reduce((max, o) => Math.max(max, o.orderNumber), 1000);
  const pieces = buildInitialPieces(orders);
  const challans = buildInitialChallans(pieces);
  const royaltyPayments = buildInitialRoyaltyPayments(INITIAL_STORES, orders);

  return {
    stores: INITIAL_STORES,
    staff: INITIAL_STAFF,
    customers: INITIAL_CUSTOMERS,
    garments: GARMENTS,
    orders,
    pieces,
    challans,
    royaltyPayments,
    stops: INITIAL_STOPS,
    inventory: INITIAL_INVENTORY,
    nextOrderNumber: maxOrderNum + 1,
    nextChallanNumber: 104,
  };
}
