import { PurchasesIconName } from './icons';
import { PurchaseListKpiFilter, PurchaseReturnLinkStatus } from './filters';

export type PurchaseInvoiceStatus = 'draft' | 'confirmed';

export type PurchasePaymentStatus = 'unpaid' | 'partially_paid' | 'paid';

export type PurchaseStatusFilter = 'all' | PurchaseInvoiceStatus;

export type PurchasePaymentFilter = 'all' | PurchasePaymentStatus;

export type PurchaseKpiFilter = PurchaseListKpiFilter;

export interface PurchaseLineItem {
  lineId: string;
  productId: string;
  productName: string;
  productNameAr: string;
  barcode: string;
  batchId: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  unitCost: number;
  discount: number;
  tax: number;
  lineTotal: number;
}

export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string;
  supplierInvoiceNumber: string;
  supplierId: string;
  purchaseDate: string;
  receivingDate: string;
  createdAt: string;
  status: PurchaseInvoiceStatus;
  subtotal: number;
  itemDiscountsTotal: number;
  invoiceDiscount: number;
  taxEnabled: boolean;
  taxAmount: number;
  shippingCost: number;
  totalAmount: number;
  paidAmount: number;
  internalNotes: string;
  supplierNotes: string;
  notes: string;
  createdById: string;
  createdByName: string;
  createdByNameAr: string;
  items: PurchaseLineItem[];
}

export interface PurchaseLineForm {
  lineId: string;
  productId: string;
  productName: string;
  productNameAr: string;
  barcode: string;
  batchNumber: string;
  expiryDate: string;
  quantity: string;
  unitCost: string;
  discount: string;
  tax: string;
}

export interface PurchaseForm {
  invoiceNumber: string;
  supplierId: string;
  supplierInvoiceNumber: string;
  purchaseDate: string;
  receivingDate: string;
  recordedByName: string;
  recordedByNameAr: string;
  taxEnabled: boolean;
  invoiceDiscount: string;
  shippingCost: string;
  internalNotes: string;
  supplierNotes: string;
  attachments: PurchaseAttachment[];
  items: PurchaseLineForm[];
}

export type PurchaseFormFieldErrors = Partial<
  Record<
    | 'supplierId'
    | 'supplierInvoiceNumber'
    | 'purchaseDate'
    | 'receivingDate'
    | 'invoiceDiscount'
    | 'shippingCost'
    | 'items',
    string
  >
>;

export type PurchaseLineFieldErrors = Partial<
  Record<'product' | 'batchNumber' | 'expiryDate' | 'quantity' | 'unitCost' | 'discount' | 'tax', string>
>;

export interface PurchaseFormErrors {
  fields: PurchaseFormFieldErrors;
  lines: Record<string, PurchaseLineFieldErrors>;
}

export type PurchaseFormPatch = Partial<Omit<PurchaseForm, 'items'>>;

export interface PurchaseTotals {
  subtotal: number;
  itemDiscountsTotal: number;
  invoiceDiscount: number;
  totalDiscounts: number;
  taxAmount: number;
  shippingCost: number;
  grandTotal: number;
  totalQuantity: number;
  productsCount: number;
}

export interface PurchaseAttachment {
  id: string;
  name: string;
  sizeLabel: string;
}

export interface PurchaseRow {
  id: string;
  invoiceNumber: string;
  supplierInvoiceNumber: string;
  supplierName: string;
  purchaseDate: string;
  productsCount: number;
  totalQuantity: number;
  totalAmount: number;
  totalAmountLabel: string;
  paidAmount: number;
  paidAmountLabel: string;
  outstandingAmount: number;
  outstandingAmountLabel: string;
  status: PurchaseInvoiceStatus;
  paymentStatus: PurchasePaymentStatus;
  returnStatus: PurchaseReturnLinkStatus;
}

export interface PurchaseDetail extends PurchaseInvoice {
  supplierName: string;
  supplierCode: string;
  productsCount: number;
  totalQuantity: number;
  outstandingAmount: number;
  paymentStatus: PurchasePaymentStatus;
  totalAmountLabel: string;
  paidAmountLabel: string;
  outstandingAmountLabel: string;
  subtotalLabel: string;
  itemDiscountsLabel: string;
  invoiceDiscountLabel: string;
  taxAmountLabel: string;
  shippingCostLabel: string;
  lineViews: readonly PurchaseLineView[];
}

export interface PurchaseLineView {
  lineId: string;
  productName: string;
  productNameAr: string;
  barcode: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  unitCostLabel: string;
  discountLabel: string;
  taxLabel: string;
  lineTotalLabel: string;
}

export interface PurchaseKpiCard {
  id: PurchaseListKpiFilter;
  label: string;
  value: string;
  icon: PurchasesIconName;
  iconClass: string;
  valueClass: string;
  filter: PurchaseListKpiFilter;
  selectedClass: string;
}

export interface PurchasePager {
  page: number;
  totalPages: number;
  total: number;
  from: number;
  to: number;
  pages: readonly number[];
}

export interface PurchaseProductHit {
  id: string;
  name: string;
  nameAr: string;
  ingredient: string;
  strengthForm: string;
  barcode: string;
  stock: number;
  purchasePrice: number;
  purchasePriceLabel: string;
}

export type PurchaseWorkspaceMode = 'create' | 'edit' | 'details';

export const emptyPurchaseForm: PurchaseForm = {
  invoiceNumber: '',
  supplierId: '',
  supplierInvoiceNumber: '',
  purchaseDate: '',
  receivingDate: '',
  recordedByName: 'د. عمر حسن',
  recordedByNameAr: 'د. عمر حسن',
  taxEnabled: false,
  invoiceDiscount: '0',
  shippingCost: '0',
  internalNotes: '',
  supplierNotes: '',
  attachments: [],
  items: [],
};

export const emptyPurchaseFormErrors: PurchaseFormErrors = {
  fields: {},
  lines: {},
};

export class PurchaseValidationError extends Error {
  constructor(readonly errors: PurchaseFormErrors) {
    super('Purchase validation failed');
    this.name = 'PurchaseValidationError';
  }
}
