import { StockAdjustment } from './adjustment';

function at(daysAgo: number, hour: number, minute: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export function createSeedAdjustments(): StockAdjustment[] {
  return [
    {
      adjustmentId: 'ADJ-2026-00018',
      createdAt: at(2, 11, 20),
      productId: 'med-04',
      productName: 'Lipitor 20mg',
      productNameAr: 'ليبيتور ٢٠ مجم',
      batchId: 'b-lip-1',
      batchNumber: 'LIP-2503K',
      adjustmentType: 'decrease',
      previousQty: 9,
      adjustmentQty: 2,
      newQty: 7,
      reason: 'damaged',
      notes: 'تلف الغلاف الخارجي أثناء النقل للرف',
      status: 'approved',
      createdByNameAr: 'د. عمر حسن',
      approvedByNameAr: 'د. عمر حسن',
    },
  ];
}
