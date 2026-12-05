export type StockCountStatus = 'draft' | 'in_progress' | 'completed';

export type StockCountScope = 'all' | 'category' | 'selected';

export interface StockCountItem {
  productId: string;
  productName: string;
  productNameAr: string;
  barcode: string;
  systemQty: number;
  physicalQty: number | null;
  counted: boolean;
}

export interface StockCountSession {
  countId: string;
  name: string;
  countDate: string;
  createdAt: string;
  createdByNameAr: string;
  scopeType: StockCountScope;
  scopeLabel: string;
  notes: string;
  status: StockCountStatus;
  items: StockCountItem[];
}

export interface StockCountRow {
  id: string;
  name: string;
  date: string;
  createdBy: string;
  scope: string;
  total: number;
  countedLabel: string;
  statusLabel: string;
  statusTone: string;
  completed: boolean;
}

export interface StockCountCreateDraft {
  name: string;
  date: string;
  scope: StockCountScope;
  category: string;
  notes: string;
}

export const emptyStockCountDraft = (): StockCountCreateDraft => ({
  name: '',
  date: new Date().toISOString().slice(0, 10),
  scope: 'all',
  category: 'all',
  notes: '',
});
