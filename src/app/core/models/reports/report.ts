import { MovementType } from '../inventory/movement';
import { PurchaseInvoice, PurchasePaymentStatus } from '../purchases/invoice';
import { SalesInvoice } from '../history/invoice';
import { StockState } from '../pos/product';
import { ReportComparisonDelta, ReportGrouping } from './range';
import { ReportTabId } from './tabs';

export type ReportSalesSubTab = 'transactions' | 'best_products' | 'returns';
export type ReportPurchaseSubTab = 'invoices' | 'supplier_analysis';
export type ReportInventorySubTab = 'products' | 'movements' | 'valuation';
export type ReportProfitRangeFilter = 'all' | 'positive' | 'high_margin' | 'negative';
export type ReportStockStatusFilter = 'all' | StockState;
export type ReportExpirationBucketFilter = 'all' | 'expired' | 'within_30' | 'within_60' | 'within_90';
export type ReportSalesSort = 'date_desc' | 'date_asc' | 'total_desc' | 'total_asc';
export type ReportBestProductSort = 'qty_desc' | 'value_desc' | 'qty_asc';
export type ReportProfitSort = 'profit_desc' | 'profit_asc' | 'margin_desc' | 'margin_asc';

export interface ReportFilters {
  search: string;
  productId: string;
  category: string;
  supplierId: string;
  employeeId: string;
  profitRange: ReportProfitRangeFilter;
  stockStatus: ReportStockStatusFilter;
  movementType: MovementType | 'all';
  expirationBucket: ReportExpirationBucketFilter;
}

export const emptyReportFilters: ReportFilters = {
  search: '',
  productId: 'all',
  category: 'all',
  supplierId: 'all',
  employeeId: 'all',
  profitRange: 'all',
  stockStatus: 'all',
  movementType: 'all',
  expirationBucket: 'all',
};

export interface ReportNamedOption {
  id: string;
  label: string;
}

export interface ReportKpiCard {
  label: string;
  value: string;
  subtitle?: string;
  delta?: ReportComparisonDelta | null;
  valueTone?: string;
  targetTab?: ReportTabId;
}

export interface ReportChartSeries {
  key: string;
  label: string;
  color: string;
}

export interface ReportChartRow {
  label: string;
  [key: string]: string | number;
}

export interface ReportCategorySlice {
  key: string;
  label: string;
  labelAr: string;
  value: number;
  qty?: number;
  profit?: number;
  revenue?: number;
  cogs?: number;
  units?: number;
  productsCount?: number;
}

export interface ReportWeekdayPoint {
  dayIndex: number;
  total: number;
  count: number;
}

export interface ReportSalesTransaction extends SalesInvoice {
  displayTotal: number;
  netSalesValue: number;
  returnedValue: number;
  filteredUnits: number;
}

export interface ReportSalesReturnRow {
  returnId: string;
  invoiceNumber: string;
  createdAt: string;
  productId: string;
  productName: string;
  productNameAr: string;
  batchNumber: string;
  quantityReturned: number;
  refundTotal: number;
  reason: string;
  processedByName: string;
  processedByNameAr: string;
}

export interface ReportProductSalesRow {
  productId: string;
  productName: string;
  productNameAr: string;
  category: string;
  categoryAr: string;
  qtySold: number;
  returnedQty: number;
  grossValue: number;
  netValue: number;
}

export interface ReportSalesKpis {
  grossSales: number;
  grossSalesDelta: ReportComparisonDelta;
  netSales: number;
  netSalesDelta: ReportComparisonDelta;
  txCount: number;
  txCountDelta: ReportComparisonDelta;
  avgTxValue: number;
  avgTxDelta: ReportComparisonDelta;
  totalItemsSold: number;
  itemsDelta: ReportComparisonDelta;
  totalReturnsAmount: number;
  returnsDelta: ReportComparisonDelta;
}

export interface ReportSalesResult {
  kpis: ReportSalesKpis;
  charts: {
    salesOverTime: readonly ReportChartRow[];
    salesByWeekday: readonly ReportWeekdayPoint[];
    topProducts: readonly ReportProductSalesRow[];
    byCategory: readonly ReportCategorySlice[];
  };
  transactions: readonly ReportSalesTransaction[];
  bestProducts: readonly ReportProductSalesRow[];
  returnsList: readonly ReportSalesReturnRow[];
}

export interface ReportProductProfitRow {
  productId: string;
  productName: string;
  productNameAr: string;
  category: string;
  categoryAr: string;
  unitsSold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  marginPct: number;
}

export interface ReportProfitKpis {
  grossRevenue: number;
  netRevenue: number;
  netRevenueDelta: ReportComparisonDelta;
  cogs: number;
  cogsDelta: ReportComparisonDelta;
  grossProfit: number;
  grossProfitDelta: ReportComparisonDelta;
  marginPct: number;
  marginDelta: ReportComparisonDelta;
  totalDiscounts: number;
}

export interface ReportProfitResult {
  kpis: ReportProfitKpis;
  charts: {
    series: readonly ReportChartRow[];
    byCategory: readonly ReportCategorySlice[];
    topProfitable: readonly ReportProductProfitRow[];
  };
  products: readonly ReportProductProfitRow[];
}

export interface ReportPurchaseInvoiceRow extends PurchaseInvoice {
  supplierName: string;
  supplierNameAr: string;
  displayTotal: number;
  displayUnits: number;
  outstandingAmount: number;
  paymentStatus: PurchasePaymentStatus;
}

export interface ReportSupplierPurchaseRow {
  supplierId: string;
  supplierName: string;
  supplierNameAr: string;
  invoicesCount: number;
  totalPurchases: number;
  totalReturns: number;
  paidAmount: number;
  outstandingAmount: number;
}

export interface ReportPurchaseKpis {
  totalPurchaseValue: number;
  grossDelta: ReportComparisonDelta;
  netPurchaseValue: number;
  netDelta: ReportComparisonDelta;
  invoicesCount: number;
  totalUnitsPurchased: number;
  totalPayments: number;
  outstandingPayables: number;
  totalReturns: number;
}

export interface ReportPurchaseResult {
  kpis: ReportPurchaseKpis;
  charts: {
    series: readonly ReportChartRow[];
    bySupplier: readonly ReportSupplierPurchaseRow[];
    byCategory: readonly ReportCategorySlice[];
  };
  invoices: readonly ReportPurchaseInvoiceRow[];
  supplierAnalysis: readonly ReportSupplierPurchaseRow[];
}

export interface ReportInventoryProductRow {
  id: string;
  internalCode: string;
  barcode: string;
  name: string;
  nameAr: string;
  category: string;
  categoryAr: string;
  physicalQty: number;
  sellableQty: number;
  reorderLevel: number;
  wacCost: number;
  totalValue: number;
  status: StockState;
  batchesCount: number;
}

export interface ReportInventoryMovementRow {
  id: string;
  createdAt: string;
  movementType: MovementType;
  productName: string;
  productNameAr: string;
  batchNumber: string;
  qtyIn: number;
  qtyOut: number;
  balanceAfter: number;
  referenceNumber: string;
  performedByName: string;
  performedByNameAr: string;
}

export interface ReportBatchValuationRow {
  productId: string;
  productName: string;
  productNameAr: string;
  category: string;
  categoryAr: string;
  batchId: string;
  batchNumber: string;
  expiryDate: string;
  daysRemaining: number;
  availableQty: number;
  unitCost: number;
  totalValue: number;
}

export interface ReportInventoryKpis {
  totalProducts: number;
  totalPhysicalQty: number;
  totalSellableQty: number;
  totalInventoryValue: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  expiredBatchesCount: number;
  expiringSoonBatchesCount: number;
}

export interface ReportInventoryResult {
  kpis: ReportInventoryKpis;
  charts: {
    stockByCategory: readonly ReportCategorySlice[];
    valueByCategory: readonly ReportCategorySlice[];
    movementTrends: readonly ReportChartRow[];
    statusBuckets: Readonly<Record<StockState, number>>;
  };
  products: readonly ReportInventoryProductRow[];
  movements: readonly ReportInventoryMovementRow[];
  valuation: {
    byCategory: readonly ReportCategorySlice[];
    highestProducts: readonly ReportInventoryProductRow[];
    lowestProducts: readonly ReportInventoryProductRow[];
    batches: readonly ReportBatchValuationRow[];
  };
}

export interface ReportSupplierLedgerEvent {
  createdAt: string;
  referenceNumber: string;
  txType: 'purchase' | 'return' | 'payment';
  description: string;
  descriptionAr: string;
  amountAdded: number;
  amountSettled: number;
  balanceAfter: number;
}

export interface ReportSupplierStatement {
  openingBalance: number;
  periodPurchases: number;
  periodReturns: number;
  periodPayments: number;
  closingBalance: number;
  rows: readonly ReportSupplierLedgerEvent[];
}

export interface ReportSupplierRow {
  supplierId: string;
  name: string;
  nameAr: string;
  code: string;
  openingBalance: number;
  periodPurchases: number;
  periodReturns: number;
  periodPayments: number;
  closingBalance: number;
  currentOutstanding: number;
  creditBalance: number;
  accountStatus: 'paid' | 'partially_paid' | 'outstanding' | 'credit';
  statement: ReportSupplierStatement;
}

export interface ReportSupplierKpis {
  totalSuppliers: number;
  totalOutstandingPayables: number;
  totalPeriodPayments: number;
  totalPeriodReturns: number;
  withOutstandingCount: number;
  withCreditCount: number;
}

export interface ReportSupplierResult {
  kpis: ReportSupplierKpis;
  charts: {
    outstandingBySupplier: readonly ReportSupplierRow[];
    paymentsTrend: readonly ReportChartRow[];
    spendingBySupplier: readonly ReportSupplierRow[];
    statusDist: Readonly<Record<'paid' | 'partially_paid' | 'outstanding' | 'credit', number>>;
  };
  rows: readonly ReportSupplierRow[];
}

export interface ReportLowStockRow {
  productId: string;
  name: string;
  nameAr: string;
  category: string;
  categoryAr: string;
  sellableQty: number;
  physicalQty: number;
  reorderLevel: number;
  deficit: number;
  status: 'low_stock' | 'out_of_stock';
}

export interface ReportExpirationAlertRow {
  productId: string;
  productName: string;
  productNameAr: string;
  category: string;
  categoryAr: string;
  batchId: string;
  batchNumber: string;
  expiryDate: string;
  daysRemaining: number;
  bucket: 'expired' | 'within_30' | 'within_60' | 'within_90';
  availableQty: number;
  purchaseInvoiceId: string | null;
  purchaseInvoiceNumber: string | null;
  supplierId: string | null;
  supplierName: string;
  supplierNameAr: string;
}

export interface ReportAlertsResult {
  thresholds: { d30: number; d60: number; d90: number };
  kpis: {
    lowStockCount: number;
    outOfStockCount: number;
    expiredBatchesCount: number;
    exp30Count: number;
    exp60Count: number;
    exp90Count: number;
  };
  lowStockRows: readonly ReportLowStockRow[];
  expirationRows: readonly ReportExpirationAlertRow[];
}

export interface ReportOverviewResult {
  financial: {
    totalSales: number;
    salesDelta: ReportComparisonDelta;
    totalProfit: number;
    profitDelta: ReportComparisonDelta;
    totalPurchases: number;
    purchasesDelta: ReportComparisonDelta;
    supplierOutstanding: number;
  };
  inventorySnapshot: {
    totalProducts: number;
    lowStockProducts: number;
    expiringSoonBatches: number;
    expiredBatches: number;
  };
  charts: {
    salesVsProfitTrend: readonly ReportChartRow[];
    salesVsPurchases: readonly ReportChartRow[];
  };
}

export interface ReportPager {
  items: readonly unknown[];
  page: number;
  totalPages: number;
  total: number;
  startIdx: number;
  endIdx: number;
}

export interface ReportQueryState {
  tab: ReportTabId;
  grouping: ReportGrouping;
  filters: ReportFilters;
  salesSubTab: ReportSalesSubTab;
  purchaseSubTab: ReportPurchaseSubTab;
  inventorySubTab: ReportInventorySubTab;
  salesSort: ReportSalesSort;
  bestProductSort: ReportBestProductSort;
  profitSort: ReportProfitSort;
  salesPage: number;
  profitPage: number;
  purchasePage: number;
  inventoryPage: number;
  supplierPage: number;
  selectedSupplierId: string | null;
  selectedSaleInvoiceNo: string | null;
  selectedProductId: string | null;
}

export const PAGE_SIZE = 8;
