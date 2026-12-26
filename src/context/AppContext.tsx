// App-wide state, localStorage persistence, role switching, and actions for all screens
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildInitialChallans,
  buildInitialPieces,
  buildInitialRoyaltyPayments,
  createInitialAppState,
  GARMENTS,
  INITIAL_INVENTORY,
  INITIAL_STOPS,
  ROLE_DEFINITIONS,
  WORKSHOP_STAGES,
} from '../data';
import { generatePiecesForOrder } from '../data/workshop';
import {
  AppState,
  Challan,
  Customer,
  DeliveryStop,
  InventoryItem,
  MenuKey,
  Order,
  OrderItem,
  PaymentMethod,
  RoleDefinition,
  RoleId,
  RoyaltyPayment,
  ServiceType,
  SpeedType,
  StaffMember,
  StopStatus,
  StopType,
  Store,
  WorkshopStage,
} from '../types';
import { EXPRESS_SURCHARGE_PERCENT } from '../utils/calculations';

const STORAGE_KEY = 'laundry_legend_demo_v1';

interface CreateOrderInput {
  storeId: string;
  customerId: string;
  items: OrderItem[];
  speed: SpeedType;
  discountPercent: number;
  taxPercent: number;
  dueDate: string;
  paymentPreference: PaymentMethod;
  paidNowAmount: number;
}

interface AppContextValue {
  state: AppState;
  retailStores: Store[];
  activeRole: RoleId;
  roleDefinition: RoleDefinition;
  activeStoreId: string; // 'all' or specific storeId
  activeMenu: MenuKey;
  selectedOrderId: string | null;
  globalSearch: string;
  activeStaffName: string;
  toastMessage: string | null;
  setActiveRole: (role: RoleId) => void;
  setActiveStoreId: (storeId: string) => void;
  navigate: (menu: MenuKey, orderId?: string | null) => void;
  setGlobalSearch: (query: string) => void;
  addCustomer: (input: { name: string; phone: string; address: string; storeId: string }) => {
    customer?: Customer;
    error?: string;
  };
  adjustCustomerWallet: (customerId: string, delta: number) => void;
  createOrder: (input: CreateOrderInput) => Order;
  recordPayment: (
    orderId: string,
    amount: number,
    method: Exclude<PaymentMethod, 'Pay at Delivery'>,
    note?: string,
  ) => void;
  cancelOrder: (orderId: string, reason: string) => void;
  createChallan: (
    storeId: string,
    direction: 'to_workshop' | 'to_store',
    tagIds: string[],
    note?: string,
  ) => Challan;
  receiveChallan: (challanId: string, receivedTagIds: string[], note?: string) => void;
  advancePieceStage: (
    tagId: string,
    targetStage?: WorkshopStage,
  ) => { ok: boolean; message: string; orderReady?: boolean };
  rewashPiece: (tagId: string, reason: string) => { ok: boolean; message: string };
  updateStoreRoyalty: (storeId: string, percent: number) => void;
  recordRoyaltyPayment: (
    storeId: string,
    month: string,
    amount: number,
    method: RoyaltyPayment['method'],
    note?: string,
  ) => void;
  updateStopStatus: (stopId: string, status: StopStatus, note?: string) => void;
  addStop: (input: {
    type: StopType;
    customerId: string;
    storeId: string;
    orderId?: string;
    timeSlot: string;
    address: string;
    phone: string;
  }) => void;
  adjustInventory: (itemId: string, delta: number) => void;
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'updatedAt'>) => void;
  updateGarmentPrice: (garmentId: string, service: ServiceType, price: number) => void;
  addStaffMember: (member: Omit<StaffMember, 'id'>) => void;
  resetDemoData: () => void;
  getStoreName: (storeId: string) => string;
  getCustomerById: (customerId: string) => Customer | undefined;
  showToast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

// Safely migrates any Phase 1 saved localStorage data to Phase 2 without losing user's orders
function loadSavedState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (parsed && Array.isArray(parsed.orders) && Array.isArray(parsed.customers) && Array.isArray(parsed.stores)) {
        const orders = parsed.orders;
        const pieces =
          Array.isArray(parsed.pieces) && parsed.pieces.length > 0
            ? parsed.pieces
            : buildInitialPieces(orders);
        const challans = Array.isArray(parsed.challans)
          ? parsed.challans
          : buildInitialChallans(pieces);
        const royaltyPayments = Array.isArray(parsed.royaltyPayments)
          ? parsed.royaltyPayments
          : buildInitialRoyaltyPayments(parsed.stores, orders);
        const stops = Array.isArray(parsed.stops) ? parsed.stops : INITIAL_STOPS;
        const inventory = Array.isArray(parsed.inventory) ? parsed.inventory : INITIAL_INVENTORY;
        const garments = Array.isArray(parsed.garments) ? parsed.garments : GARMENTS;
        const maxOrderNum = orders.reduce((m, o) => Math.max(m, o.orderNumber), 1000);

        return {
          stores: parsed.stores,
          staff: Array.isArray(parsed.staff) ? parsed.staff : createInitialAppState().staff,
          customers: parsed.customers,
          garments,
          orders,
          pieces,
          challans,
          royaltyPayments,
          stops,
          inventory,
          nextOrderNumber: parsed.nextOrderNumber ?? maxOrderNum + 1,
          nextChallanNumber: parsed.nextChallanNumber ?? 104,
        };
      }
    }
  } catch {
    // Fall back to fresh sample data if localStorage is invalid
  }
  return createInitialAppState();
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadSavedState());
  const [activeRole, setActiveRoleState] = useState<RoleId>('head_office');
  const [activeStoreId, setActiveStoreId] = useState<string>('all');
  const [activeMenu, setActiveMenu] = useState<MenuKey>('dashboard');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted browsing modes
    }
  }, [state]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const roleDefinition = useMemo(
    () => ROLE_DEFINITIONS.find((r) => r.id === activeRole) ?? ROLE_DEFINITIONS[0],
    [activeRole],
  );

  const retailStores = useMemo(
    () => state.stores.filter((s) => !s.isWorkshop),
    [state.stores],
  );

  const activeStaffName = useMemo(() => {
    const exactMatch = state.staff.find(
      (s) => s.role === activeRole && (activeStoreId === 'all' || s.storeId === activeStoreId),
    );
    if (exactMatch) return exactMatch.name;
    const roleMatch = state.staff.find((s) => s.role === activeRole);
    return roleMatch?.name ?? 'Staff User';
  }, [state.staff, activeRole, activeStoreId]);

  const showToast = (message: string) => setToastMessage(message);

  const setActiveRole = (role: RoleId) => {
    const def = ROLE_DEFINITIONS.find((r) => r.id === role) ?? ROLE_DEFINITIONS[0];
    setActiveRoleState(role);
    setActiveStoreId(def.defaultStoreId);
    setSelectedOrderId(null);
    if (!def.menus.includes(activeMenu)) {
      setActiveMenu(def.defaultMenu);
    }
    showToast(`Switched role to ${def.label}`);
  };

  const navigate = (menu: MenuKey, orderId: string | null = null) => {
    setActiveMenu(menu);
    setSelectedOrderId(orderId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getStoreName = (storeId: string) =>
    state.stores.find((s) => s.id === storeId)?.name ?? 'Unknown Store';

  const getCustomerById = (customerId: string) =>
    state.customers.find((c) => c.id === customerId);

  const addCustomer: AppContextValue['addCustomer'] = ({ name, phone, address, storeId }) => {
    const cleanPhone = phone.replace(/\s+/g, '');
    const exists = state.customers.find((c) => c.phone === cleanPhone);
    if (exists) {
      return { error: `A customer with phone ${cleanPhone} already exists (${exists.name}).` };
    }
    const newCustomer: Customer = {
      id: `cust-${Date.now()}`,
      name: name.trim(),
      phone: cleanPhone,
      address: address.trim() || 'Walk-in customer',
      preferredStoreId: storeId,
      walletBalance: 0,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      customers: [newCustomer, ...prev.customers],
    }));
    showToast(`Added customer ${newCustomer.name}`);
    return { customer: newCustomer };
  };

  const adjustCustomerWallet = (customerId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId
          ? { ...c, walletBalance: Math.max(0, Math.round(c.walletBalance + delta)) }
          : c,
      ),
    }));
    showToast(`Wallet updated by ₹${Math.abs(delta).toLocaleString('en-IN')}`);
  };

  const createOrder = (input: CreateOrderInput): Order => {
    const now = new Date().toISOString();
    const orderNumber = state.nextOrderNumber;
    const orderId = `LL-${orderNumber}`;
    const paidMethod: Exclude<PaymentMethod, 'Pay at Delivery'> =
      input.paymentPreference === 'Pay at Delivery' ? 'Cash' : input.paymentPreference;

    const payments =
      input.paidNowAmount > 0
        ? [
            {
              id: `pay-${orderNumber}-1`,
              amount: Math.round(input.paidNowAmount),
              method: paidMethod,
              date: now,
              note: 'Paid while creating order',
              staffName: activeStaffName,
            },
          ]
        : [];

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      storeId: input.storeId,
      customerId: input.customerId,
      items: input.items.map((item, idx) => ({
        ...item,
        id: `line-${idx + 1}`,
        readyPieces: 0,
      })),
      speed: input.speed,
      expressChargePercent: input.speed === 'Express' ? EXPRESS_SURCHARGE_PERCENT : 0,
      discountPercent: input.discountPercent,
      taxPercent: input.taxPercent,
      paymentPreference: input.paymentPreference,
      payments,
      status: 'New',
      createdAt: now,
      dueDate: input.dueDate,
      statusHistory: [
        {
          status: 'New',
          timestamp: now,
          staffName: activeStaffName,
          note: 'Order created at counter',
        },
      ],
      createdBy: activeStaffName,
    };

    // Immediately create piece-level barcode tags so the order appears in Workshop & Challans right away
    const newPieces = generatePiecesForOrder(newOrder, 'Pending Dispatch');

    setState((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
      pieces: [...newPieces, ...prev.pieces],
      nextOrderNumber: prev.nextOrderNumber + 1,
    }));

    return newOrder;
  };

  const recordPayment: AppContextValue['recordPayment'] = (orderId, amount, method, note) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          payments: [
            ...order.payments,
            {
              id: `pay-${order.orderNumber}-${Date.now()}`,
              amount: Math.round(amount),
              method,
              date: now,
              note: note?.trim() || 'Follow-up payment recorded',
              staffName: activeStaffName,
            },
          ],
        };
      }),
    }));
    showToast(`Recorded ₹${Math.round(amount).toLocaleString('en-IN')} payment for ${orderId}`);
  };

  const cancelOrder = (orderId: string, reason: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          status: 'Cancelled',
          cancelReason: reason.trim(),
          statusHistory: [
            ...order.statusHistory,
            {
              status: 'Cancelled',
              timestamp: now,
              staffName: activeStaffName,
              note: reason.trim(),
            },
          ],
        };
      }),
      // Remove pieces from workshop queue for cancelled order
      pieces: prev.pieces.filter((p) => p.orderId !== orderId),
    }));
    showToast(`Order ${orderId} cancelled`);
  };

  const createChallan: AppContextValue['createChallan'] = (storeId, direction, tagIds, note) => {
    const now = new Date().toISOString();
    const challan: Challan = {
      id: `CH-${state.nextChallanNumber}`,
      storeId,
      direction,
      tagIds,
      receivedTagIds: [],
      missingTagIds: [],
      status: 'Sent',
      createdAt: now,
      createdBy: activeStaffName,
      note: note?.trim(),
    };

    const touchedOrderIds = new Set<string>();
    setState((prev) => {
      const updatedPieces = prev.pieces.map((p) => {
        if (!tagIds.includes(p.tagId)) return p;
        touchedOrderIds.add(p.orderId);
        if (direction === 'to_workshop' && p.stage === 'Pending Dispatch') {
          return {
            ...p,
            stage: 'Received' as WorkshopStage,
            history: [
              ...p.history,
              {
                stage: 'Received' as WorkshopStage,
                timestamp: now,
                staffName: activeStaffName,
                note: `Dispatched on ${challan.id}`,
              },
            ],
          };
        }
        return p;
      });

      const updatedOrders = prev.orders.map((order) => {
        if (!touchedOrderIds.has(order.id) || order.status !== 'New') return order;
        if (direction !== 'to_workshop') return order;
        return {
          ...order,
          status: 'In Process' as const,
          statusHistory: [
            ...order.statusHistory,
            {
              status: 'In Process' as const,
              timestamp: now,
              staffName: activeStaffName,
              note: `Sent to Central Workshop via ${challan.id}`,
            },
          ],
        };
      });

      return {
        ...prev,
        challans: [challan, ...prev.challans],
        pieces: updatedPieces,
        orders: updatedOrders,
        nextChallanNumber: prev.nextChallanNumber + 1,
      };
    });

    showToast(`Challan ${challan.id} created with ${tagIds.length} piece(s)`);
    return challan;
  };

  const receiveChallan = (challanId: string, receivedTagIds: string[], note?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const updatedChallans = prev.challans.map((ch) => {
        if (ch.id !== challanId) return ch;
        const missingTagIds = ch.tagIds.filter((tag) => !receivedTagIds.includes(tag));
        const status =
          missingTagIds.length === 0 ? ('Received' as const) : ('Partially Received' as const);
        return {
          ...ch,
          receivedTagIds,
          missingTagIds,
          status,
          receivedAt: now,
          note: note?.trim() || ch.note,
        };
      });

      return { ...prev, challans: updatedChallans };
    });
    showToast(`Updated receiving count for ${challanId}`);
  };

  // Moves a garment piece forward one stage (or to a specified stage)
  // RULE: An order becomes Ready ONLY when ALL of its pieces are Ready!
  const advancePieceStage: AppContextValue['advancePieceStage'] = (tagId, targetStage) => {
    const cleanTag = tagId.trim().toUpperCase();
    const existing = state.pieces.find((p) => p.tagId.toUpperCase() === cleanTag);
    if (!existing) {
      return { ok: false, message: `Tag "${tagId}" not found.` };
    }

    let nextStage: WorkshopStage;
    if (targetStage) {
      nextStage = targetStage;
    } else if (existing.stage === 'Pending Dispatch') {
      nextStage = 'Received';
    } else {
      const idx = WORKSHOP_STAGES.indexOf(existing.stage);
      if (idx === -1 || idx >= WORKSHOP_STAGES.length - 1) {
        return { ok: false, message: `${existing.tagId} is already Ready.` };
      }
      nextStage = WORKSHOP_STAGES[idx + 1];
    }

    const now = new Date().toISOString();
    let orderBecameReady = false;

    setState((prev) => {
      const updatedPieces = prev.pieces.map((p) => {
        if (p.tagId !== existing.tagId) return p;
        return {
          ...p,
          stage: nextStage,
          history: [
            ...p.history,
            {
              stage: nextStage,
              timestamp: now,
              staffName: activeStaffName,
              note: `Moved to ${nextStage}`,
            },
          ],
        };
      });

      const orderPieces = updatedPieces.filter((p) => p.orderId === existing.orderId);
      const allReady = orderPieces.length > 0 && orderPieces.every((p) => p.stage === 'Ready');

      const updatedOrders = prev.orders.map((order) => {
        if (order.id !== existing.orderId || order.status === 'Cancelled' || order.status === 'Delivered') {
          return order;
        }
        if (allReady && order.status !== 'Ready') {
          orderBecameReady = true;
          return {
            ...order,
            status: 'Ready' as const,
            statusHistory: [
              ...order.statusHistory,
              {
                status: 'Ready' as const,
                timestamp: now,
                staffName: activeStaffName,
                note: 'All pieces passed Quality Check and are Ready',
              },
            ],
          };
        }
        if (!allReady && order.status === 'New' && nextStage !== 'Pending Dispatch') {
          return {
            ...order,
            status: 'In Process' as const,
            statusHistory: [
              ...order.statusHistory,
              {
                status: 'In Process' as const,
                timestamp: now,
                staffName: activeStaffName,
                note: `${existing.tagId} entered ${nextStage}`,
              },
            ],
          };
        }
        return order;
      });

      return { ...prev, pieces: updatedPieces, orders: updatedOrders };
    });

    const msg = orderBecameReady
      ? `${existing.tagId} is Ready — all pieces done, Order ${existing.orderId} is now READY!`
      : `${existing.tagId} moved to ${nextStage}`;
    showToast(msg);
    return { ok: true, message: msg, orderReady: orderBecameReady };
  };

  // Sends a garment piece back to Washing with a mandatory reason
  const rewashPiece: AppContextValue['rewashPiece'] = (tagId, reason) => {
    const cleanTag = tagId.trim().toUpperCase();
    const existing = state.pieces.find((p) => p.tagId.toUpperCase() === cleanTag);
    if (!existing) return { ok: false, message: `Tag "${tagId}" not found.` };
    if (!reason.trim()) return { ok: false, message: 'Please enter a rewash reason.' };

    const now = new Date().toISOString();
    setState((prev) => {
      const updatedPieces = prev.pieces.map((p) => {
        if (p.tagId !== existing.tagId) return p;
        return {
          ...p,
          stage: 'Washing' as WorkshopStage,
          rewashCount: p.rewashCount + 1,
          lastRewashReason: reason.trim(),
          history: [
            ...p.history,
            {
              stage: 'Rewash' as const,
              timestamp: now,
              staffName: activeStaffName,
              note: reason.trim(),
            },
          ],
        };
      });

      // Because not all pieces are Ready anymore, revert a Ready order back to In Process
      const updatedOrders = prev.orders.map((order) => {
        if (order.id !== existing.orderId || order.status !== 'Ready') return order;
        return {
          ...order,
          status: 'In Process' as const,
          statusHistory: [
            ...order.statusHistory,
            {
              status: 'In Process' as const,
              timestamp: now,
              staffName: activeStaffName,
              note: `Piece ${existing.tagId} sent for rewash: ${reason.trim()}`,
            },
          ],
        };
      });

      return { ...prev, pieces: updatedPieces, orders: updatedOrders };
    });

    const msg = `${existing.tagId} sent to Rewash (Washing)`;
    showToast(msg);
    return { ok: true, message: msg };
  };

  const updateStoreRoyalty = (storeId: string, percent: number) => {
    const clamped = Math.min(50, Math.max(0, Number(percent.toFixed(2))));
    setState((prev) => ({
      ...prev,
      stores: prev.stores.map((s) =>
        s.id === storeId ? { ...s, royaltyPercent: clamped } : s,
      ),
    }));
    showToast(`Updated royalty rate to ${clamped}%`);
  };

  const recordRoyaltyPayment: AppContextValue['recordRoyaltyPayment'] = (
    storeId,
    month,
    amount,
    method,
    note,
  ) => {
    const payment: RoyaltyPayment = {
      id: `roy-${Date.now()}`,
      storeId,
      month,
      amount: Math.round(amount),
      method,
      date: new Date().toISOString(),
      note: note?.trim() || 'Royalty settlement',
      staffName: activeStaffName,
    };
    setState((prev) => ({
      ...prev,
      royaltyPayments: [payment, ...prev.royaltyPayments],
    }));
    showToast(`Recorded ₹${Math.round(amount).toLocaleString('en-IN')} royalty payment`);
  };

  const updateStopStatus = (stopId: string, status: StopStatus, note?: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      stops: prev.stops.map((stop) =>
        stop.id === stopId
          ? { ...stop, status, note: note?.trim() || stop.note, updatedAt: now }
          : stop,
      ),
    }));
    showToast(`Stop marked as ${status}`);
  };

  const addStop: AppContextValue['addStop'] = (input) => {
    const newStop: DeliveryStop = {
      ...input,
      id: `stop-${Date.now()}`,
      status: 'Pending',
    };
    setState((prev) => ({
      ...prev,
      stops: [newStop, ...prev.stops],
    }));
    showToast(`Added ${input.type} stop`);
  };

  const adjustInventory = (itemId: string, delta: number) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) =>
        item.id === itemId
          ? { ...item, stock: Math.max(0, item.stock + delta), updatedAt: now }
          : item,
      ),
    }));
  };

  const addInventoryItem = (item: Omit<InventoryItem, 'id' | 'updatedAt'>) => {
    setState((prev) => ({
      ...prev,
      inventory: [
        { ...item, id: `inv-${Date.now()}`, updatedAt: new Date().toISOString() },
        ...prev.inventory,
      ],
    }));
    showToast(`Added ${item.name} to inventory`);
  };

  const updateGarmentPrice = (garmentId: string, service: ServiceType, price: number) => {
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) =>
        g.id === garmentId
          ? { ...g, prices: { ...g.prices, [service]: Math.max(0, Math.round(price)) } }
          : g,
      ),
    }));
    showToast('Price list updated');
  };

  const addStaffMember = (member: Omit<StaffMember, 'id'>) => {
    setState((prev) => ({
      ...prev,
      staff: [...prev.staff, { ...member, id: `staff-${Date.now()}` }],
    }));
    showToast(`Added staff member ${member.name}`);
  };

  const resetDemoData = () => {
    const fresh = createInitialAppState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
    setActiveRoleState('head_office');
    setActiveStoreId('all');
    setActiveMenu('dashboard');
    setSelectedOrderId(null);
    setGlobalSearch('');
    showToast('Demo data reset to starting sample.');
  };

  return (
    <AppContext.Provider
      value={{
        state,
        retailStores,
        activeRole,
        roleDefinition,
        activeStoreId,
        activeMenu,
        selectedOrderId,
        globalSearch,
        activeStaffName,
        toastMessage,
        setActiveRole,
        setActiveStoreId,
        navigate,
        setGlobalSearch,
        addCustomer,
        adjustCustomerWallet,
        createOrder,
        recordPayment,
        cancelOrder,
        createChallan,
        receiveChallan,
        advancePieceStage,
        rewashPiece,
        updateStoreRoyalty,
        recordRoyaltyPayment,
        updateStopStatus,
        addStop,
        adjustInventory,
        addInventoryItem,
        updateGarmentPrice,
        addStaffMember,
        resetDemoData,
        getStoreName,
        getCustomerById,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
