// 30 sample orders across stores, stages, and dates (Today, 7 days, 30 days)
import { Order, OrderItem, OrderStatus, PaymentMethod, ServiceType, SpeedType } from '../types';
import { calculateBillTotals, DEFAULT_TAX_PERCENT, EXPRESS_SURCHARGE_PERCENT } from '../utils/calculations';
import { isoDaysAgo, toDateInputValue } from '../utils/format';
import { GARMENTS } from './garments';

interface OrderSeed {
  num: number;
  storeId: string;
  customerId: string;
  daysAgo: number;
  dueOffset: number; // relative to today (negative = overdue!)
  status: OrderStatus;
  speed: SpeedType;
  discount: number;
  paymentPreference: PaymentMethod;
  paidRatio: number; // 0 = unpaid, 0.5 = part, 1 = full
  paidMethod: Exclude<PaymentMethod, 'Pay at Delivery'>;
  staff: string;
  cancelReason?: string;
  lines: Array<{
    garmentId: string;
    service: ServiceType;
    qty: number;
    colorNote?: string;
    stainNote?: string;
    addOns?: string[];
  }>;
}

function makeItem(
  index: number,
  garmentId: string,
  service: ServiceType,
  qty: number,
  colorNote = '',
  stainNote = '',
  addOns: string[] = [],
): OrderItem {
  const g = GARMENTS.find((item) => item.id === garmentId) ?? GARMENTS[0];
  const unitPrice = g.prices[service] ?? Object.values(g.prices)[0] ?? 100;
  const addOnMap: Record<string, number> = {
    starch: 20,
    softener: 15,
    mothproof: 35,
    stain_care: 40,
  };
  const addOnPerUnit = addOns.reduce((sum, id) => sum + (addOnMap[id] ?? 0), 0);

  return {
    id: `line-${index + 1}`,
    garmentId: g.id,
    nameEn: g.nameEn,
    nameHi: g.nameHi,
    service,
    unit: g.unit,
    unitPrice,
    quantity: qty,
    colorNote,
    stainNote,
    addOns,
    addOnPerUnit,
    readyPieces: 0,
  };
}

const ORDER_SEEDS: OrderSeed[] = [
  // TODAY (5 orders)
  {
    num: 1001, storeId: 'store-indira', customerId: 'cust-1', daysAgo: 0, dueOffset: 2,
    status: 'New', speed: 'Regular', discount: 0, paymentPreference: 'UPI', paidRatio: 1, paidMethod: 'UPI',
    staff: 'Pooja Tiwari',
    lines: [
      { garmentId: 'g-shirt', service: 'dry_clean', qty: 3, colorNote: 'White, Sky Blue' },
      { garmentId: 'g-trouser', service: 'dry_clean', qty: 2, colorNote: 'Navy' },
    ],
  },
  {
    num: 1002, storeId: 'store-hazrat', customerId: 'cust-2', daysAgo: 0, dueOffset: 1,
    status: 'In Process', speed: 'Express', discount: 10, paymentPreference: 'Card', paidRatio: 0.5, paidMethod: 'Card',
    staff: 'Arvind Verma',
    lines: [
      { garmentId: 'g-saree', service: 'dry_clean', qty: 2, colorNote: 'Maroon silk', stainNote: 'Tea spot on pallu', addOns: ['stain_care'] },
      { garmentId: 'g-dupatta', service: 'dry_clean', qty: 2 },
    ],
  },
  {
    num: 1003, storeId: 'store-aliganj', customerId: 'cust-3', daysAgo: 0, dueOffset: 3,
    status: 'New', speed: 'Regular', discount: 0, paymentPreference: 'Pay at Delivery', paidRatio: 0, paidMethod: 'Cash',
    staff: 'Rahul Saxena',
    lines: [
      { garmentId: 'g-wash-fold-kg', service: 'wash_fold', qty: 4, addOns: ['softener'] },
      { garmentId: 'g-shoes', service: 'shoe_cleaning', qty: 1, colorNote: 'White sneakers' },
    ],
  },
  {
    num: 1004, storeId: 'store-gomti', customerId: 'cust-4', daysAgo: 0, dueOffset: 2,
    status: 'New', speed: 'Regular', discount: 5, paymentPreference: 'Cash', paidRatio: 1, paidMethod: 'Cash',
    staff: 'Meera Joshi',
    lines: [
      { garmentId: 'g-kurta', service: 'steam_press', qty: 4, addOns: ['starch'] },
      { garmentId: 'g-bedsheet', service: 'dry_clean', qty: 2 },
    ],
  },
  {
    num: 1005, storeId: 'store-hazrat', customerId: 'cust-5', daysAgo: 0, dueOffset: 1,
    status: 'In Process', speed: 'Express', discount: 0, paymentPreference: 'UPI', paidRatio: 0.6, paidMethod: 'UPI',
    staff: 'Arvind Verma',
    lines: [
      { garmentId: 'g-suit', service: 'dry_clean', qty: 1, colorNote: 'Charcoal 2-pc' },
      { garmentId: 'g-shirt', service: 'steam_press', qty: 3 },
    ],
  },

  // LAST 7 DAYS (12 orders — mix of Ready, Delivered, In Process, and Overdue)
  {
    num: 1006, storeId: 'store-indira', customerId: 'cust-6', daysAgo: 2, dueOffset: -1,
    status: 'In Process', speed: 'Regular', discount: 0, paymentPreference: 'UPI', paidRatio: 0.4, paidMethod: 'UPI',
    staff: 'Pooja Tiwari',
    lines: [
      { garmentId: 'g-blanket', service: 'dry_clean', qty: 2, colorNote: 'Grey double', addOns: ['mothproof'] },
      { garmentId: 'g-curtain', service: 'dry_clean', qty: 2 },
    ],
  },
  {
    num: 1007, storeId: 'store-gomti', customerId: 'cust-7', daysAgo: 1, dueOffset: 1,
    status: 'Ready', speed: 'Regular', discount: 0, paymentPreference: 'Pay at Delivery', paidRatio: 0, paidMethod: 'Cash',
    staff: 'Meera Joshi',
    lines: [
      { garmentId: 'g-blazer', service: 'dry_clean', qty: 2, colorNote: 'Navy & Black' },
      { garmentId: 'g-jeans', service: 'dry_clean', qty: 2 },
    ],
  },
  {
    num: 1008, storeId: 'store-aliganj', customerId: 'cust-8', daysAgo: 3, dueOffset: -2,
    status: 'Ready', speed: 'Regular', discount: 10, paymentPreference: 'Cash', paidRatio: 0.5, paidMethod: 'Cash',
    staff: 'Rahul Saxena',
    lines: [
      { garmentId: 'g-saree', service: 'dry_clean', qty: 1, colorNote: 'Mustard zari' },
      { garmentId: 'g-dress', service: 'dry_clean', qty: 1 },
    ],
  },
  {
    num: 1009, storeId: 'store-hazrat', customerId: 'cust-9', daysAgo: 2, dueOffset: 0,
    status: 'Delivered', speed: 'Regular', discount: 0, paymentPreference: 'UPI', paidRatio: 1, paidMethod: 'UPI',
    staff: 'Arvind Verma',
    lines: [
      { garmentId: 'g-shirt', service: 'steam_press', qty: 5 },
      { garmentId: 'g-trouser', service: 'steam_press', qty: 3 },
    ],
  },
  {
    num: 1010, storeId: 'store-indira', customerId: 'cust-10', daysAgo: 4, dueOffset: -1,
    status: 'Delivered', speed: 'Regular', discount: 5, paymentPreference: 'Card', paidRatio: 1, paidMethod: 'Card',
    staff: 'Pooja Tiwari',
    lines: [
      { garmentId: 'g-carpet', service: 'dry_clean', qty: 1, colorNote: 'Beige 5x7' },
      { garmentId: 'g-curtain', service: 'dry_clean', qty: 3 },
    ],
  },
  {
    num: 1011, storeId: 'store-gomti', customerId: 'cust-11', daysAgo: 3, dueOffset: 1,
    status: 'In Process', speed: 'Regular', discount: 0, paymentPreference: 'Cash', paidRatio: 0.3, paidMethod: 'Cash',
    staff: 'Meera Joshi',
    lines: [
      { garmentId: 'g-sweater', service: 'dry_clean', qty: 3, colorNote: 'Olive, Cream' },
      { garmentId: 'g-jacket', service: 'dry_clean', qty: 1, stainNote: 'Collar oil mark', addOns: ['stain_care'] },
    ],
  },
  {
    num: 1012, storeId: 'store-aliganj', customerId: 'cust-12', daysAgo: 5, dueOffset: -2,
    status: 'In Process', speed: 'Regular', discount: 0, paymentPreference: 'Pay at Delivery', paidRatio: 0, paidMethod: 'UPI',
    staff: 'Rahul Saxena',
    lines: [
      { garmentId: 'g-lehenga', service: 'dry_clean', qty: 1, colorNote: 'Red bridal', addOns: ['mothproof'] },
      { garmentId: 'g-sherwani', service: 'dry_clean', qty: 1, colorNote: 'Ivory' },
    ],
  },
  {
    num: 1013, storeId: 'store-hazrat', customerId: 'cust-13', daysAgo: 4, dueOffset: 0,
    status: 'Ready', speed: 'Regular', discount: 0, paymentPreference: 'Card', paidRatio: 1, paidMethod: 'Card',
    staff: 'Arvind Verma',
    lines: [
      { garmentId: 'g-sneakers', service: 'shoe_cleaning', qty: 2, colorNote: 'Running shoes' },
      { garmentId: 'g-leather-bag', service: 'shoe_cleaning', qty: 1, colorNote: 'Tan tote' },
    ],
  },
  {
    num: 1014, storeId: 'store-indira', customerId: 'cust-14', daysAgo: 5, dueOffset: -3,
    status: 'Ready', speed: 'Regular', discount: 0, paymentPreference: 'UPI', paidRatio: 0.5, paidMethod: 'UPI',
    staff: 'Pooja Tiwari',
    lines: [
      { garmentId: 'g-wash-fold-kg', service: 'wash_fold', qty: 6, addOns: ['softener'] },
      { garmentId: 'g-towel', service: 'dry_clean', qty: 3 },
    ],
  },
  {
    num: 1015, storeId: 'store-gomti', customerId: 'cust-15', daysAgo: 6, dueOffset: -2,
    status: 'Delivered', speed: 'Express', discount: 10, paymentPreference: 'Card', paidRatio: 1, paidMethod: 'Card',
    staff: 'Meera Joshi',
    lines: [
      { garmentId: 'g-suit', service: 'dry_clean', qty: 2 },
      { garmentId: 'g-shirt', service: 'dry_clean', qty: 4 },
    ],
  },
  {
    num: 1016, storeId: 'store-aliganj', customerId: 'cust-1', daysAgo: 6, dueOffset: -1,
    status: 'Delivered', speed: 'Regular', discount: 0, paymentPreference: 'UPI', paidRatio: 1, paidMethod: 'UPI',
    staff: 'Rahul Saxena',
    lines: [
      { garmentId: 'g-bedsheet', service: 'dry_clean', qty: 3 },
      { garmentId: 'g-pillow', service: 'dry_clean', qty: 6 },
    ],
  },
  {
    num: 1017, storeId: 'store-hazrat', customerId: 'cust-4', daysAgo: 1, dueOffset: 2,
    status: 'New', speed: 'Regular', discount: 0, paymentPreference: 'UPI', paidRatio: 1, paidMethod: 'UPI',
    staff: 'Arvind Verma',
    lines: [
      { garmentId: 'g-coat', service: 'dry_clean', qty: 1, colorNote: 'Camel wool' },
      { garmentId: 'g-sweater', service: 'dry_clean', qty: 2 },
    ],
  },

  // 8 TO 30 DAYS AGO (13 orders — mostly Delivered, 1 Cancelled, a couple overdue/unpaid)
  {
    num: 1018, storeId: 'store-indira', customerId: 'cust-2', daysAgo: 9, dueOffset: -5,
    status: 'Delivered', speed: 'Regular', discount: 5, paymentPreference: 'Cash', paidRatio: 1, paidMethod: 'Cash',
    staff: 'Pooja Tiwari',
    lines: [
      { garmentId: 'g-saree', service: 'dry_clean', qty: 3 },
      { garmentId: 'g-kurta', service: 'dry_clean', qty: 2 },
    ],
  },
  {
    num: 1019, storeId: 'store-gomti', customerId: 'cust-3', daysAgo: 11, dueOffset: -7,
    status: 'Delivered', speed: 'Regular', discount: 0, paymentPreference: 'UPI', paidRatio: 1, paidMethod: 'UPI',
    staff: 'Meera Joshi',
    lines: [
      { garmentId: 'g-blanket', service: 'dry_clean', qty: 3, addOns: ['mothproof'] },
    ],
  },
  {
    num: 1020, storeId: 'store-hazrat', customerId: 'cust-6', daysAgo: 12, dueOffset: -8,
    status: 'Delivered', speed: 'Regular', discount: 0, paymentPreference: 'Card', paidRatio: 0.7, paidMethod: 'Card',
    staff: 'Arvind Verma',
    lines: [
      { garmentId: 'g-sherwani', service: 'dry_clean', qty: 1 },
      { garmentId: 'g-lehenga', service: 'dry_clean', qty: 1 },
    ],
  },
  {
    num: 1021, storeId: 'store-aliganj', customerId: 'cust-7', daysAgo: 14, dueOffset: -10,
    status: 'Delivered', speed: 'Regular', discount: 0, paymentPreference: 'Cash', paidRatio: 1, paidMethod: 'Cash',
    staff: 'Rahul Saxena',
    lines: [
      { garmentId: 'g-wash-fold-kg', service: 'wash_fold', qty: 8 },
      { garmentId: 'g-tshirt', service: 'steam_press', qty: 5 },
    ],
  },
  {
    num: 1022, storeId: 'store-indira', customerId: 'cust-8', daysAgo: 15, dueOffset: -11,
    status: 'Cancelled', speed: 'Regular', discount: 0, paymentPreference: 'Pay at Delivery', paidRatio: 0, paidMethod: 'Cash',
    staff: 'Pooja Tiwari',
    cancelReason: 'Customer travelling out of town and requested cancellation.',
    lines: [
      { garmentId: 'g-curtain', service: 'dry_clean', qty: 4 },
    ],
  },
  {
    num: 1023, storeId: 'store-gomti', customerId: 'cust-9', daysAgo: 17, dueOffset: -12,
    status: 'Delivered', speed: 'Express', discount: 10, paymentPreference: 'UPI', paidRatio: 1, paidMethod: 'UPI',
    staff: 'Meera Joshi',
    lines: [
      { garmentId: 'g-suit', service: 'dry_clean', qty: 2 },
      { garmentId: 'g-blazer', service: 'dry_clean', qty: 1 },
    ],
  },
  {
    num: 1024, storeId: 'store-hazrat', customerId: 'cust-10', daysAgo: 19, dueOffset: -14,
    status: 'Delivered', speed: 'Regular', discount: 0, paymentPreference: 'Card', paidRatio: 1, paidMethod: 'Card',
    staff: 'Arvind Verma',
    lines: [
      { garmentId: 'g-carpet', service: 'dry_clean', qty: 2 },
    ],
  },
  {
    num: 1025, storeId: 'store-aliganj', customerId: 'cust-11', daysAgo: 21, dueOffset: -16,
    status: 'Delivered', speed: 'Regular', discount: 0, paymentPreference: 'UPI', paidRatio: 0.6, paidMethod: 'UPI',
    staff: 'Rahul Saxena',
    lines: [
      { garmentId: 'g-jacket', service: 'dry_clean', qty: 2 },
      { garmentId: 'g-jeans', service: 'dry_clean', qty: 4 },
    ],
  },
  {
    num: 1026, storeId: 'store-indira', customerId: 'cust-12', daysAgo: 23, dueOffset: -19,
    status: 'Delivered', speed: 'Regular', discount: 5, paymentPreference: 'Cash', paidRatio: 1, paidMethod: 'Cash',
    staff: 'Pooja Tiwari',
    lines: [
      { garmentId: 'g-bedsheet', service: 'dry_clean', qty: 4 },
      { garmentId: 'g-towel', service: 'dry_clean', qty: 4 },
    ],
  },
  {
    num: 1027, storeId: 'store-gomti', customerId: 'cust-13', daysAgo: 24, dueOffset: -20,
    status: 'Delivered', speed: 'Regular', discount: 0, paymentPreference: 'Card', paidRatio: 1, paidMethod: 'Card',
    staff: 'Meera Joshi',
    lines: [
      { garmentId: 'g-shoes', service: 'shoe_cleaning', qty: 2 },
      { garmentId: 'g-leather-bag', service: 'shoe_cleaning', qty: 1 },
    ],
  },
  {
    num: 1028, storeId: 'store-hazrat', customerId: 'cust-14', daysAgo: 26, dueOffset: -22,
    status: 'Delivered', speed: 'Regular', discount: 0, paymentPreference: 'UPI', paidRatio: 1, paidMethod: 'UPI',
    staff: 'Arvind Verma',
    lines: [
      { garmentId: 'g-saree', service: 'dry_clean', qty: 2 },
      { garmentId: 'g-dress', service: 'dry_clean', qty: 2 },
    ],
  },
  {
    num: 1029, storeId: 'store-aliganj', customerId: 'cust-15', daysAgo: 27, dueOffset: -23,
    status: 'Delivered', speed: 'Regular', discount: 10, paymentPreference: 'Cash', paidRatio: 1, paidMethod: 'Cash',
    staff: 'Rahul Saxena',
    lines: [
      { garmentId: 'g-shirt', service: 'dry_clean', qty: 6 },
      { garmentId: 'g-trouser', service: 'dry_clean', qty: 4 },
    ],
  },
  {
    num: 1030, storeId: 'store-indira', customerId: 'cust-5', daysAgo: 29, dueOffset: -25,
    status: 'Delivered', speed: 'Regular', discount: 0, paymentPreference: 'UPI', paidRatio: 1, paidMethod: 'UPI',
    staff: 'Pooja Tiwari',
    lines: [
      { garmentId: 'g-coat', service: 'dry_clean', qty: 1 },
      { garmentId: 'g-blanket', service: 'dry_clean', qty: 1 },
    ],
  },
];

export function buildInitialOrders(): Order[] {
  return ORDER_SEEDS.map((seed, idx) => {
    const items = seed.lines.map((line, lIdx) =>
      makeItem(
        lIdx,
        line.garmentId,
        line.service,
        line.qty,
        line.colorNote ?? '',
        line.stainNote ?? '',
        line.addOns ?? [],
      ),
    );

    const totals = calculateBillTotals({
      items,
      speed: seed.speed,
      discountPercent: seed.discount,
      taxPercent: DEFAULT_TAX_PERCENT,
      paidAmount: 0,
    });

    const createdAt = isoDaysAgo(seed.daysAgo, 10 + (idx % 7), (idx * 13) % 60);
    const paidAmount = Math.round(totals.grandTotal * seed.paidRatio);

    const payments =
      paidAmount > 0
        ? [
            {
              id: `pay-${seed.num}-1`,
              amount: paidAmount,
              method: seed.paidMethod,
              date: createdAt,
              note: seed.paidRatio === 1 ? 'Full payment at counter' : 'Advance part payment',
              staffName: seed.staff,
            },
          ]
        : [];

    const history = [
      {
        status: 'New' as OrderStatus,
        timestamp: createdAt,
        staffName: seed.staff,
        note: 'Order created at counter',
      },
    ];

    if (seed.status === 'In Process' || seed.status === 'Ready' || seed.status === 'Delivered') {
      history.push({
        status: 'In Process',
        timestamp: isoDaysAgo(Math.max(0, seed.daysAgo - 1), 13, 15),
        staffName: 'Suresh Yadav',
        note: 'Sent to Central Workshop',
      });
    }
    if (seed.status === 'Ready' || seed.status === 'Delivered') {
      history.push({
        status: 'Ready',
        timestamp: isoDaysAgo(Math.max(0, seed.daysAgo - 1), 17, 40),
        staffName: 'Suresh Yadav',
        note: 'All pieces passed quality check',
      });
    }
    if (seed.status === 'Delivered') {
      history.push({
        status: 'Delivered',
        timestamp: isoDaysAgo(Math.max(0, seed.daysAgo - 1), 19, 10),
        staffName: seed.staff,
        note: 'Handed over to customer',
      });
    }
    if (seed.status === 'Cancelled') {
      history.push({
        status: 'Cancelled',
        timestamp: isoDaysAgo(Math.max(0, seed.daysAgo - 1), 14, 0),
        staffName: seed.staff,
        note: seed.cancelReason ?? 'Cancelled',
      });
    }

    return {
      id: `LL-${seed.num}`,
      orderNumber: seed.num,
      storeId: seed.storeId,
      customerId: seed.customerId,
      items,
      speed: seed.speed,
      expressChargePercent: seed.speed === 'Express' ? EXPRESS_SURCHARGE_PERCENT : 0,
      discountPercent: seed.discount,
      taxPercent: DEFAULT_TAX_PERCENT,
      paymentPreference: seed.paymentPreference,
      payments,
      status: seed.status,
      createdAt,
      dueDate: toDateInputValue(seed.dueOffset),
      cancelReason: seed.cancelReason,
      statusHistory: history,
      createdBy: seed.staff,
    };
  });
}
