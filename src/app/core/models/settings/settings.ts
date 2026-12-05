export type SettingsSectionKey =
  | 'profile'
  | 'invoice'
  | 'printing'
  | 'barcode'
  | 'currency'
  | 'taxDiscount'
  | 'inventory';

export type PrintBehavior = 'preview_then_print' | 'direct_system_dialog';

export type PaperSize = 'thermal_80mm' | 'thermal_58mm' | 'a4';

export type PageOrientation = 'portrait' | 'landscape';

export type ScannerTermination = 'enter' | 'tab' | 'immediate_lookup';

export type SymbolPosition = 'before' | 'after';

export type TaxMethod = 'added' | 'included';

export type DiscountType = 'percentage' | 'fixed';

export type InvoicePreviewType = 'sales' | 'purchase';

export type PrinterStatus = 'connected' | 'unavailable';

export interface PharmacyProfileSettings {
  pharmacyName: string;
  pharmacyNameAr: string;
  logoDataUrl: string;
  phone: string;
  email: string;
  address: string;
  addressAr: string;
  ownerName: string;
  ownerNameAr: string;
}

export interface SalesReceiptSettings {
  showPharmacyName: boolean;
  showLogo: boolean;
  showPhone: boolean;
  showAddress: boolean;
  showEmail: boolean;
  showInvoiceNumber: boolean;
  showDateTime: boolean;
  showCashier: boolean;
  showCustomerIfAvailable: boolean;
  showProductName: boolean;
  showQuantity: boolean;
  showUnitPrice: boolean;
  showItemDiscount: boolean;
  showSubtotal: boolean;
  showInvoiceDiscount: boolean;
  showFinalTotal: boolean;
  showCashReceived: boolean;
  showChangeAmount: boolean;
  customFooterMessage: string;
  customFooterMessageAr: string;
  showContactInFooter: boolean;
}

export interface PurchaseInvoiceSettings {
  showPharmacyName: boolean;
  showLogo: boolean;
  showPhone: boolean;
  showAddress: boolean;
  showEmail: boolean;
  showInvoiceNumber: boolean;
  showSupplierInvoiceNumber: boolean;
  showDate: boolean;
  showSupplier: boolean;
  showRecordedBy: boolean;
  showProductName: boolean;
  showBatchNumber: boolean;
  showExpiryDate: boolean;
  showQuantity: boolean;
  showUnitCost: boolean;
  showDiscount: boolean;
  showTax: boolean;
  showShipping: boolean;
  showSubtotal: boolean;
  showGrandTotal: boolean;
  showSettlementSummary: boolean;
  customFooterMessage: string;
  customFooterMessageAr: string;
  showContactInFooter: boolean;
}

export interface InvoiceSettings {
  salesReceipt: SalesReceiptSettings;
  purchaseInvoice: PurchaseInvoiceSettings;
}

export interface PrintingSettings {
  defaultPrinterId: string;
  defaultBehavior: PrintBehavior;
  paperSize: PaperSize;
  orientation: PageOrientation;
  enablePrintPreview: boolean;
  autoPrintAfterSale: boolean;
  autoPrintAfterPurchase: boolean;
  allowManualPrintFromDetails: boolean;
}

export interface BarcodeSettings {
  enableBarcodeScanning: boolean;
  autoAddToCart: boolean;
  autoIncrementSameProduct: boolean;
  autoSearchAfterScan: boolean;
  scannerTermination: ScannerTermination;
  minBarcodeLength: number;
}

export interface CurrencySettings {
  currencyCode: 'EGP';
  currencySymbolEn: string;
  currencySymbolAr: string;
  symbolPositionEn: SymbolPosition;
  symbolPositionAr: SymbolPosition;
  decimalPrecision: 0 | 2 | 3;
  useThousandsSeparator: boolean;
}

export interface TaxDiscountSettings {
  taxEnabled: boolean;
  taxName: string;
  taxNameAr: string;
  taxRate: number;
  taxMethod: TaxMethod;
  discountsEnabled: boolean;
  allowItemDiscounts: boolean;
  allowInvoiceDiscounts: boolean;
  discountType: DiscountType;
  maxDiscountLimitEnabled: boolean;
  maxDiscountLimitValue: number;
}

export interface InventorySettings {
  lowStockAlertsEnabled: boolean;
  defaultReorderLevel: number;
  allowProductSpecificReorderLevels: boolean;
  expirationAlertsEnabled: boolean;
  d30: number;
  d60: number;
  d90: number;
  notifyLowStock: boolean;
  notifyOutOfStock: boolean;
  notifyExpired: boolean;
  notifyNearExpiration: boolean;
}

export interface PharmacySettings {
  profile: PharmacyProfileSettings;
  invoice: InvoiceSettings;
  printing: PrintingSettings;
  barcode: BarcodeSettings;
  currency: CurrencySettings;
  taxDiscount: TaxDiscountSettings;
  inventory: InventorySettings;
  updatedAt: string | null;
  updatedByName: string | null;
}

export type SectionDraft =
  | PharmacyProfileSettings
  | InvoiceSettings
  | PrintingSettings
  | BarcodeSettings
  | CurrencySettings
  | TaxDiscountSettings
  | InventorySettings;

export type SectionErrors = Record<string, string>;

export interface SettingsSectionNav {
  id: SettingsSectionKey;
  icon: 'building2' | 'receipt' | 'printer' | 'barcode' | 'banknote' | 'percent' | 'boxes';
  title: string;
  desc: string;
}

export interface PrinterOption {
  id: string;
  name: string;
  nameAr: string;
  type: 'universal' | 'thermal' | 'a4';
  supportedSizes: readonly PaperSize[];
  status: PrinterStatus;
}

export interface SettingsSaveResult {
  ok: boolean;
  errors?: SectionErrors;
  message?: string;
  settings?: PharmacySettings;
}

export const SETTINGS_SECTION_KEYS: readonly SettingsSectionKey[] = [
  'profile',
  'invoice',
  'printing',
  'barcode',
  'currency',
  'taxDiscount',
  'inventory',
] as const;

export function isSettingsSectionKey(value: string): value is SettingsSectionKey {
  return (SETTINGS_SECTION_KEYS as readonly string[]).includes(value);
}
