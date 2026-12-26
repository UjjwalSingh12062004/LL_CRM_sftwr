// Screen 2: New Order builder with customer lookup, service tabs, garment cards, fixed bill panel, validation & WhatsApp preview
import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ADD_ON_OPTIONS, getServiceLabel, SERVICE_TABS } from '../data';
import { Customer, Garment, Order, OrderItem, PaymentMethod, ServiceType, SpeedType } from '../types';
import {
  calculateBillTotals,
  DEFAULT_TAX_PERCENT,
  EXPRESS_SURCHARGE_PERCENT,
  getCustomerSummary,
  getLineTotal,
} from '../utils/calculations';
import { formatDate, formatINR, formatPhone, toDateInputValue } from '../utils/format';
import { validateDiscount, validatePaymentAmount, validatePhone } from '../utils/validation';
import { GarmentIcon } from '../components/ui/GarmentIcon';

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Card', 'Pay at Delivery'];

export function NewOrderPage() {
  const {
    state,
    retailStores,
    activeStoreId,
    addCustomer,
    createOrder,
    navigate,
    getStoreName,
    showToast,
  } = useApp();

  // Store where the order will be saved (Head Office can pick a store if "All Stores" is active)
  const [selectedStoreId, setSelectedStoreId] = useState<string>(
    activeStoreId !== 'all' ? activeStoreId : retailStores[0]?.id ?? 'store-indira',
  );
  const orderStoreId = activeStoreId !== 'all' ? activeStoreId : selectedStoreId;

  // Customer picker state
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustErrors, setNewCustErrors] = useState<{ name?: string; phone?: string; general?: string }>({});

  // Service & garment catalog state
  const [activeService, setActiveService] = useState<ServiceType>('dry_clean');
  const [garmentSearch, setGarmentSearch] = useState('');

  // Bill state
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [speed, setSpeed] = useState<SpeedType>('Regular');
  const [discountRaw, setDiscountRaw] = useState('0');
  const [taxRaw, setTaxRaw] = useState(String(DEFAULT_TAX_PERCENT));
  const [dueDate, setDueDate] = useState(toDateInputValue(2));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [paidAmountRaw, setPaidAmountRaw] = useState('0');
  const [paidAmountTouched, setPaidAmountTouched] = useState(false);

  // Save & validation errors
  const [formErrors, setFormErrors] = useState<{
    customer?: string;
    cart?: string;
    discount?: string;
    tax?: string;
    payment?: string;
    dueDate?: string;
  }>({});

  // Success modal state (with WhatsApp preview)
  const [savedOrder, setSavedOrder] = useState<Order | null>(null);

  // Matching customers for phone/name search
  const customerMatches = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return state.customers.slice(0, 5);
    return state.customers
      .filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q.replace(/\s+/g, '')))
      .slice(0, 6);
  }, [customerSearch, state.customers]);

  const selectedCustomer: Customer | undefined = useMemo(
    () => state.customers.find((c) => c.id === selectedCustomerId),
    [state.customers, selectedCustomerId],
  );

  const selectedCustomerSummary = useMemo(() => {
    if (!selectedCustomer) return null;
    return getCustomerSummary(selectedCustomer.id, state.orders);
  }, [selectedCustomer, state.orders]);

  // Garments shown in the currently selected service tab (reads live state.garments so Price List edits apply immediately)
  const visibleGarments = useMemo(() => {
    const q = garmentSearch.trim().toLowerCase();
    return state.garments.filter((g) => {
      if (g.prices[activeService] === undefined) return false;
      if (!q) return true;
      return (
        g.nameEn.toLowerCase().includes(q) ||
        g.nameHi.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [state.garments, activeService, garmentSearch]);

  // Parse discount & tax safely for live totals preview
  const discountValue = Number(discountRaw);
  const taxValue = Number(taxRaw);
  const safeDiscount = Number.isNaN(discountValue) ? 0 : discountValue;
  const safeTax = Number.isNaN(taxValue) || taxValue < 0 ? 0 : taxValue;

  const baseTotals = useMemo(
    () =>
      calculateBillTotals({
        items: cart,
        speed,
        discountPercent: safeDiscount,
        taxPercent: safeTax,
        paidAmount: 0,
      }),
    [cart, speed, safeDiscount, safeTax],
  );

  // Effective paid amount (defaults to full total for Cash/UPI/Card until edited, or 0 for Pay at Delivery)
  const effectivePaidNow = useMemo(() => {
    if (paymentMethod === 'Pay at Delivery') return 0;
    if (!paidAmountTouched) return baseTotals.grandTotal;
    const val = Number(paidAmountRaw);
    return Number.isNaN(val) ? 0 : Math.max(0, Math.round(val));
  }, [paymentMethod, paidAmountTouched, paidAmountRaw, baseTotals.grandTotal]);

  const totals = useMemo(
    () =>
      calculateBillTotals({
        items: cart,
        speed,
        discountPercent: safeDiscount,
        taxPercent: safeTax,
        paidAmount: Math.min(effectivePaidNow, baseTotals.grandTotal),
      }),
    [cart, speed, safeDiscount, safeTax, effectivePaidNow, baseTotals.grandTotal],
  );

  // Real-time discount check so users see invalid discount immediately
  const liveDiscountError =
    discountRaw !== '' ? validateDiscount(discountRaw) : null;

  // Add a garment card click to the bill
  const handleAddGarment = (garment: Garment) => {
    const unitPrice = garment.prices[activeService];
    if (unitPrice === undefined) return;
    const step = garment.unit === 'kg' ? 1 : 1;

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.garmentId === garment.id && item.service === activeService,
      );
      if (existing) {
        return prev.map((item) =>
          item.id === existing.id
            ? { ...item, quantity: Number((item.quantity + step).toFixed(1)) }
            : item,
        );
      }
      const newItem: OrderItem = {
        id: `${garment.id}-${activeService}-${Date.now()}`,
        garmentId: garment.id,
        nameEn: garment.nameEn,
        nameHi: garment.nameHi,
        service: activeService,
        unit: garment.unit,
        unitPrice,
        quantity: garment.unit === 'kg' ? 2 : 1,
        colorNote: '',
        stainNote: '',
        addOns: [],
        addOnPerUnit: 0,
      };
      return [...prev, newItem];
    });
    setFormErrors((prev) => ({ ...prev, cart: undefined }));
  };

  const updateItemQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== itemId) return item;
          const step = item.unit === 'kg' ? 0.5 : 1;
          const nextQty = Number((item.quantity + delta * step).toFixed(1));
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0),
    );
  };

  const removeItem = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  };

  const updateItemField = (itemId: string, field: 'colorNote' | 'stainNote', value: string) => {
    setCart((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, [field]: value } : item)),
    );
  };

  const toggleAddOn = (itemId: string, addOnId: string) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const has = item.addOns.includes(addOnId);
        const nextAddOns = has
          ? item.addOns.filter((id) => id !== addOnId)
          : [...item.addOns, addOnId];
        const addOnPerUnit = nextAddOns.reduce((sum, id) => {
          const opt = ADD_ON_OPTIONS.find((o) => o.id === id);
          return sum + (opt?.price ?? 0);
        }, 0);
        return { ...item, addOns: nextAddOns, addOnPerUnit };
      }),
    );
  };

  const handleSpeedChange = (nextSpeed: SpeedType) => {
    setSpeed(nextSpeed);
    setDueDate(toDateInputValue(nextSpeed === 'Express' ? 1 : 2));
  };

  const handlePaymentMethodChange = (method: PaymentMethod) => {
    setPaymentMethod(method);
    if (method === 'Pay at Delivery') {
      setPaidAmountRaw('0');
      setPaidAmountTouched(true);
    } else {
      setPaidAmountTouched(false);
      setPaidAmountRaw(String(baseTotals.grandTotal));
    }
    setFormErrors((prev) => ({ ...prev, payment: undefined }));
  };

  // Validate and save a new customer inline
  const handleSaveNewCustomer = () => {
    const errors: { name?: string; phone?: string; general?: string } = {};
    if (!newCustName.trim()) {
      errors.name = 'Please enter customer name.';
    }
    const phoneErr = validatePhone(newCustPhone);
    if (phoneErr) {
      errors.phone = phoneErr;
    }

    if (Object.keys(errors).length > 0) {
      setNewCustErrors(errors);
      return;
    }

    const res = addCustomer({
      name: newCustName,
      phone: newCustPhone,
      address: newCustAddress,
      storeId: orderStoreId,
    });

    if (res.error) {
      setNewCustErrors({ phone: res.error });
      return;
    }

    if (res.customer) {
      setSelectedCustomerId(res.customer.id);
      setCustomerSearch('');
      setNewCustName('');
      setNewCustPhone('');
      setNewCustAddress('');
      setNewCustErrors({});
      setShowAddCustomer(false);
      setFormErrors((prev) => ({ ...prev, customer: undefined }));
    }
  };

  // Validate and save the order
  const handleSaveOrder = () => {
    const errors: typeof formErrors = {};

    if (!selectedCustomer) {
      errors.customer = 'Please select or add a customer before saving.';
    }
    if (cart.length === 0) {
      errors.cart = 'Bill is empty. Add at least one garment to save the order.';
    }
    const discErr = validateDiscount(discountRaw);
    if (discErr) {
      errors.discount = discErr;
    }
    if (taxRaw.trim() === '' || Number.isNaN(taxValue) || taxValue < 0 || taxValue > 50) {
      errors.tax = 'Enter a valid tax % between 0 and 50.';
    }
    if (!dueDate) {
      errors.dueDate = 'Please choose a delivery date.';
    }
    if (paymentMethod !== 'Pay at Delivery' && paidAmountTouched) {
      const payErr = validatePaymentAmount(paidAmountRaw, baseTotals.grandTotal, true);
      if (payErr) {
        errors.payment = payErr;
      }
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const order = createOrder({
      storeId: orderStoreId,
      customerId: selectedCustomer!.id,
      items: cart,
      speed,
      discountPercent: Number(discountRaw),
      taxPercent: Number(taxRaw),
      dueDate,
      paymentPreference: paymentMethod,
      paidNowAmount: paymentMethod === 'Pay at Delivery' ? 0 : effectivePaidNow,
    });

    setSavedOrder(order);
    showToast(`Order ${order.id} saved!`);
  };

  const handleStartFresh = () => {
    setSavedOrder(null);
    setCart([]);
    setExpandedItemId(null);
    setDiscountRaw('0');
    setTaxRaw(String(DEFAULT_TAX_PERCENT));
    setSpeed('Regular');
    setDueDate(toDateInputValue(2));
    setPaymentMethod('UPI');
    setPaidAmountRaw('0');
    setPaidAmountTouched(false);
    setFormErrors({});
  };

  // Build WhatsApp message text for preview modal
  const whatsappPreviewText = useMemo(() => {
    if (!savedOrder) return '';
    const cust = state.customers.find((c) => c.id === savedOrder.customerId);
    const savedTotals = calculateBillTotals({
      items: savedOrder.items,
      speed: savedOrder.speed,
      discountPercent: savedOrder.discountPercent,
      taxPercent: savedOrder.taxPercent,
      paidAmount: savedOrder.payments.reduce((s, p) => s + p.amount, 0),
    });
    const itemLines = savedOrder.items
      .map(
        (item) =>
          `• ${item.nameEn} (${getServiceLabel(item.service)}) × ${item.quantity}${
            item.unit === 'kg' ? ' kg' : ''
          } — ${formatINR(getLineTotal(item))}`,
      )
      .join('\n');

    return [
      `Namaste ${cust?.name ?? 'Customer'}! 🙏`,
      `Thank you for choosing *Laundry Legend (${getStoreName(savedOrder.storeId)})*.`,
      '',
      `🧾 Order ID: *${savedOrder.id}*`,
      `⚡ Service: ${savedOrder.speed}`,
      `📅 Ready by: ${formatDate(savedOrder.dueDate)}`,
      '',
      itemLines,
      '',
      savedOrder.discountPercent > 0
        ? `Discount (${savedOrder.discountPercent}%): -${formatINR(savedTotals.discountAmount)}`
        : null,
      `GST (${savedOrder.taxPercent}%): ${formatINR(savedTotals.taxAmount)}`,
      `*Total: ${formatINR(savedTotals.grandTotal)}*`,
      `Paid: ${formatINR(savedTotals.paidAmount)}`,
      savedTotals.balanceDue > 0
        ? `*Balance Due: ${formatINR(savedTotals.balanceDue)}*`
        : `Payment Status: Paid in full ✅`,
      '',
      'We will message you as soon as your clothes are ready!',
    ]
      .filter((line) => line !== null)
      .join('\n');
  }, [savedOrder, state.customers, getStoreName]);

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-dark">New Order</h1>
          <p className="text-sm text-gray-500">
            Select a customer, pick garments, review the bill, and save in seconds.
          </p>
        </div>

        {/* Store picker shown when Head Office is viewing All Stores */}
        {activeStoreId === 'all' && (
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm whitespace-nowrap shrink-0 self-start sm:self-auto">
            <span className="text-gray-500 text-xs font-medium">Order Store:</span>
            <select
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="bg-transparent font-semibold text-brand-dark outline-none cursor-pointer whitespace-nowrap"
            >
              {retailStores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main 2-column grid: left = customer & garments, right = sticky bill */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* LEFT SIDE */}
        <div className="space-y-5 lg:col-span-7 xl:col-span-8">
          {/* Step 1: Customer Finder */}
          <section className="card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-brand-dark">1. Customer</h2>
              <button
                type="button"
                onClick={() => {
                  setShowAddCustomer((v) => !v);
                  setNewCustErrors({});
                }}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                <UserPlus className="h-4 w-4 text-brand" />
                {showAddCustomer ? 'Close form' : 'Add new customer'}
              </button>
            </div>

            {formErrors.customer && (
              <p className="mb-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {formErrors.customer}
              </p>
            )}

            {/* Add New Customer inline form */}
            {showAddCustomer && (
              <div className="mb-4 rounded-xl border border-brand-light/60 bg-brand-soft/60 p-4 space-y-3 animate-fade-in">
                <p className="text-sm font-semibold text-brand-dark">New Customer Details</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Full Name *</label>
                    <input
                      type="text"
                      value={newCustName}
                      onChange={(e) => {
                        setNewCustName(e.target.value);
                        setNewCustErrors((p) => ({ ...p, name: undefined }));
                      }}
                      placeholder="e.g. Rohan Verma"
                      className="input-field"
                    />
                    {newCustErrors.name && (
                      <p className="mt-1 text-xs font-medium text-red-600">{newCustErrors.name}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Phone (10 digits) *
                    </label>
                    <input
                      type="tel"
                      value={newCustPhone}
                      onChange={(e) => {
                        setNewCustPhone(e.target.value);
                        setNewCustErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      placeholder="e.g. 9876543210"
                      maxLength={12}
                      className="input-field"
                    />
                    {newCustErrors.phone && (
                      <p className="mt-1 text-xs font-medium text-red-600">{newCustErrors.phone}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Address (optional)</label>
                  <input
                    type="text"
                    value={newCustAddress}
                    onChange={(e) => setNewCustAddress(e.target.value)}
                    placeholder="House / Street / Area"
                    className="input-field"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddCustomer(false)}
                    className="btn-secondary py-2 px-3 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNewCustomer}
                    className="btn-primary py-2 px-4 text-xs"
                  >
                    Save Customer
                  </button>
                </div>
              </div>
            )}

            {/* Selected customer summary card */}
            {selectedCustomer && selectedCustomerSummary ? (
              <div className="flex flex-col gap-3 rounded-xl border border-brand-light bg-brand-soft p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-base font-bold text-brand-dark">{selectedCustomer.name}</p>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-brand-dark border border-brand-light/50">
                      {formatPhone(selectedCustomer.phone)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-0.5">{selectedCustomer.address}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="rounded-lg bg-white px-3 py-1.5 text-center border border-gray-100">
                    <p className="text-[10px] uppercase text-gray-400">Past Orders</p>
                    <p className="text-sm font-bold text-brand-dark">
                      {selectedCustomerSummary.totalOrders}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white px-3 py-1.5 text-center border border-gray-100">
                    <p className="text-[10px] uppercase text-gray-400">Dues</p>
                    <p
                      className={`text-sm font-bold ${
                        selectedCustomerSummary.totalDues > 0 ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatINR(selectedCustomerSummary.totalDues)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white px-3 py-1.5 text-center border border-gray-100">
                    <p className="text-[10px] uppercase text-gray-400 flex items-center gap-1 justify-center">
                      <Wallet className="h-3 w-3 text-brand" /> Wallet
                    </p>
                    <p className="text-sm font-bold text-brand-dark">
                      {formatINR(selectedCustomer.walletBalance)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCustomerId('')}
                    className="rounded-lg p-1.5 text-gray-500 hover:bg-white hover:text-red-600"
                    title="Change customer"
                    aria-label="Change customer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Find customer by phone (e.g. 9000000001) or name..."
                    className="input-field pl-9"
                  />
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {customerMatches.map((cust) => {
                    const summary = getCustomerSummary(cust.id, state.orders);
                    return (
                      <button
                        key={cust.id}
                        type="button"
                        onClick={() => {
                          setSelectedCustomerId(cust.id);
                          setFormErrors((p) => ({ ...p, customer: undefined }));
                        }}
                        className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-left transition hover:border-brand hover:bg-brand-soft/60"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">{cust.name}</p>
                          <p className="text-xs text-gray-500">{formatPhone(cust.phone)}</p>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <p className="text-[11px] text-gray-500">{summary.totalOrders} orders</p>
                          {summary.totalDues > 0 && (
                            <p className="text-[11px] font-semibold text-amber-700">
                              {formatINR(summary.totalDues)} due
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                  {customerMatches.length === 0 && (
                    <p className="col-span-full py-3 text-center text-xs text-gray-500">
                      No customer found. Click <strong>&quot;Add new customer&quot;</strong> above.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Step 2: Services & Garment Cards */}
          <section className="card p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-brand-dark">2. Choose Service & Garments</h2>

              {/* Garment search box */}
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={garmentSearch}
                  onChange={(e) => setGarmentSearch(e.target.value)}
                  placeholder="Search garment (Shirt / शर्ट)..."
                  className="input-field py-2 pl-9 text-xs sm:text-sm"
                />
              </div>
            </div>

            {/* Service Tabs */}
            <div className="mb-4 flex flex-wrap gap-2">
              {SERVICE_TABS.map((tab) => {
                const active = activeService === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveService(tab.key)}
                    className={`rounded-xl border px-3.5 py-2 text-left transition ${
                      active
                        ? 'border-brand bg-brand-soft text-brand-dark shadow-sm'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-brand-light hover:text-brand-dark'
                    }`}
                  >
                    <p className="text-sm font-semibold leading-tight">{tab.label}</p>
                    <p className="text-[11px] text-gray-500">{tab.subtitle}</p>
                  </button>
                );
              })}
            </div>

            {/* Garment Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {visibleGarments.map((garment) => {
                const price = garment.prices[activeService] ?? 0;
                const inCart = cart.find(
                  (c) => c.garmentId === garment.id && c.service === activeService,
                );

                return (
                  <button
                    key={garment.id}
                    type="button"
                    onClick={() => handleAddGarment(garment)}
                    className={`group relative flex flex-col items-center rounded-2xl border p-3.5 text-center transition active:scale-[0.98] ${
                      inCart
                        ? 'border-brand bg-brand-soft shadow-sm'
                        : 'border-gray-200 bg-white hover:border-brand hover:bg-brand-soft/40'
                    }`}
                  >
                    {inCart && (
                      <span className="absolute right-2 top-2 inline-flex min-w-[24px] items-center justify-center rounded-full bg-brand-dark px-1.5 py-0.5 text-[11px] font-bold text-white">
                        {inCart.quantity}
                        {inCart.unit === 'kg' ? 'kg' : ''}
                      </span>
                    )}

                    <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand-dark transition group-hover:scale-105">
                      <GarmentIcon icon={garment.icon} className="h-7 w-7 text-brand-dark" />
                    </div>
                    <p className="text-sm font-semibold text-ink leading-tight">{garment.nameEn}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{garment.nameHi}</p>
                    <p className="mt-2 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-brand-dark border border-gray-100">
                      {formatINR(price)}
                      <span className="font-normal text-gray-400">/{garment.unit}</span>
                    </p>
                  </button>
                );
              })}
            </div>

            {visibleGarments.length === 0 && (
              <div className="py-10 text-center text-sm text-gray-500">
                No garments match &quot;{garmentSearch}&quot; in this service tab.
              </div>
            )}
          </section>
        </div>

        {/* RIGHT SIDE: Sticky Bill Panel (moves below garments on mobile) */}
        <aside className="card p-5 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-brand-dark">Order Bill</h2>
              <p className="text-xs text-gray-500">
                {getStoreName(orderStoreId)} · {cart.length} line{cart.length === 1 ? '' : 's'}
              </p>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-medium text-red-600 hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          {formErrors.cart && (
            <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
              {formErrors.cart}
            </p>
          )}

          {/* Line items */}
          {cart.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 bg-page/50 py-8 text-center">
              <p className="text-sm font-medium text-gray-600">No items added yet</p>
              <p className="text-xs text-gray-400 mt-1">Click a garment card to add it here.</p>
            </div>
          ) : (
            <ul className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
              {cart.map((item) => {
                const isExpanded = expandedItemId === item.id;
                return (
                  <li
                    key={item.id}
                    className="rounded-xl border border-gray-200 bg-white p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink leading-tight">
                          {item.nameEn}{' '}
                          <span className="text-xs font-normal text-gray-500">({item.nameHi})</span>
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {getServiceLabel(item.service)} · {formatINR(item.unitPrice)}/{item.unit}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="rounded-lg p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remove ${item.nameEn}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      {/* Quantity +/- */}
                      <div className="inline-flex items-center rounded-lg border border-gray-200 bg-page/60">
                        <button
                          type="button"
                          onClick={() => updateItemQty(item.id, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-ink hover:text-brand-dark"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[44px] text-center text-xs font-bold text-ink">
                          {item.quantity}
                          {item.unit === 'kg' ? ' kg' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateItemQty(item.id, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-ink hover:text-brand-dark"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                          className="text-[11px] font-medium text-brand-dark hover:underline"
                        >
                          {isExpanded ? 'Hide notes' : 'Notes / Add-ons'}
                        </button>
                        <span className="text-sm font-bold text-brand-dark">
                          {formatINR(getLineTotal(item))}
                        </span>
                      </div>
                    </div>

                    {/* Expandable Colour, Stain notes & Add-ons */}
                    {isExpanded && (
                      <div className="border-t border-gray-100 pt-2.5 space-y-2 animate-fade-in">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={item.colorNote}
                            onChange={(e) => updateItemField(item.id, 'colorNote', e.target.value)}
                            placeholder="Colour note"
                            className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs outline-none focus:border-brand"
                          />
                          <input
                            type="text"
                            value={item.stainNote}
                            onChange={(e) => updateItemField(item.id, 'stainNote', e.target.value)}
                            placeholder="Stain note"
                            className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs outline-none focus:border-brand"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ADD_ON_OPTIONS.map((opt) => {
                            const selected = item.addOns.includes(opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleAddOn(item.id, opt.id)}
                                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium transition ${
                                  selected
                                    ? 'border-brand bg-brand-soft text-brand-dark'
                                    : 'border-gray-200 bg-white text-gray-500 hover:border-brand-light'
                                }`}
                              >
                                {opt.label} +{formatINR(opt.price)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {/* Speed: Regular / Express + Delivery Date */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Speed</label>
              <div className="grid grid-cols-2 rounded-xl border border-gray-200 bg-page/60 p-0.5">
                {(['Regular', 'Express'] as SpeedType[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSpeedChange(s)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      speed === s
                        ? 'bg-brand-dark text-white shadow-sm'
                        : 'text-gray-600 hover:text-brand-dark'
                    }`}
                  >
                    {s === 'Express' ? 'Express' : 'Regular'}
                  </button>
                ))}
              </div>
              {speed === 'Express' && (
                <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-brand-dark">
                  <Sparkles className="h-3 w-3 text-brand" /> +{EXPRESS_SURCHARGE_PERCENT}% charge
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Delivery Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  setFormErrors((p) => ({ ...p, dueDate: undefined }));
                }}
                className="input-field py-1.5 text-xs"
              />
              {formErrors.dueDate && (
                <p className="mt-1 text-[11px] font-medium text-red-600">{formErrors.dueDate}</p>
              )}
            </div>
          </div>

          {/* Discount % and Tax % */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Discount %</label>
              <input
                type="number"
                value={discountRaw}
                onChange={(e) => {
                  setDiscountRaw(e.target.value);
                  setFormErrors((p) => ({ ...p, discount: undefined }));
                }}
                placeholder="0"
                className={`input-field py-2 text-sm ${
                  formErrors.discount || liveDiscountError ? 'border-red-400 focus:border-red-500' : ''
                }`}
              />
              {(formErrors.discount || liveDiscountError) && (
                <p className="mt-1 text-[11px] font-medium text-red-600">
                  {formErrors.discount ?? liveDiscountError}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Tax (GST) %</label>
              <input
                type="number"
                value={taxRaw}
                onChange={(e) => {
                  setTaxRaw(e.target.value);
                  setFormErrors((p) => ({ ...p, tax: undefined }));
                }}
                className="input-field py-2 text-sm"
              />
              {formErrors.tax && (
                <p className="mt-1 text-[11px] font-medium text-red-600">{formErrors.tax}</p>
              )}
            </div>
          </div>

          {/* Price breakdown */}
          <div className="rounded-xl bg-page/70 p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between text-gray-600">
              <span>Items subtotal</span>
              <span>{formatINR(totals.itemsSubtotal)}</span>
            </div>
            {totals.addOnsTotal > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>Add-ons</span>
                <span>+{formatINR(totals.addOnsTotal)}</span>
              </div>
            )}
            {totals.expressCharge > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>Express (+{EXPRESS_SURCHARGE_PERCENT}%)</span>
                <span>+{formatINR(totals.expressCharge)}</span>
              </div>
            )}
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discount ({safeDiscount}%)</span>
                <span>-{formatINR(totals.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>GST ({safeTax}%)</span>
              <span>+{formatINR(totals.taxAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold text-brand-dark">
              <span>Total</span>
              <span>{formatINR(totals.grandTotal)}</span>
            </div>
          </div>

          {/* Payment method & part payment */}
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-gray-600">Payment Mode</label>
            <div className="grid grid-cols-2 gap-1.5">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => handlePaymentMethodChange(method)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    paymentMethod === method
                      ? 'border-brand bg-brand-soft text-brand-dark'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-brand-light'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>

            {paymentMethod !== 'Pay at Delivery' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-gray-600">
                    Amount Paid Now (part payment allowed)
                  </label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPaidAmountTouched(true);
                        setPaidAmountRaw(String(Math.round(baseTotals.grandTotal / 2)));
                      }}
                      className="rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand-dark"
                    >
                      50%
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPaidAmountTouched(false);
                        setPaidAmountRaw(String(baseTotals.grandTotal));
                      }}
                      className="rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand-dark"
                    >
                      Full
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  value={paidAmountTouched ? paidAmountRaw : String(baseTotals.grandTotal)}
                  onChange={(e) => {
                    setPaidAmountTouched(true);
                    setPaidAmountRaw(e.target.value);
                    setFormErrors((p) => ({ ...p, payment: undefined }));
                  }}
                  className="input-field py-2 text-sm font-semibold"
                />
                {formErrors.payment && (
                  <p className="text-[11px] font-medium text-red-600">{formErrors.payment}</p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-white px-3 py-2 text-xs">
              <span className="text-gray-500">Balance Due</span>
              <span
                className={`text-sm font-bold ${
                  totals.balanceDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {formatINR(totals.balanceDue)}
              </span>
            </div>
          </div>

          {/* Save Order CTA */}
          <button
            type="button"
            onClick={handleSaveOrder}
            className="btn-primary w-full py-3 text-base"
          >
            Save Order · {formatINR(totals.grandTotal)}
          </button>
        </aside>
      </div>

      {/* Success & WhatsApp Message Preview Modal */}
      {savedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${savedOrder.id} saved`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
        >
          <div className="card w-full max-w-lg p-6 space-y-4 animate-fade-in">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-brand-dark">
                    Order {savedOrder.id} Saved!
                  </h3>
                  <p className="text-xs text-gray-500">
                    Added immediately to Orders, Dashboard & customer record.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleStartFresh}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* WhatsApp preview box (preview only) */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Message Preview (preview only)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(whatsappPreviewText);
                    showToast('WhatsApp message copied!');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-emerald-800 border border-emerald-200 hover:bg-emerald-50"
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-ink leading-relaxed bg-white rounded-xl p-3 border border-emerald-100 max-h-60 overflow-y-auto">
                {whatsappPreviewText}
              </pre>
            </div>

            <div className="flex flex-wrap gap-2.5 justify-end pt-1">
              <button type="button" onClick={handleStartFresh} className="btn-secondary">
                Create Another Order
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = savedOrder.id;
                  handleStartFresh();
                  navigate('orders', id);
                }}
                className="btn-primary"
              >
                Open Order {savedOrder.id}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
