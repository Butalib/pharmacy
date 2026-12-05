import { PurchasesIconName } from './icons';

export type PurchaseReturnStatus = 'draft' | 'completed';

export type PurchaseReturnStatusFilter = 'all' | PurchaseReturnStatus;

export interface PurchaseReturnLine {
  productId: string;
  productName: string;
  productNameAr: string;
  batchId: string;
  batchNumber: string;
  originalQty: number;
  previouslyReturnedQty: number;
  returnQty: number;
  unitCost: number;
  lineReturnValue: number;
}

export interface PurchaseReturn {
  id: string;
  returnNumber: string;
  supplierId: string;
  invoiceId: string;
  invoiceNumber: string;
  returnDate: string;
  createdAt: string;
  status: PurchaseReturnStatus;
  reasonCode: string;
  reason: string;
  reasonAr: string;
  notes: string;
  subtotal: number;
  discountReversal: number;
  taxAdjustment: number;
  totalAmount: number;
  recordedById: string;
  recordedByName: string;
  recordedByNameAr: string;
  items: PurchaseReturnLine[];
}

export interface PurchaseReturnRow {
  id: string;
  returnNumber: string;
  returnDate: string;
  supplierName: string;
  invoiceNumber: string;
  productsCount: number;
  returnQty: number;
  totalAmount: number;
  totalAmountLabel: string;
  reason: string;
  status: PurchaseReturnStatus;
}

export interface PurchaseReturnKpiCard {
  id: 'total' | 'value' | 'month' | 'pending';
  label: string;
  value: string;
  icon: PurchasesIconName;
  iconClass: string;
  valueClass: string;
}

export interface PurchaseReturnPager {
  page: number;
  totalPages: number;
  total: number;
  from: number;
  to: number;
  pages: readonly number[];
}
