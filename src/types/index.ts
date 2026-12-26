// Shared TypeScript types for Laundry Legend

export type RoleId =
  | 'head_office'
  | 'counter'
  | 'workshop'
  | 'driver'
  | 'franchise_owner';

export type MenuKey =
  | 'dashboard'
  | 'new_order'
  | 'customers'
  | 'orders'
  | 'payments'
  | 'pickup_delivery'
  | 'challans'
  | 'workshop'
  | 'royalty'
  | 'inventory'
  | 'price_list'
  | 'stores_staff'
  | 'reports';

export type ServiceType =
  | 'dry_clean'
  | 'wash_fold'
  | 'steam_press'
  | 'shoe_cleaning';

export type OrderStatus =
  | 'New'
  | 'In Process'
  | 'Ready'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Pay at Delivery';

export type SpeedType = 'Regular' | 'Express';

export type DateRangeKey = 'today' | '7d' | '30d';

export interface Store {
  id: string;
  name: string;
  code: string;
  address: string;
  phone: string;
  isWorkshop: boolean;
  royaltyPercent: number; // Used in Phase 2 Royalty screen
}

export interface StaffMember {
  id: string;
  name: string;
  role: RoleId;
  roleLabel: string;
  storeId: string;
  phone: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string; // Always 10 digits
  address: string;
  preferredStoreId: string;
  walletBalance: number;
  createdAt: string; // ISO string
}

export type GarmentIconKey =
  | 'shirt'
  | 'trouser'
  | 'saree'
  | 'kurta'
  | 'suit'
  | 'blanket'
  | 'bedsheet'
  | 'curtain'
  | 'shoes'
  | 'sweater'
  | 'dress'
  | 'jacket'
  | 'jeans'
  | 'lehenga'
  | 'dupatta'
  | 'blazer'
  | 'tshirt'
  | 'pillow'
  | 'towel'
  | 'carpet'
  | 'bag'
  | 'cap'
  | 'sherwani'
  | 'coat'
  | 'laundry_bag';

export interface Garment {
  id: string;
  nameEn: string;
  nameHi: string;
  category: string;
  icon: GarmentIconKey;
  unit: 'pc' | 'kg';
  // Price for each service (undefined means not offered in that tab)
  prices: Partial<Record<ServiceType, number>>;
}

export interface AddOnOption {
  id: string;
  label: string;
  price: number; // Flat price per line item unit
}

export interface OrderItem {
  id: string; // e.g. line-1
  garmentId: string;
  nameEn: string;
  nameHi: string;
  service: ServiceType;
  unit: 'pc' | 'kg';
  unitPrice: number;
  quantity: number; // pcs or kg
  colorNote: string;
  stainNote: string;
  addOns: string[]; // AddOnOption IDs
  addOnPerUnit: number; // Sum of selected add-on prices per unit
  // Prepared for Phase 2 workshop tracking (order becomes Ready only when all pieces are Ready)
  readyPieces?: number;
}

export interface PaymentRecord {
  id: string;
  amount: number;
  method: Exclude<PaymentMethod, 'Pay at Delivery'>;
  date: string; // ISO string
  note?: string;
  staffName: string;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string; // ISO string
  staffName: string;
  note?: string;
}

export interface Order {
  id: string; // e.g. LL-1031
  orderNumber: number; // Sequential integer used for IDs & future tags (LL-16-1-1)
  storeId: string;
  customerId: string;
  items: OrderItem[];
  speed: SpeedType;
  expressChargePercent: number; // 0 for Regular, 25 for Express
  discountPercent: number; // 0 - 100
  taxPercent: number; // e.g. 18 (GST)
  paymentPreference: PaymentMethod;
  payments: PaymentRecord[];
  status: OrderStatus;
  createdAt: string; // ISO string
  dueDate: string; // YYYY-MM-DD
  cancelReason?: string;
  statusHistory: StatusHistoryEntry[];
  createdBy: string;
}

export interface RoleDefinition {
  id: RoleId;
  label: string;
  description: string;
  menus: MenuKey[];
  canSwitchStore: boolean;
  defaultStoreId: string; // 'all' or specific storeId
  defaultMenu: MenuKey;
}

export type WorkshopStage =
  | 'Pending Dispatch'
  | 'Received'
  | 'Washing'
  | 'Ironing'
  | 'Quality Check'
  | 'Ready';

export interface GarmentPiece {
  tagId: string;        // Format: LL-orderNumber-lineIndex-pieceIndex (e.g. LL-1016-1-1)
  orderId: string;
  orderNumber: number;
  lineId: string;
  lineIndex: number;
  pieceIndex: number;
  storeId: string;
  customerId: string;
  garmentId: string;
  nameEn: string;
  nameHi: string;
  service: ServiceType;
  dueDate: string;
  stage: WorkshopStage;
  rewashCount: number;
  lastRewashReason?: string;
  history: Array<{
    stage: WorkshopStage | 'Rewash';
    timestamp: string;
    staffName: string;
    note?: string;
  }>;
}

export type ChallanStatus = 'Sent' | 'Partially Received' | 'Received';

export interface Challan {
  id: string;           // e.g. CH-101
  storeId: string;
  direction: 'to_workshop' | 'to_store';
  tagIds: string[];
  receivedTagIds: string[];
  missingTagIds: string[];
  status: ChallanStatus;
  createdAt: string;
  receivedAt?: string;
  createdBy: string;
  note?: string;
}

export interface RoyaltyPayment {
  id: string;
  storeId: string;
  month: string; // YYYY-MM
  amount: number;
  method: 'UPI' | 'Bank Transfer' | 'Cash';
  date: string;
  note?: string;
  staffName: string;
}

export type StopType = 'Pickup' | 'Delivery';
export type StopStatus = 'Pending' | 'Collected' | 'Delivered' | 'Could Not Complete';

export interface DeliveryStop {
  id: string;
  type: StopType;
  customerId: string;
  storeId: string;
  orderId?: string;
  timeSlot: string;
  address: string;
  phone: string;
  status: StopStatus;
  note?: string;
  updatedAt?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Chemical' | 'Packaging' | 'Equipment';
  storeId: string;
  unit: string;
  stock: number;
  minStock: number;
  updatedAt: string;
}

export interface AppState {
  stores: Store[];
  staff: StaffMember[];
  customers: Customer[];
  garments: Garment[];
  orders: Order[];
  pieces: GarmentPiece[];
  challans: Challan[];
  royaltyPayments: RoyaltyPayment[];
  stops: DeliveryStop[];
  inventory: InventoryItem[];
  nextOrderNumber: number;
  nextChallanNumber: number;
}

export interface OrderTotals {
  itemsSubtotal: number;   // Sum of garment base price * qty
  addOnsTotal: number;     // Sum of add-ons * qty
  expressCharge: number;   // Express surcharge on (items + add-ons)
  grossSubtotal: number;   // items + add-ons + express
  discountAmount: number;  // grossSubtotal * discount%
  taxableAmount: number;   // grossSubtotal - discountAmount (also royalty base)
  taxAmount: number;       // taxableAmount * tax%
  grandTotal: number;      // Rounded rupee total
  paidAmount: number;      // Sum of payments
  balanceDue: number;      // Max(0, grandTotal - paidAmount)
  totalPieces: number;     // Total piece count (kg rounded up as 1 bundle each)
}
