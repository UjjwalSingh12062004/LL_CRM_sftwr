// Generates piece-level garment tags (e.g. LL-1001-1-1) and sample Challans
import { Challan, GarmentPiece, Order, WorkshopStage } from '../types';
import { isoDaysAgo } from '../utils/format';

export const WORKSHOP_STAGES: WorkshopStage[] = [
  'Received',
  'Washing',
  'Ironing',
  'Quality Check',
  'Ready',
];

// Creates one GarmentPiece tag per unit (kg laundry items create 1 bundle tag)
export function generatePiecesForOrder(
  order: Order,
  overrideStage?: WorkshopStage,
): GarmentPiece[] {
  const pieces: GarmentPiece[] = [];

  order.items.forEach((item, lineIdx) => {
    const pieceCount = item.unit === 'kg' ? 1 : Math.max(1, Math.round(item.quantity));

    for (let pIdx = 0; pIdx < pieceCount; pIdx += 1) {
      const stage: WorkshopStage =
        overrideStage ??
        (order.status === 'Ready' || order.status === 'Delivered'
          ? 'Ready'
          : order.status === 'New'
          ? 'Pending Dispatch'
          : 'Received');

      pieces.push({
        tagId: `LL-${order.orderNumber}-${lineIdx + 1}-${pIdx + 1}`,
        orderId: order.id,
        orderNumber: order.orderNumber,
        lineId: item.id,
        lineIndex: lineIdx + 1,
        pieceIndex: pIdx + 1,
        storeId: order.storeId,
        customerId: order.customerId,
        garmentId: item.garmentId,
        nameEn: item.nameEn,
        nameHi: item.nameHi,
        service: item.service,
        dueDate: order.dueDate,
        stage,
        rewashCount: 0,
        history: [
          {
            stage,
            timestamp: order.createdAt,
            staffName: order.createdBy,
            note:
              stage === 'Pending Dispatch'
                ? 'Tagged at counter, waiting for challan'
                : 'Synced with Central Workshop',
          },
        ],
      });
    }
  });

  return pieces;
}

// Build initial pieces across all non-cancelled seeded orders with varied workshop stages
export function buildInitialPieces(orders: Order[]): GarmentPiece[] {
  const all: GarmentPiece[] = [];

  for (const order of orders) {
    if (order.status === 'Cancelled') continue;
    const pieces = generatePiecesForOrder(order);

    // Spread "In Process" orders across Washing / Ironing / Quality Check / Received so Workshop looks realistic
    if (order.status === 'In Process') {
      pieces.forEach((piece, idx) => {
        if (order.orderNumber === 1002) {
          piece.stage = idx === 0 ? 'Washing' : idx === 1 ? 'Ironing' : 'Received';
          if (idx === 0) {
            piece.rewashCount = 1;
            piece.lastRewashReason = 'Light tea stain still visible on pallu';
          }
        } else if (order.orderNumber === 1005) {
          piece.stage = idx === 0 ? 'Quality Check' : 'Ironing';
        } else if (order.orderNumber === 1006) {
          piece.stage = idx % 2 === 0 ? 'Washing' : 'Quality Check';
        } else if (order.orderNumber === 1011) {
          piece.stage = idx % 2 === 0 ? 'Ironing' : 'Washing';
        } else if (order.orderNumber === 1012) {
          piece.stage = 'Received';
        }
        piece.history = [
          {
            stage: 'Received',
            timestamp: isoDaysAgo(1, 11, 30),
            staffName: 'Suresh Yadav',
            note: 'Received at Central Workshop',
          },
          ...(piece.stage !== 'Received'
            ? [
                {
                  stage: piece.stage,
                  timestamp: isoDaysAgo(0, 9 + (idx % 3), 15),
                  staffName: 'Suresh Yadav',
                  note: `Moved to ${piece.stage}`,
                },
              ]
            : []),
        ];
      });
    }

    all.push(...pieces);
  }

  return all;
}

// Pre-seeded Challans showcasing Sent, Partially Received (with missing piece), and Received
export function buildInitialChallans(pieces: GarmentPiece[]): Challan[] {
  const hazratPieces = pieces
    .filter((p) => p.orderId === 'LL-1002' || p.orderId === 'LL-1005')
    .slice(0, 4)
    .map((p) => p.tagId);

  const indiraPieces = pieces
    .filter((p) => p.orderId === 'LL-1006')
    .slice(0, 4)
    .map((p) => p.tagId);

  const aliganjPieces = pieces
    .filter((p) => p.orderId === 'LL-1008')
    .map((p) => p.tagId);

  const missingOne = indiraPieces.length > 0 ? [indiraPieces[indiraPieces.length - 1]] : [];
  const receivedIndira = indiraPieces.slice(0, Math.max(0, indiraPieces.length - 1));

  return [
    {
      id: 'CH-101',
      storeId: 'store-hazrat',
      direction: 'to_workshop',
      tagIds: hazratPieces,
      receivedTagIds: [],
      missingTagIds: [],
      status: 'Sent',
      createdAt: isoDaysAgo(0, 9, 45),
      createdBy: 'Arvind Verma',
      note: 'Morning express bag to Central Workshop',
    },
    {
      id: 'CH-102',
      storeId: 'store-indira',
      direction: 'to_store',
      tagIds: indiraPieces,
      receivedTagIds: receivedIndira,
      missingTagIds: missingOne,
      status: 'Partially Received',
      createdAt: isoDaysAgo(1, 16, 20),
      receivedAt: isoDaysAgo(0, 10, 5),
      createdBy: 'Pooja Tiwari',
      note: 'One curtain piece held back for final check',
    },
    {
      id: 'CH-103',
      storeId: 'store-aliganj',
      direction: 'to_store',
      tagIds: aliganjPieces,
      receivedTagIds: aliganjPieces,
      missingTagIds: [],
      status: 'Received',
      createdAt: isoDaysAgo(2, 17, 10),
      receivedAt: isoDaysAgo(1, 11, 0),
      createdBy: 'Rahul Saxena',
      note: 'All pieces checked and placed on ready rack',
    },
  ];
}
