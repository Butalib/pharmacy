export interface CartLine {
  id: string;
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
  availableStock: number;
  discountPct: number;
}

export interface CartLineView {
  id: string;
  name: string;
  strength: string;
  form: string;
  batchNumber: string;
  expiryDate: string;
  expiringSoon: boolean;
  quantity: number;
  availableStock: number;
  discountPct: number;
  discountError: string;
  grossLabel: string;
  subtotalLabel: string;
  unitLabel: string;
  showStrike: boolean;
  atMinimum: boolean;
  atMaximum: boolean;
}

export interface CartSummary {
  unitCount: number;
  subtotalLabel: string;
  itemDiscountLabel: string;
  invoiceDiscountLabel: string;
  totalDiscountLabel: string;
  finalLabel: string;
  invoiceInput: string;
  invoiceError: string;
  canCheckout: boolean;
  discountsOn: boolean;
  invoiceOn: boolean;
  capLabel: string;
  empty: boolean;
}
