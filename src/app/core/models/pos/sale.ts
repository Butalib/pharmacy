export interface InvoiceTotals {
  subtotal: number;
  itemDiscountsTotal: number;
  invoiceDiscountAmount: number;
  totalDiscount: number;
  taxEnabled: boolean;
  taxName: string;
  taxRate: number;
  taxAmount: number;
  finalTotal: number;
}

export interface DiscountVerdict {
  valid: boolean;
  maxAllowed: number;
}

export interface CashierLimits {
  maxItemDiscountPct: number;
  maxInvoiceDiscountPct: number;
}

export interface SaleDiscountRules {
  discountsEnabled: boolean;
  allowItemDiscounts: boolean;
  allowInvoiceDiscounts: boolean;
  discountType: 'percentage' | 'fixed';
  maxDiscountLimitEnabled: boolean;
  maxDiscountLimitValue: number;
  taxEnabled: boolean;
  taxName: string;
  taxRate: number;
  taxMethod: 'added' | 'included';
}

export const saleDiscountRules: SaleDiscountRules = {
  discountsEnabled: true,
  allowItemDiscounts: true,
  allowInvoiceDiscounts: true,
  discountType: 'percentage',
  maxDiscountLimitEnabled: true,
  maxDiscountLimitValue: 25,
  taxEnabled: false,
  taxName: 'VAT',
  taxRate: 14,
  taxMethod: 'added',
};

export interface BatchChoice {
  id: string;
  productId: string;
  batchNumber: string;
  expiryDate: string;
  availableQty: number;
  recommended: boolean;
  disabled: boolean;
  expired: boolean;
  empty: boolean;
  expiringSoon: boolean;
}

export interface BatchDialog {
  titleName: string;
  strength: string;
  form: string;
  priceLabel: string;
  choices: readonly BatchChoice[];
}

export interface CheckoutQuote {
  totalLabel: string;
  cash: string;
  enough: boolean;
  changeLabel: string;
  submitting: boolean;
  error: string;
}

export interface SoldLine {
  name: string;
  strength: string;
  batchNumber: string;
  quantity: number;
  unitPriceLabel: string;
  lineTotalLabel: string;
  discountLabel: string;
  hasDiscount: boolean;
}

export interface CompletedSale {
  invoiceNumber: string;
  whenLabel: string;
  receiptWhen: string;
  cashierName: string;
  pharmacyName: string;
  address: string;
  phone: string;
  footer: string;
  itemCount: number;
  unitCount: number;
  subtotalLabel: string;
  discountLabel: string;
  hasDiscount: boolean;
  finalTotalLabel: string;
  cashLabel: string;
  changeLabel: string;
  lines: readonly SoldLine[];
}

export const quickCashAmounts = [50, 100, 200, 500, 1000] as const;

export const pharmacyReceipt = {
  name: 'صيدلية الشفاء كير',
  address: '٤٢ شارع عباس العقاد، مدينة نصر، القاهرة، مصر',
  phone: '+20 2 2401 8890',
};
