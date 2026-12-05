export type BatchStatusFilter = 'all' | 'valid' | 'expiring_soon' | 'expired' | 'depleted';

export type BatchStatus = 'available' | 'low_qty' | 'expiring_soon' | 'expired' | 'depleted';

export interface InventoryBatchProductOption {
  id: string;
  label: string;
}

export interface InventoryBatchSummary {
  productId: string;
  name: string;
  ingredient: string;
  strengthForm: string;
  barcode: string;
  sellable: number;
  physical: number;
  reorder: number;
  statusLabel: string;
  statusTone: string;
}

export interface InventoryBatchRow {
  id: string;
  batchNumber: string;
  supplier: string;
  purchaseDate: string;
  expiryDate: string;
  initialQty: number;
  availableQty: number;
  costLabel: string;
  statusLabel: string;
  statusTone: string;
  rowTone: string;
  expiryTone: string;
}
