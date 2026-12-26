// Sample stores and Central Workshop (all fake demo data)
import { RoleDefinition, Store } from '../types';

export const INITIAL_STORES: Store[] = [
  {
    id: 'store-indira',
    name: 'Indira Nagar',
    code: 'IN',
    address: 'Sector 11, Main Road, Indira Nagar, Lucknow',
    phone: '9100000101',
    isWorkshop: false,
    royaltyPercent: 8,
  },
  {
    id: 'store-hazrat',
    name: 'Hazratganj',
    code: 'HZ',
    address: 'MG Marg, Near Cathedral, Hazratganj, Lucknow',
    phone: '9100000102',
    isWorkshop: false,
    royaltyPercent: 10,
  },
  {
    id: 'store-aliganj',
    name: 'Aliganj',
    code: 'AL',
    address: 'Sector B, Kapoorthala Road, Aliganj, Lucknow',
    phone: '9100000103',
    isWorkshop: false,
    royaltyPercent: 7.5,
  },
  {
    id: 'store-gomti',
    name: 'Gomtinagar',
    code: 'GN',
    address: 'Vibhuti Khand, Gomtinagar, Lucknow',
    phone: '9100000104',
    isWorkshop: false,
    royaltyPercent: 9,
  },
  {
    id: 'store-workshop',
    name: 'Central Workshop',
    code: 'CW',
    address: 'Chinhat Industrial Area, Plot 14, Lucknow',
    phone: '9100000199',
    isWorkshop: true,
    royaltyPercent: 0,
  },
];

// Retail franchise stores only (excludes Central Workshop)
export const RETAIL_STORES = INITIAL_STORES.filter((s) => !s.isWorkshop);

// Role switcher definitions: controls which menus and stores each role sees
export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    id: 'head_office',
    label: 'Head Office',
    description: 'Full access to all stores and menus',
    menus: [
      'dashboard',
      'new_order',
      'customers',
      'orders',
      'payments',
      'pickup_delivery',
      'challans',
      'workshop',
      'royalty',
      'inventory',
      'price_list',
      'stores_staff',
      'reports',
    ],
    canSwitchStore: true,
    defaultStoreId: 'all',
    defaultMenu: 'dashboard',
  },
  {
    id: 'counter',
    label: 'Counter',
    description: 'Daily menus for one store',
    menus: ['dashboard', 'new_order', 'customers', 'orders', 'payments'],
    canSwitchStore: true,
    defaultStoreId: 'store-indira',
    defaultMenu: 'new_order',
  },
  {
    id: 'workshop',
    label: 'Workshop',
    description: 'Challans and Workshop only',
    menus: ['challans', 'workshop'],
    canSwitchStore: false,
    defaultStoreId: 'store-workshop',
    defaultMenu: 'workshop',
  },
  {
    id: 'driver',
    label: 'Driver',
    description: "Today's pickup and delivery stops",
    menus: ['pickup_delivery'],
    canSwitchStore: false,
    defaultStoreId: 'all',
    defaultMenu: 'pickup_delivery',
  },
  {
    id: 'franchise_owner',
    label: 'Franchise Owner',
    description: 'Own store dashboard, orders, royalty & reports',
    menus: ['dashboard', 'orders', 'payments', 'royalty', 'inventory', 'reports'],
    canSwitchStore: false,
    defaultStoreId: 'store-gomti',
    defaultMenu: 'dashboard',
  },
];
