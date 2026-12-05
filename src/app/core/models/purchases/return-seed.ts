import { PurchaseReturn } from './return';

function offsetDateIso(daysOffset: number): string {
  const base = new Date();
  base.setDate(base.getDate() + daysOffset);
  const year = base.getFullYear();
  const month = String(base.getMonth() + 1).padStart(2, '0');
  const day = String(base.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createSeedPurchaseReturns(): PurchaseReturn[] {
  return [
    {
      id: 'pret-01',
      returnNumber: 'PRET-2026-0081',
      supplierId: 'sup-01',
      invoiceId: 'pinv-02',
      invoiceNumber: 'PINV-2026-0348',
      returnDate: offsetDateIso(-28),
      createdAt: offsetDateIso(-28),
      status: 'completed',
      reasonCode: 'damaged',
      reason: 'Damaged outer packaging on transit',
      reasonAr: 'تلف العبوات الخارجية أثناء النقل',
      notes: 'Driver acknowledged damaged shipping carton upon unloading.',
      subtotal: 2400,
      discountReversal: 0,
      taxAdjustment: 0,
      totalAmount: 2400,
      recordedById: 'emp-02',
      recordedByName: 'Dr. Sara El-Masry',
      recordedByNameAr: 'د. سارة المصري',
      items: [
        {
          productId: 'med-01',
          productName: 'Augmentin 1g',
          productNameAr: 'أوجمنتين ١ جم',
          batchId: 'b-aug-2',
          batchNumber: 'AUG-2508C',
          originalQty: 70,
          previouslyReturnedQty: 0,
          returnQty: 24,
          unitCost: 100,
          lineReturnValue: 2400,
        },
      ],
    },
    {
      id: 'pret-02',
      returnNumber: 'PRET-2026-0088',
      supplierId: 'sup-02',
      invoiceId: 'pinv-05',
      invoiceNumber: 'PINV-2026-0361',
      returnDate: offsetDateIso(-9),
      createdAt: offsetDateIso(-9),
      status: 'completed',
      reasonCode: 'near_expiration',
      reason: 'Short-expiry batch rejected at receiving',
      reasonAr: 'رفض تشغيلة قريبة الانتهاء عند الاستلام',
      notes: 'Returned units approaching expiry window.',
      subtotal: 1750,
      discountReversal: 0,
      taxAdjustment: 0,
      totalAmount: 1750,
      recordedById: 'emp-01',
      recordedByName: 'Dr. Omar Hassan',
      recordedByNameAr: 'د. عمر حسن',
      items: [
        {
          productId: 'med-03',
          productName: 'Concor 5mg',
          productNameAr: 'كونكور ٥ مجم',
          batchId: 'b-con-1',
          batchNumber: 'CON-2509A',
          originalQty: 200,
          previouslyReturnedQty: 0,
          returnQty: 25,
          unitCost: 70,
          lineReturnValue: 1750,
        },
      ],
    },
    {
      id: 'pret-draft-01',
      returnNumber: 'PRET-2026-0089',
      supplierId: 'sup-03',
      invoiceId: 'pinv-03',
      invoiceNumber: 'PINV-2026-0392',
      returnDate: offsetDateIso(0),
      createdAt: offsetDateIso(0),
      status: 'draft',
      reasonCode: 'wrong_quantity',
      reason: 'Wrong Quantity Received',
      reasonAr: 'كمية مستلمة خاطئة',
      notes: 'Awaiting pharmacy manager sign-off for supplier pickup.',
      subtotal: 362.5,
      discountReversal: 0,
      taxAdjustment: 0,
      totalAmount: 362.5,
      recordedById: 'emp-02',
      recordedByName: 'Dr. Sara El-Masry',
      recordedByNameAr: 'د. سارة المصري',
      items: [
        {
          productId: 'med-04',
          productName: 'Lipitor 20mg',
          productNameAr: 'ليبيتور ٢٠ مجم',
          batchId: 'b-lip-1',
          batchNumber: 'LIP-2503K',
          originalQty: 45,
          previouslyReturnedQty: 0,
          returnQty: 5,
          unitCost: 72.5,
          lineReturnValue: 362.5,
        },
      ],
    },
  ];
}
