export type InvoiceStatus = 'completed' | 'partially_returned' | 'returned';

export type HistoryDatePreset = 'today' | 'last7' | 'all' | 'custom';

export interface SalesInvoiceItem {
  productId: string;
  batchId: string;
  batchNumber: string;
  expiryDate: string;
  productName: string;
  productNameAr: string;
  strength: string;
  dosageForm: string;
  dosageFormAr: string;
  unitPrice: number;
  quantity: number;
  discountPct: number;
  discountAmount: number;
  lineTotal: number;
  returnedQty: number;
}

export interface SalesReturnLine {
  productId: string;
  batchId: string;
  batchNumber: string;
  productName: string;
  productNameAr: string;
  quantityReturned: number;
  refundUnitAmount: number;
  refundLineTotal: number;
}

export interface SalesReturnRecord {
  returnId: string;
  invoiceNumber: string;
  createdAt: string;
  processedById: string;
  processedByName: string;
  processedByNameAr: string;
  reason: string;
  items: readonly SalesReturnLine[];
  totalRefund: number;
}

export interface SalesInvoice {
  invoiceNumber: string;
  createdAt: string;
  employeeId: string;
  employeeName: string;
  employeeNameAr: string;
  items: readonly SalesInvoiceItem[];
  subtotal: number;
  itemDiscountsTotal: number;
  invoiceDiscountPct: number;
  invoiceDiscountAmount: number;
  totalDiscount: number;
  finalTotal: number;
  paymentMethod: 'cash';
  cashReceived: number;
  changeDue: number;
  status: InvoiceStatus;
  returns: readonly SalesReturnRecord[];
}

export interface HistoryFilters {
  query: string;
  dateFrom: string;
  dateTo: string;
}

export type HistoryFilterPatch = Partial<HistoryFilters>;

export const emptyHistoryFilters: HistoryFilters = {
  query: '',
  dateFrom: '',
  dateTo: '',
};

export interface HistoryKpiCard {
  id: string;
  label: string;
  value: string;
  icon: 'receipt' | 'trendingUp' | 'rotateCcw' | 'banknote';
  iconClass: string;
  valueClass: string;
}

export interface HistoryInvoiceRow {
  invoiceNumber: string;
  whenLabel: string;
  cashierName: string;
  itemCount: number;
  totalLabel: string;
  status: InvoiceStatus;
  statusLabel: string;
  statusTone: string;
  canReturn: boolean;
}

export interface HistoryDetailLine {
  name: string;
  batchNumber: string;
  quantity: number;
  lineTotalLabel: string;
  returnedQty: number;
}

export interface HistoryReturnView {
  returnId: string;
  refundLabel: string;
  byName: string;
  reason: string;
  itemsLabel: string;
}

export interface HistoryReceiptLine {
  name: string;
  strength: string;
  batchNumber: string;
  quantity: number;
  unitPriceLabel: string;
  lineTotalLabel: string;
  discountLabel: string;
  hasDiscount: boolean;
}

export interface HistoryInvoiceDetail {
  invoiceNumber: string;
  statusLabel: string;
  lines: readonly HistoryDetailLine[];
  returns: readonly HistoryReturnView[];
  pharmacyName: string;
  address: string;
  phone: string;
  receiptWhen: string;
  cashierName: string;
  footer: string;
  subtotalLabel: string;
  discountLabel: string;
  hasDiscount: boolean;
  finalTotalLabel: string;
  cashLabel: string;
  changeLabel: string;
  receiptLines: readonly HistoryReceiptLine[];
}

export interface HistoryReturnLineView {
  key: string;
  name: string;
  batchNumber: string;
  soldQty: number;
  returnedQty: number;
  maxReturnable: number;
  qty: number;
  disabled: boolean;
}

export interface HistoryReturnDialog {
  invoiceNumber: string;
  lines: readonly HistoryReturnLineView[];
  reason: string;
  refundLabel: string;
  refundAmount: number;
  error: string;
}
