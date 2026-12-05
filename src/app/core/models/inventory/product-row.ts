export interface InventoryProductRow {
  id: string;
  name: string;
  code: string;
  strength: string;
  manufacturer: string;
  ingredient: string;
  barcode: string;
  category: string;
  totalQty: number;
  sellableQty: number;
  reorder: number;
  statusLabel: string;
  statusTone: string;
  nearestExp: string;
  expTone: string;
  batchCount: number;
}

export interface InventoryProductDetail {
  id: string;
  name: string;
  code: string;
  barcode: string;
  ingredient: string;
  strengthForm: string;
  category: string;
  manufacturer: string;
  priceLabel: string;
  qtyLabel: string;
  reorder: number;
  statusLabel: string;
  batchCount: number;
}
