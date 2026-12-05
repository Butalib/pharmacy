export type AdjustmentType = 'increase' | 'decrease';

export type AdjustmentReason =
  | 'damaged'
  | 'missing'
  | 'expired'
  | 'count_correction'
  | 'data_entry'
  | 'other';

export type AdjustmentStatus = 'pending' | 'approved';

export interface StockAdjustment {
  adjustmentId: string;
  createdAt: string;
  productId: string;
  productName: string;
  productNameAr: string;
  batchId: string;
  batchNumber: string;
  adjustmentType: AdjustmentType;
  previousQty: number;
  adjustmentQty: number;
  newQty: number;
  reason: AdjustmentReason;
  notes: string;
  status: AdjustmentStatus;
  createdByNameAr: string;
  approvedByNameAr: string;
}

export interface AdjustmentForm {
  productId: string;
  batchId: string;
  type: AdjustmentType;
  qty: string;
  reason: AdjustmentReason;
  notes: string;
}

export interface AdjustmentFormPatch {
  productId?: string;
  batchId?: string;
  type?: AdjustmentType;
  qty?: string;
  reason?: AdjustmentReason;
  notes?: string;
}

export interface AdjustmentPreview {
  currentQty: number;
  newQty: number;
  valid: boolean;
  negative: boolean;
}

export interface AdjustmentRow {
  id: string;
  dateLabel: string;
  productName: string;
  batchNumber: string;
  qtyLabel: string;
  qtyTone: string;
  rangeLabel: string;
  reasonLabel: string;
  notes: string;
  statusLabel: string;
  statusTone: string;
  canApprove: boolean;
}
