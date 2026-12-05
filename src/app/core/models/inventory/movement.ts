export type MovementType =
  | 'opening_stock'
  | 'purchase_receipt'
  | 'sales_deduction'
  | 'sales_return'
  | 'purchase_return'
  | 'stock_increase'
  | 'stock_decrease'
  | 'stock_count_correction';

export interface StockMovement {
  id: string;
  createdAt: string;
  referenceNumber: string;
  productId: string;
  productName: string;
  productNameAr: string;
  barcode: string;
  batchId: string;
  batchNumber: string;
  movementType: MovementType;
  qtyIn: number;
  qtyOut: number;
  balanceAfter: number;
  performedById: string;
  performedByName: string;
  performedByNameAr: string;
  notes: string;
}

export interface MovementFilters {
  productId: string;
  barcode: string;
  batch: string;
  type: string;
  employeeId: string;
  dateFrom: string;
  dateTo: string;
}

export const emptyMovementFilters: MovementFilters = {
  productId: 'all',
  barcode: '',
  batch: '',
  type: 'all',
  employeeId: 'all',
  dateFrom: '',
  dateTo: '',
};

export interface MovementFilterPatch {
  productId?: string;
  barcode?: string;
  batch?: string;
  type?: string;
  employeeId?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface MovementRow {
  id: string;
  dateLabel: string;
  reference: string;
  productName: string;
  barcode: string;
  batchNumber: string;
  typeLabel: string;
  typeTone: string;
  qtyInLabel: string;
  qtyInTone: string;
  qtyOutLabel: string;
  qtyOutTone: string;
  balance: number;
  performer: string;
}

export interface MovementDetail extends MovementRow {
  notes: string;
}
