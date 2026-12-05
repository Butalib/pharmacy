import { PurchasePaymentStatus, PurchaseInvoiceStatus } from './invoice';

export type PurchaseReturnLinkStatus = 'none' | 'partial' | 'full';

export type PurchaseReturnLinkFilter = 'all' | PurchaseReturnLinkStatus;

export type PurchaseListKpiFilter =
  | 'all'
  | 'confirmed'
  | 'paid'
  | 'unpaid'
  | 'partially_paid'
  | 'returns';

export type PurchaseSortKey =
  | 'invoiceNumber'
  | 'supplierName'
  | 'purchaseDate'
  | 'totalAmount'
  | 'outstandingAmount';

export interface PurchaseListFilters {
  supplierId: string;
  status: 'all' | PurchaseInvoiceStatus;
  paymentStatus: 'all' | PurchasePaymentStatus;
  returnStatus: PurchaseReturnLinkFilter;
  employeeId: string;
  dateFrom: string;
  dateTo: string;
}

export const emptyPurchaseListFilters: PurchaseListFilters = {
  supplierId: 'all',
  status: 'all',
  paymentStatus: 'all',
  returnStatus: 'all',
  employeeId: 'all',
  dateFrom: '',
  dateTo: '',
};

export interface PurchaseEmployeeOption {
  id: string;
  label: string;
}
