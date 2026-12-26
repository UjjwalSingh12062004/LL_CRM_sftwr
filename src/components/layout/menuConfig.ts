// Shared menu definitions — all Phase 1 & Phase 2 modules active
import {
  BarChart3,
  Building2,
  ClipboardList,
  CreditCard,
  Factory,
  LayoutDashboard,
  Package,
  Percent,
  PlusCircle,
  ShoppingBag,
  Tags,
  Truck,
  Users,
} from 'lucide-react';
import { MenuKey } from '../../types';

export interface MenuItemConfig {
  key: MenuKey;
  label: string;
  group: 'Daily' | 'Operate' | 'Manage';
  icon: typeof LayoutDashboard;
  built: boolean;
}

export const MENU_ITEMS: MenuItemConfig[] = [
  // Daily
  { key: 'dashboard', label: 'Dashboard', group: 'Daily', icon: LayoutDashboard, built: true },
  { key: 'new_order', label: 'New Order', group: 'Daily', icon: PlusCircle, built: true },
  { key: 'customers', label: 'Customers', group: 'Daily', icon: Users, built: true },
  { key: 'orders', label: 'Orders', group: 'Daily', icon: ShoppingBag, built: true },
  { key: 'payments', label: 'Payments', group: 'Daily', icon: CreditCard, built: true },

  // Operate
  { key: 'pickup_delivery', label: 'Pickup & Delivery', group: 'Operate', icon: Truck, built: true },
  { key: 'challans', label: 'Challans', group: 'Operate', icon: ClipboardList, built: true },
  { key: 'workshop', label: 'Workshop', group: 'Operate', icon: Factory, built: true },

  // Manage
  { key: 'royalty', label: 'Royalty', group: 'Manage', icon: Percent, built: true },
  { key: 'inventory', label: 'Inventory', group: 'Manage', icon: Package, built: true },
  { key: 'price_list', label: 'Price List', group: 'Manage', icon: Tags, built: true },
  { key: 'stores_staff', label: 'Stores & Staff', group: 'Manage', icon: Building2, built: true },
  { key: 'reports', label: 'Reports', group: 'Manage', icon: BarChart3, built: true },
];

export const MENU_GROUPS: Array<'Daily' | 'Operate' | 'Manage'> = ['Daily', 'Operate', 'Manage'];
