import { Service, computed, inject, signal } from '@angular/core';
import { SalesInvoice, SalesInvoiceItem } from '../models/history/invoice';
import { PharmacyProduct } from '../models/pos/product';
import { PurchaseInvoice } from '../models/purchases/invoice';
import { PurchaseReturn } from '../models/purchases/return';
import { reportsCopy } from '../models/reports/copy';
import {
  ReportAlertsResult,
  ReportBatchValuationRow,
  ReportCategorySlice,
  ReportChartRow,
  ReportExpirationAlertRow,
  ReportFilters,
  ReportInventoryMovementRow,
  ReportInventoryProductRow,
  ReportInventoryResult,
  ReportLowStockRow,
  ReportNamedOption,
  ReportOverviewResult,
  ReportProductProfitRow,
  ReportProductSalesRow,
  ReportProfitResult,
  ReportPurchaseInvoiceRow,
  ReportPurchaseResult,
  ReportPurchaseSubTab,
  ReportSalesResult,
  ReportSalesReturnRow,
  ReportSalesSubTab,
  ReportSalesTransaction,
  ReportSupplierLedgerEvent,
  ReportSupplierPurchaseRow,
  ReportSupplierResult,
  ReportSupplierRow,
  ReportSupplierStatement,
  emptyReportFilters,
  ReportBestProductSort,
  ReportInventorySubTab,
  ReportProfitSort,
  ReportSalesSort,
} from '../models/reports/report';
import {
  ReportComparisonDelta,
  ReportDatePreset,
  ReportDateRange,
  ReportGrouping,
  ReportPeriodBounds,
} from '../models/reports/range';
import { EmployeeService } from './employee.service';
import { HistoryService } from './history.service';
import { InventoryOpsService } from './inventory-ops.service';
import { PosCalculations } from './pos-calculations.service';
import { PosService } from './pos.service';
import { PurchaseService } from './purchase.service';
import { SettingsService } from './settings.service';
import { SupplierService } from './supplier.service';

interface LineFinancials {
  productId: string;
  productName: string;
  productNameAr: string;
  category: string;
  categoryAr: string;
  origQty: number;
  returnedQty: number;
  netQty: number;
  grossSalesLine: number;
  discountLine: number;
  netRevenueExTax: number;
  unitCost: number;
  cogs: number;
  grossProfit: number;
}

interface SupplierEvent {
  createdAt: string;
  dateIso: string;
  txType: 'purchase' | 'return' | 'payment';
  referenceNumber: string;
  description: string;
  descriptionAr: string;
  amountAdded: number;
  amountSettled: number;
}

@Service()
export class ReportService {
  private readonly history = inject(HistoryService);
  private readonly pos = inject(PosService);
  private readonly purchases = inject(PurchaseService);
  private readonly suppliers = inject(SupplierService);
  private readonly inventoryOps = inject(InventoryOpsService);
  private readonly settings = inject(SettingsService);
  private readonly employees = inject(EmployeeService);
  private readonly calc = inject(PosCalculations);

  private readonly preset = signal<ReportDatePreset>('last_30');
  private readonly customFrom = signal('');
  private readonly customTo = signal('');
  private readonly groupBy = signal<ReportGrouping>('daily');
  private readonly filterState = signal<ReportFilters>({ ...emptyReportFilters });
  private readonly salesSub = signal<ReportSalesSubTab>('transactions');
  private readonly purchaseSub = signal<ReportPurchaseSubTab>('invoices');
  private readonly inventorySub = signal<ReportInventorySubTab>('products');
  private readonly salesSortState = signal<ReportSalesSort>('date_desc');
  private readonly bestSortState = signal<ReportBestProductSort>('qty_desc');
  private readonly profitSortState = signal<ReportProfitSort>('profit_desc');
  private readonly salesPageState = signal(1);
  private readonly profitPageState = signal(1);
  private readonly purchasePageState = signal(1);
  private readonly inventoryPageState = signal(1);
  private readonly supplierPageState = signal(1);
  private readonly supplierId = signal<string | null>(null);
  private readonly saleInvoiceNo = signal<string | null>(null);
  private readonly productId = signal<string | null>(null);

  readonly datePreset = computed(() => this.preset());
  readonly grouping = computed(() => this.groupBy());
  readonly filters = computed(() => this.filterState());
  readonly range = computed(() => this.resolveRange(this.preset(), this.customFrom(), this.customTo()));
  readonly previousRange = computed(() => this.previousPeriod(this.range().from, this.range().to));
  readonly salesSubTab = computed(() => this.salesSub());
  readonly purchaseSubTab = computed(() => this.purchaseSub());
  readonly inventorySubTab = computed(() => this.inventorySub());
  readonly salesSort = computed(() => this.salesSortState());
  readonly bestProductSort = computed(() => this.bestSortState());
  readonly profitSort = computed(() => this.profitSortState());
  readonly salesPage = computed(() => this.salesPageState());
  readonly profitPage = computed(() => this.profitPageState());
  readonly purchasePage = computed(() => this.purchasePageState());
  readonly inventoryPage = computed(() => this.inventoryPageState());
  readonly supplierPage = computed(() => this.supplierPageState());
  readonly selectedSupplierId = computed(() => this.supplierId());
  readonly selectedSaleInvoiceNo = computed(() => this.saleInvoiceNo());
  readonly selectedProductId = computed(() => this.productId());
  readonly productOptions = computed(() => this.toProductOptions());
  readonly categoryOptions = computed(() => this.toCategoryOptions());
  readonly supplierOptions = computed(() => this.toSupplierOptions());
  readonly employeeOptions = computed(() => this.toEmployeeOptions());
  readonly activeFilterCount = computed(() => this.countFilters(this.filterState()));
  readonly salesReport = computed(() => this.buildSales(this.filterState()));
  readonly profitReport = computed(() => this.buildProfits(this.filterState()));
  readonly purchaseReport = computed(() => this.buildPurchases(this.filterState()));
  readonly inventoryReport = computed(() => this.buildInventory(this.filterState()));
  readonly supplierReport = computed(() => this.buildSuppliers(this.filterState()));
  readonly alertsReport = computed(() => this.buildAlerts(this.filterState()));
  readonly overviewReport = computed(() => this.buildOverview());

  money(amount: number): string {
    return this.calc.formatEgp(amount);
  }

  whenLabel(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    const time = date.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${date.toLocaleDateString('ar-EG')} ${time}`;
  }

  setPreset(preset: ReportDatePreset): void {
    this.preset.set(preset);
    this.resetPages();
  }

  setCustomFrom(value: string): void {
    this.customFrom.set(value);
    this.resetPages();
  }

  setCustomTo(value: string): void {
    this.customTo.set(value);
    this.resetPages();
  }

  setGrouping(value: ReportGrouping): void {
    this.groupBy.set(value);
  }

  patchFilters(patch: Partial<ReportFilters>): void {
    this.filterState.update((current) => ({ ...current, ...patch }));
    this.resetPages();
  }

  resetFilters(): void {
    this.filterState.set({ ...emptyReportFilters });
    this.resetPages();
  }

  setSalesSubTab(value: ReportSalesSubTab): void {
    this.salesSub.set(value);
    this.salesPageState.set(1);
  }

  setPurchaseSubTab(value: ReportPurchaseSubTab): void {
    this.purchaseSub.set(value);
    this.purchasePageState.set(1);
  }

  setInventorySubTab(value: ReportInventorySubTab): void {
    this.inventorySub.set(value);
    this.inventoryPageState.set(1);
  }

  setSalesSort(value: ReportSalesSort): void {
    this.salesSortState.set(value);
    this.salesPageState.set(1);
  }

  setBestProductSort(value: ReportBestProductSort): void {
    this.bestSortState.set(value);
    this.salesPageState.set(1);
  }

  setProfitSort(value: ReportProfitSort): void {
    this.profitSortState.set(value);
    this.profitPageState.set(1);
  }

  setSalesPage(page: number): void {
    this.salesPageState.set(page);
  }

  setProfitPage(page: number): void {
    this.profitPageState.set(page);
  }

  setPurchasePage(page: number): void {
    this.purchasePageState.set(page);
  }

  setInventoryPage(page: number): void {
    this.inventoryPageState.set(page);
  }

  setSupplierPage(page: number): void {
    this.supplierPageState.set(page);
  }

  openSupplier(id: string): void {
    this.supplierId.set(id);
  }

  clearSupplier(): void {
    this.supplierId.set(null);
  }

  openSaleInvoice(invoiceNumber: string): void {
    this.saleInvoiceNo.set(invoiceNumber);
  }

  openProduct(id: string): void {
    this.productId.set(id);
  }

  focusInventoryProduct(productId: string): void {
    this.patchFilters({ productId });
    this.setInventorySubTab('products');
  }

  focusProductPurchases(productId: string): void {
    this.patchFilters({ productId });
  }

  focusProductMovements(productId: string): void {
    this.patchFilters({ productId });
    this.setInventorySubTab('movements');
  }

  closeDetail(): void {
    this.saleInvoiceNo.set(null);
    this.productId.set(null);
  }

  saleInvoice(invoiceNumber: string | null): SalesInvoice | null {
    if (!invoiceNumber) return null;
    return this.history.allInvoices().find((row) => row.invoiceNumber === invoiceNumber) ?? null;
  }

  productById(id: string | null): PharmacyProduct | null {
    if (!id) return null;
    return this.pos.catalog().find((row) => row.id === id) ?? null;
  }

  productWac(product: PharmacyProduct | null): number {
    return this.wacOf(product);
  }

  private resolveRange(preset: ReportDatePreset, customFrom: string, customTo: string): ReportDateRange {
    const today = this.startOfToday();
    const todayIso = this.toIso(today);
    if (preset === 'today') return { valid: true, preset, from: todayIso, to: todayIso };
    if (preset === 'yesterday') {
      const day = this.toIso(this.addDays(today, -1));
      return { valid: true, preset, from: day, to: day };
    }
    if (preset === 'last_7') {
      return { valid: true, preset, from: this.toIso(this.addDays(today, -6)), to: todayIso };
    }
    if (preset === 'last_30') {
      return { valid: true, preset, from: this.toIso(this.addDays(today, -29)), to: todayIso };
    }
    if (preset === 'this_month') {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return { valid: true, preset, from: this.toIso(start), to: todayIso };
    }
    if (preset === 'prev_month') {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      return { valid: true, preset, from: this.toIso(start), to: this.toIso(end) };
    }
    const from = customFrom.trim();
    const to = customTo.trim();
    if (!from || !to || from > to) {
      return {
        valid: false,
        preset: 'custom',
        from: from || todayIso,
        to: to || todayIso,
        errorKey: 'repErrInvalidDateRange',
      };
    }
    return { valid: true, preset: 'custom', from, to };
  }

  private previousPeriod(fromIso: string, toIso: string): ReportPeriodBounds {
    const start = this.parseIso(fromIso);
    const end = this.parseIso(toIso);
    const diffDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1);
    const prevEnd = this.addDays(start, -1);
    const prevStart = this.addDays(prevEnd, -(diffDays - 1));
    return { from: this.toIso(prevStart), to: this.toIso(prevEnd) };
  }

  private buildOverview(): ReportOverviewResult {
    const clear = { ...emptyReportFilters };
    const sales = this.buildSales(clear);
    const profits = this.buildProfits(clear);
    const purchases = this.buildPurchases(clear);
    const inventory = this.buildInventory(clear);
    const suppliers = this.buildSuppliers(clear);
    const buckets = new Map<string, ReportChartRow>();
    for (const row of profits.charts.series) {
      buckets.set(row.label, {
        label: row.label,
        sales: Number(row['revenue'] || 0),
        profit: Number(row['profit'] || 0),
        purchases: 0,
      });
    }
    for (const row of purchases.charts.series) {
      const existing = buckets.get(row.label) || { label: row.label, sales: 0, profit: 0, purchases: 0 };
      existing['purchases'] = Number(row['net'] || 0);
      buckets.set(row.label, existing);
    }
    return {
      financial: {
        totalSales: sales.kpis.netSales,
        salesDelta: sales.kpis.netSalesDelta,
        totalProfit: profits.kpis.grossProfit,
        profitDelta: profits.kpis.grossProfitDelta,
        totalPurchases: purchases.kpis.netPurchaseValue,
        purchasesDelta: purchases.kpis.netDelta,
        supplierOutstanding: suppliers.kpis.totalOutstandingPayables,
      },
      inventorySnapshot: {
        totalProducts: inventory.kpis.totalProducts,
        lowStockProducts: inventory.kpis.lowStockProducts,
        expiringSoonBatches: inventory.kpis.expiringSoonBatchesCount,
        expiredBatches: inventory.kpis.expiredBatchesCount,
      },
      charts: {
        salesVsProfitTrend: profits.charts.series,
        salesVsPurchases: [...buckets.values()].sort((left, right) => left.label.localeCompare(right.label)),
      },
    };
  }

  private buildSales(filters: ReportFilters): ReportSalesResult {
    const range = this.range();
    const prev = this.previousRange();
    const current = this.salesPeriod(filters, range.from, range.to);
    const prior = this.salesPeriod(filters, prev.from, prev.to);
    const hasPrev = prior.txCount > 0;
    const search = filters.search.trim().toLowerCase();
    const transactions = current.matched
      .filter((invoice) => this.matchesSaleSearch(invoice, search))
      .sort((left, right) => this.compareSales(left, right, this.salesSortState()));
    const bestProducts = [...current.products].sort((left, right) =>
      this.compareBest(left, right, this.bestSortState()),
    );
    return {
      kpis: {
        grossSales: current.grossSales,
        grossSalesDelta: this.delta(current.grossSales, prior.grossSales, hasPrev),
        netSales: current.netSales,
        netSalesDelta: this.delta(current.netSales, prior.netSales, hasPrev),
        txCount: current.txCount,
        txCountDelta: this.delta(current.txCount, prior.txCount, hasPrev),
        avgTxValue: current.avgTxValue,
        avgTxDelta: this.delta(current.avgTxValue, prior.avgTxValue, hasPrev),
        totalItemsSold: current.totalItemsSold,
        itemsDelta: this.delta(current.totalItemsSold, prior.totalItemsSold, hasPrev),
        totalReturnsAmount: current.totalReturnsAmount,
        returnsDelta: this.delta(current.totalReturnsAmount, prior.totalReturnsAmount, hasPrev),
      },
      charts: {
        salesOverTime: current.series,
        salesByWeekday: current.weekday,
        topProducts: [...current.products].sort((left, right) => right.netValue - left.netValue).slice(0, 10),
        byCategory: current.categories,
      },
      transactions,
      bestProducts,
      returnsList: current.returns.sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    };
  }

  private salesPeriod(filters: ReportFilters, from: string, to: string) {
    const products = this.productMap();
    const purchases = this.purchases.allInvoices();
    const grouping = this.groupBy();
    const matched: ReportSalesTransaction[] = [];
    const returns: ReportSalesReturnRow[] = [];
    const productStats = new Map<string, ReportProductSalesRow>();
    const categoryStats = new Map<string, ReportCategorySlice>();
    const bucketStats = new Map<string, { label: string; gross: number; net: number; count: number }>();
    const weekday = Array.from({ length: 7 }, (_, dayIndex) => ({ dayIndex, total: 0, count: 0 }));
    let grossSales = 0;
    let netSales = 0;
    let totalItemsSold = 0;
    let totalReturnsAmount = 0;
    for (const invoice of this.history.allInvoices()) {
      if (!this.inRange(invoice.createdAt, from, to)) continue;
      if (filters.employeeId !== 'all' && invoice.employeeId !== filters.employeeId) continue;
      const lines: LineFinancials[] = [];
      let invGross = 0;
      let invNet = 0;
      for (const item of invoice.items) {
        const fin = this.lineFinancials(invoice, item, products, purchases);
        if (filters.productId !== 'all' && fin.productId !== filters.productId) continue;
        if (filters.category !== 'all' && fin.category !== filters.category) continue;
        lines.push(fin);
        invGross = this.moneyRound(invGross + fin.grossSalesLine);
        invNet = this.moneyRound(invNet + fin.netRevenueExTax);
        totalItemsSold += fin.netQty;
        this.addProductSale(productStats, fin);
        this.addCategoryValue(categoryStats, fin.category, fin.categoryAr, fin.netRevenueExTax, fin.netQty);
      }
      if (lines.length === 0) continue;
      const bucketKey = this.bucketOf(invoice.createdAt, grouping);
      const bucket = bucketStats.get(bucketKey) || { label: bucketKey, gross: 0, net: 0, count: 0 };
      bucket.gross = this.moneyRound(bucket.gross + invGross);
      bucket.net = this.moneyRound(bucket.net + invNet);
      bucket.count += 1;
      bucketStats.set(bucketKey, bucket);
      const created = new Date(invoice.createdAt);
      if (!Number.isNaN(created.getTime())) {
        weekday[created.getDay()].total = this.moneyRound(weekday[created.getDay()].total + invNet);
        weekday[created.getDay()].count += 1;
      }
      grossSales = this.moneyRound(grossSales + invGross);
      netSales = this.moneyRound(netSales + invNet);
      const returned = this.collectReturns(invoice, filters, products, from, to, returns);
      totalReturnsAmount = this.moneyRound(totalReturnsAmount + returned);
      const unfiltered = filters.productId === 'all' && filters.category === 'all';
      matched.push({
        ...invoice,
        displayTotal: unfiltered ? invoice.finalTotal : invNet,
        netSalesValue: invNet,
        returnedValue: returned,
        filteredUnits: lines.reduce((sum, line) => sum + line.origQty, 0),
      });
    }
    const txCount = matched.length;
    return {
      grossSales,
      netSales,
      txCount,
      avgTxValue: txCount > 0 ? this.moneyRound(netSales / txCount) : 0,
      totalItemsSold,
      totalReturnsAmount,
      matched,
      returns,
      products: [...productStats.values()],
      categories: [...categoryStats.values()].sort((left, right) => right.value - left.value),
      series: [...bucketStats.values()].sort((left, right) => left.label.localeCompare(right.label)),
      weekday,
    };
  }

  private buildProfits(filters: ReportFilters): ReportProfitResult {
    const range = this.range();
    const prev = this.previousRange();
    const current = this.profitPeriod(filters, range.from, range.to);
    const prior = this.profitPeriod(filters, prev.from, prev.to);
    const hasPrev = prior.invCount > 0;
    const search = filters.search.trim().toLowerCase();
    const products = current.products
      .filter((row) => this.matchesProfitRange(row, filters.profitRange))
      .filter((row) => this.matchesProfitSearch(row, search))
      .sort((left, right) => this.compareProfit(left, right, this.profitSortState()));
    return {
      kpis: {
        grossRevenue: current.grossRevenue,
        netRevenue: current.netRevenue,
        netRevenueDelta: this.delta(current.netRevenue, prior.netRevenue, hasPrev),
        cogs: current.cogs,
        cogsDelta: this.delta(current.cogs, prior.cogs, hasPrev),
        grossProfit: current.grossProfit,
        grossProfitDelta: this.delta(current.grossProfit, prior.grossProfit, hasPrev),
        marginPct: current.marginPct,
        marginDelta: this.delta(current.marginPct, prior.marginPct, hasPrev),
        totalDiscounts: current.totalDiscounts,
      },
      charts: {
        series: current.series,
        byCategory: current.categories,
        topProfitable: [...current.products].sort((left, right) => right.grossProfit - left.grossProfit).slice(0, 10),
      },
      products,
    };
  }

  private profitPeriod(filters: ReportFilters, from: string, to: string) {
    const products = this.productMap();
    const purchases = this.purchases.allInvoices();
    const grouping = this.groupBy();
    let grossRevenue = 0;
    let netRevenue = 0;
    let cogs = 0;
    let totalDiscounts = 0;
    let invCount = 0;
    const byBucket = new Map<string, { label: string; revenue: number; cogs: number; profit: number }>();
    const byCategory = new Map<string, ReportCategorySlice>();
    const byProduct = new Map<string, ReportProductProfitRow>();
    for (const invoice of this.history.allInvoices()) {
      if (!this.inRange(invoice.createdAt, from, to)) continue;
      if (filters.employeeId !== 'all' && invoice.employeeId !== filters.employeeId) continue;
      let matched = false;
      const bucketKey = this.bucketOf(invoice.createdAt, grouping);
      for (const item of invoice.items) {
        const fin = this.lineFinancials(invoice, item, products, purchases);
        if (filters.productId !== 'all' && fin.productId !== filters.productId) continue;
        if (filters.category !== 'all' && fin.category !== filters.category) continue;
        matched = true;
        grossRevenue = this.moneyRound(grossRevenue + fin.grossSalesLine);
        netRevenue = this.moneyRound(netRevenue + fin.netRevenueExTax);
        cogs = this.moneyRound(cogs + fin.cogs);
        totalDiscounts = this.moneyRound(totalDiscounts + fin.discountLine);
        const bucket = byBucket.get(bucketKey) || { label: bucketKey, revenue: 0, cogs: 0, profit: 0 };
        bucket.revenue = this.moneyRound(bucket.revenue + fin.netRevenueExTax);
        bucket.cogs = this.moneyRound(bucket.cogs + fin.cogs);
        bucket.profit = this.moneyRound(bucket.profit + fin.grossProfit);
        byBucket.set(bucketKey, bucket);
        this.addProfitCategory(byCategory, fin);
        this.addProfitProduct(byProduct, fin);
      }
      if (matched) invCount += 1;
    }
    const grossProfit = this.moneyRound(netRevenue - cogs);
    const marginPct = netRevenue > 0 ? this.roundPct((grossProfit / netRevenue) * 100) : 0;
    return {
      grossRevenue,
      netRevenue,
      cogs,
      grossProfit,
      marginPct,
      totalDiscounts,
      invCount,
      series: [...byBucket.values()].sort((left, right) => left.label.localeCompare(right.label)),
      categories: [...byCategory.values()].sort((left, right) => (right.profit || 0) - (left.profit || 0)),
      products: [...byProduct.values()],
    };
  }

  private buildPurchases(filters: ReportFilters): ReportPurchaseResult {
    const range = this.range();
    const prev = this.previousRange();
    const current = this.purchasePeriod(filters, range.from, range.to);
    const prior = this.purchasePeriod(filters, prev.from, prev.to);
    const hasPrev = prior.invoicesCount > 0 || prior.totalReturns > 0;
    const search = filters.search.trim().toLowerCase();
    const invoices = current.matched
      .filter((invoice) => this.matchesPurchaseSearch(invoice, search))
      .sort((left, right) => right.purchaseDate.localeCompare(left.purchaseDate));
    return {
      kpis: {
        totalPurchaseValue: current.totalPurchaseValue,
        grossDelta: this.delta(current.totalPurchaseValue, prior.totalPurchaseValue, hasPrev),
        netPurchaseValue: current.netPurchaseValue,
        netDelta: this.delta(current.netPurchaseValue, prior.netPurchaseValue, hasPrev),
        invoicesCount: current.invoicesCount,
        totalUnitsPurchased: current.totalUnitsPurchased,
        totalPayments: current.totalPayments,
        outstandingPayables: current.outstandingPayables,
        totalReturns: current.totalReturns,
      },
      charts: {
        series: current.series,
        bySupplier: current.bySupplier.slice(0, 10),
        byCategory: current.byCategory,
      },
      invoices,
      supplierAnalysis: current.bySupplier,
    };
  }

  private purchasePeriod(filters: ReportFilters, from: string, to: string) {
    const products = this.productMap();
    const grouping = this.groupBy();
    const matched: ReportPurchaseInvoiceRow[] = [];
    const byBucket = new Map<string, { label: string; gross: number; returns: number; net: number }>();
    const bySupplier = new Map<string, ReportSupplierPurchaseRow>();
    const byCategory = new Map<string, ReportCategorySlice>();
    let totalPurchaseValue = 0;
    let totalUnitsPurchased = 0;
    for (const invoice of this.purchases.allInvoices()) {
      if (invoice.status !== 'confirmed') continue;
      const day = (invoice.purchaseDate || invoice.createdAt).slice(0, 10);
      if (!this.inRange(day, from, to)) continue;
      if (filters.supplierId !== 'all' && invoice.supplierId !== filters.supplierId) continue;
      if (filters.employeeId !== 'all' && invoice.createdById !== filters.employeeId) continue;
      const line = this.filteredPurchaseLines(invoice, filters, products, byCategory);
      if (!line.matched) continue;
      const invVal =
        filters.productId === 'all' && filters.category === 'all' ? invoice.totalAmount : line.sum;
      totalPurchaseValue = this.moneyRound(totalPurchaseValue + invVal);
      totalUnitsPurchased += line.units;
      this.addPurchaseBucket(byBucket, this.bucketOf(day, grouping), invVal, 0);
      this.addSupplierPurchase(bySupplier, invoice, invVal);
      matched.push(this.toPurchaseRow(invoice, invVal, line.units));
    }
    let totalReturns = 0;
    for (const ret of this.purchases.allReturns()) {
      if (ret.status === 'draft') continue;
      const day = (ret.returnDate || ret.createdAt).slice(0, 10);
      if (!this.inRange(day, from, to)) continue;
      if (filters.supplierId !== 'all' && ret.supplierId !== filters.supplierId) continue;
      if (filters.employeeId !== 'all' && ret.recordedById && ret.recordedById !== filters.employeeId) continue;
      const retVal = this.returnValue(ret, filters, products);
      if (retVal <= 0) continue;
      totalReturns = this.moneyRound(totalReturns + retVal);
      this.addPurchaseBucket(byBucket, this.bucketOf(day, grouping), 0, retVal);
      this.addSupplierReturn(bySupplier, ret, retVal);
    }
    let totalPayments = 0;
    for (const invoice of this.purchases.allInvoices()) {
      if (invoice.status !== 'confirmed') continue;
      const day = (invoice.purchaseDate || invoice.createdAt).slice(0, 10);
      if (!this.inRange(day, from, to)) continue;
      if (filters.supplierId !== 'all' && invoice.supplierId !== filters.supplierId) continue;
      if (filters.employeeId !== 'all' && invoice.createdById !== filters.employeeId) continue;
      totalPayments = this.moneyRound(totalPayments + invoice.paidAmount);
    }
    let outstandingPayables = 0;
    for (const supplier of this.suppliers.options()) {
      if (filters.supplierId !== 'all' && supplier.id !== filters.supplierId) continue;
      outstandingPayables = this.moneyRound(outstandingPayables + this.supplierOutstanding(supplier.id));
    }
    return {
      totalPurchaseValue,
      netPurchaseValue: this.moneyRound(totalPurchaseValue - totalReturns),
      invoicesCount: matched.length,
      totalUnitsPurchased,
      totalPayments,
      outstandingPayables,
      totalReturns,
      matched,
      bySupplier: [...bySupplier.values()].sort((left, right) => right.totalPurchases - left.totalPurchases),
      byCategory: [...byCategory.values()].sort((left, right) => right.value - left.value),
      series: [...byBucket.values()]
        .map((row) => ({ ...row, net: Math.max(0, this.moneyRound(row.gross - row.returns)) }))
        .sort((left, right) => left.label.localeCompare(right.label)),
    };
  }

  private buildInventory(filters: ReportFilters): ReportInventoryResult {
    const range = this.range();
    const invCfg = this.settings.settings().inventory;
    const warningDays = invCfg.d90 || 90;
    const grouping = this.groupBy();
    const search = filters.search.trim().toLowerCase();
    let totalProducts = 0;
    let totalPhysicalQty = 0;
    let totalSellableQty = 0;
    let totalInventoryValue = 0;
    let lowStockProducts = 0;
    let outOfStockProducts = 0;
    let expiredBatchesCount = 0;
    let expiringSoonBatchesCount = 0;
    const byCategoryUnits = new Map<string, ReportCategorySlice>();
    const byCategoryValue = new Map<string, ReportCategorySlice>();
    const statusBuckets = { available: 0, low_stock: 0, out_of_stock: 0, expired_only: 0 };
    const productRows: ReportInventoryProductRow[] = [];
    const batchRows: ReportBatchValuationRow[] = [];
    for (const product of this.pos.catalog()) {
      if (filters.productId !== 'all' && product.id !== filters.productId) continue;
      if (filters.category !== 'all' && (product.category || reportsCopy.uncategorized) !== filters.category) continue;
      const physicalQty = this.calc.physicalStock(product);
      const sellableQty = this.calc.sellableStock(product);
      const reorderLevel = this.reorderOf(product, invCfg);
      const stockState = this.calc.stockState(product);
      const status =
        sellableQty === 0 ? stockState : sellableQty <= reorderLevel ? 'low_stock' : 'available';
      if (filters.stockStatus !== 'all' && status !== filters.stockStatus) continue;
      const wac = this.wacOf(product);
      let prodVal = 0;
      for (const batch of product.batches) {
        const qty = batch.availableQty || 0;
        if (qty <= 0) continue;
        const unitCost = Number.isFinite(Number(batch.purchaseCost)) ? Number(batch.purchaseCost) : wac;
        const value = this.moneyRound(qty * unitCost);
        prodVal = this.moneyRound(prodVal + value);
        const days = this.calc.daysUntilExpiry(batch.expiryDate);
        if (days < 0) expiredBatchesCount += 1;
        else if (days <= warningDays) expiringSoonBatchesCount += 1;
        batchRows.push(this.toBatchValuation(product, batch.id, batch.batchNumber, batch.expiryDate, days, qty, unitCost, value));
      }
      totalProducts += 1;
      totalPhysicalQty += physicalQty;
      totalSellableQty += sellableQty;
      totalInventoryValue = this.moneyRound(totalInventoryValue + prodVal);
      if (status === 'low_stock') lowStockProducts += 1;
      if (status === 'out_of_stock' || status === 'expired_only') outOfStockProducts += 1;
      statusBuckets[status] += 1;
      const category = product.category || reportsCopy.uncategorized;
      const categoryAr = product.categoryAr || category;
      this.addSlice(byCategoryUnits, category, categoryAr, physicalQty);
      this.addValueSlice(byCategoryValue, category, categoryAr, prodVal, physicalQty);
      productRows.push({
        id: product.id,
        internalCode: product.internalCode,
        barcode: product.barcode,
        name: product.name,
        nameAr: product.nameAr,
        category,
        categoryAr,
        physicalQty,
        sellableQty,
        reorderLevel,
        wacCost: wac,
        totalValue: prodVal,
        status,
        batchesCount: product.batches.filter((batch) => batch.availableQty > 0).length,
      });
    }
    const movementSeries = new Map<string, { label: string; qtyIn: number; qtyOut: number }>();
    const movements: ReportInventoryMovementRow[] = [];
    for (const movement of this.inventoryOps.allMovements()) {
      if (!this.inRange(movement.createdAt, range.from, range.to)) continue;
      if (filters.productId !== 'all' && movement.productId !== filters.productId) continue;
      if (filters.movementType !== 'all' && movement.movementType !== filters.movementType) continue;
      if (filters.employeeId !== 'all' && movement.performedById !== filters.employeeId) continue;
      if (search && !this.matchesMovementSearch(movement, search)) continue;
      movements.push(movement);
      const key = this.bucketOf(movement.createdAt, grouping);
      const bucket = movementSeries.get(key) || { label: key, qtyIn: 0, qtyOut: 0 };
      bucket.qtyIn += movement.qtyIn || 0;
      bucket.qtyOut += movement.qtyOut || 0;
      movementSeries.set(key, bucket);
    }
    const visible = search
      ? productRows.filter((row) => this.matchesInventorySearch(row, search))
      : productRows;
    const byValueDesc = [...productRows].sort((left, right) => right.totalValue - left.totalValue);
    const byValueAsc = [...productRows]
      .filter((row) => row.totalValue > 0)
      .sort((left, right) => left.totalValue - right.totalValue);
    return {
      kpis: {
        totalProducts,
        totalPhysicalQty,
        totalSellableQty,
        totalInventoryValue,
        lowStockProducts,
        outOfStockProducts,
        expiredBatchesCount,
        expiringSoonBatchesCount,
      },
      charts: {
        stockByCategory: [...byCategoryUnits.values()].sort((left, right) => right.value - left.value),
        valueByCategory: [...byCategoryValue.values()].sort((left, right) => right.value - left.value),
        movementTrends: [...movementSeries.values()].sort((left, right) => left.label.localeCompare(right.label)),
        statusBuckets,
      },
      products: visible,
      movements,
      valuation: {
        byCategory: [...byCategoryValue.values()].sort((left, right) => right.value - left.value),
        highestProducts: byValueDesc.slice(0, 5),
        lowestProducts: byValueAsc.slice(0, 5),
        batches: batchRows.sort((left, right) => right.totalValue - left.totalValue),
      },
    };
  }

  private buildSuppliers(filters: ReportFilters): ReportSupplierResult {
    const range = this.range();
    const search = filters.search.trim().toLowerCase();
    const grouping = this.groupBy();
    let totalSuppliers = 0;
    let totalOutstandingPayables = 0;
    let totalPeriodPayments = 0;
    let totalPeriodReturns = 0;
    let withOutstandingCount = 0;
    let withCreditCount = 0;
    const statusDist = { paid: 0, partially_paid: 0, outstanding: 0, credit: 0 };
    const paymentTrend = new Map<string, { label: string; amount: number }>();
    const rows: ReportSupplierRow[] = [];
    for (const supplier of this.suppliers.options()) {
      if (filters.supplierId !== 'all' && supplier.id !== filters.supplierId) continue;
      const statement = this.supplierStatement(supplier.id, supplier.openingBalance, range.from, range.to);
      const outstanding = this.supplierOutstanding(supplier.id);
      const credit = statement.closingBalance < -0.009 ? this.moneyRound(Math.abs(statement.closingBalance)) : 0;
      const accountStatus = credit > 0 ? 'credit' : this.accountStatusOf(outstanding, statement.periodPayments);
      totalSuppliers += 1;
      totalOutstandingPayables = this.moneyRound(totalOutstandingPayables + outstanding);
      totalPeriodPayments = this.moneyRound(totalPeriodPayments + statement.periodPayments);
      totalPeriodReturns = this.moneyRound(totalPeriodReturns + statement.periodReturns);
      if (outstanding > 0.009) withOutstandingCount += 1;
      if (credit > 0.009) {
        withCreditCount += 1;
        statusDist.credit += 1;
      } else {
        statusDist[accountStatus] += 1;
      }
      rows.push({
        supplierId: supplier.id,
        name: supplier.name,
        nameAr: supplier.nameAr || supplier.name,
        code: supplier.code,
        openingBalance: statement.openingBalance,
        periodPurchases: statement.periodPurchases,
        periodReturns: statement.periodReturns,
        periodPayments: statement.periodPayments,
        closingBalance: statement.closingBalance,
        currentOutstanding: outstanding,
        creditBalance: credit,
        accountStatus,
        statement,
      });
    }
    for (const invoice of this.purchases.allInvoices()) {
      if (invoice.status !== 'confirmed' || invoice.paidAmount <= 0) continue;
      const day = (invoice.purchaseDate || invoice.createdAt).slice(0, 10);
      if (!this.inRange(day, range.from, range.to)) continue;
      if (filters.supplierId !== 'all' && invoice.supplierId !== filters.supplierId) continue;
      const key = this.bucketOf(day, grouping);
      const bucket = paymentTrend.get(key) || { label: key, amount: 0 };
      bucket.amount = this.moneyRound(bucket.amount + invoice.paidAmount);
      paymentTrend.set(key, bucket);
    }
    const filtered = search ? rows.filter((row) => this.matchesSupplierSearch(row, search)) : rows;
    return {
      kpis: {
        totalSuppliers,
        totalOutstandingPayables,
        totalPeriodPayments,
        totalPeriodReturns,
        withOutstandingCount,
        withCreditCount,
      },
      charts: {
        outstandingBySupplier: [...rows]
          .filter((row) => row.currentOutstanding > 0)
          .sort((left, right) => right.currentOutstanding - left.currentOutstanding)
          .slice(0, 10),
        paymentsTrend: [...paymentTrend.values()].sort((left, right) => left.label.localeCompare(right.label)),
        spendingBySupplier: [...rows]
          .filter((row) => row.periodPurchases > 0)
          .sort((left, right) => right.periodPurchases - left.periodPurchases)
          .slice(0, 8),
        statusDist,
      },
      rows: filtered.sort((left, right) => right.currentOutstanding - left.currentOutstanding),
    };
  }

  private buildAlerts(filters: ReportFilters): ReportAlertsResult {
    const invCfg = this.settings.settings().inventory;
    const thresholds = { d30: invCfg.d30 || 30, d60: invCfg.d60 || 60, d90: invCfg.d90 || 90 };
    const search = filters.search.trim().toLowerCase();
    const lookup = this.batchPurchaseLookup();
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let expiredBatchesCount = 0;
    let exp30Count = 0;
    let exp60Count = 0;
    let exp90Count = 0;
    const lowStockRows: ReportLowStockRow[] = [];
    const expirationRows: ReportExpirationAlertRow[] = [];
    for (const product of this.pos.catalog()) {
      const sellable = this.calc.sellableStock(product);
      const physical = this.calc.physicalStock(product);
      const reorder = this.reorderOf(product, invCfg);
      const status = sellable === 0 ? 'out_of_stock' : sellable <= reorder ? 'low_stock' : 'available';
      if (status === 'low_stock') lowStockCount += 1;
      if (status === 'out_of_stock') outOfStockCount += 1;
      if (status !== 'available') {
        const catOk = filters.category === 'all' || (product.category || '') === filters.category;
        const searchOk =
          !search ||
          product.name.toLowerCase().includes(search) ||
          product.nameAr.toLowerCase().includes(search) ||
          product.barcode.toLowerCase().includes(search);
        if (catOk && searchOk) {
          lowStockRows.push({
            productId: product.id,
            name: product.name,
            nameAr: product.nameAr,
            category: product.category || reportsCopy.uncategorized,
            categoryAr: product.categoryAr || product.category || reportsCopy.uncategorized,
            sellableQty: sellable,
            physicalQty: physical,
            reorderLevel: reorder,
            deficit: Math.max(0, reorder - sellable),
            status,
          });
        }
      }
      for (const batch of product.batches) {
        if ((batch.availableQty || 0) <= 0) continue;
        const days = this.calc.daysUntilExpiry(batch.expiryDate);
        const bucket = this.calc.expirationCategory(batch, thresholds);
        if (bucket === 'expired') expiredBatchesCount += 1;
        else if (bucket === 'within_30') exp30Count += 1;
        else if (bucket === 'within_60') exp60Count += 1;
        else if (bucket === 'within_90') exp90Count += 1;
        if (bucket === 'valid') continue;
        if (filters.expirationBucket !== 'all' && bucket !== filters.expirationBucket) continue;
        if (filters.category !== 'all' && (product.category || '') !== filters.category) continue;
        if (
          search &&
          !product.name.toLowerCase().includes(search) &&
          !product.nameAr.toLowerCase().includes(search) &&
          !String(batch.batchNumber || '').toLowerCase().includes(search)
        ) {
          continue;
        }
        const orig = lookup.get(`${product.id}::${String(batch.batchNumber || '').toLowerCase()}`);
        expirationRows.push({
          productId: product.id,
          productName: product.name,
          productNameAr: product.nameAr,
          category: product.category || reportsCopy.uncategorized,
          categoryAr: product.categoryAr || product.category || reportsCopy.uncategorized,
          batchId: batch.id,
          batchNumber: batch.batchNumber,
          expiryDate: batch.expiryDate,
          daysRemaining: days,
          bucket,
          availableQty: batch.availableQty,
          purchaseInvoiceId: orig?.purchaseInvoiceId || null,
          purchaseInvoiceNumber: orig?.purchaseInvoiceNumber || null,
          supplierId: orig?.supplierId || null,
          supplierName: orig?.supplierName || batch.supplier || '—',
          supplierNameAr: orig?.supplierNameAr || batch.supplierAr || batch.supplier || '—',
        });
      }
    }
    lowStockRows.sort((left, right) => right.deficit - left.deficit || left.sellableQty - right.sellableQty);
    expirationRows.sort((left, right) => left.daysRemaining - right.daysRemaining);
    return {
      thresholds,
      kpis: {
        lowStockCount,
        outOfStockCount,
        expiredBatchesCount,
        exp30Count,
        exp60Count,
        exp90Count,
      },
      lowStockRows,
      expirationRows,
    };
  }

  private lineFinancials(
    invoice: SalesInvoice,
    item: SalesInvoiceItem,
    products: Map<string, PharmacyProduct>,
    purchases: readonly PurchaseInvoice[],
  ): LineFinancials {
    const product = products.get(item.productId);
    const origQty = item.quantity || 0;
    const returnedQty = Math.min(origQty, item.returnedQty || 0);
    const netQty = Math.max(0, origQty - returnedQty);
    const afterItemSum = Math.max(
      0.01,
      invoice.items.reduce((sum, row) => sum + Number(row.lineTotal || 0), 0),
    );
    const invDisc = Math.max(0, invoice.invoiceDiscountAmount || 0);
    const itemShare =
      afterItemSum > 0 ? Math.max(0, Number(item.lineTotal || 0) * (1 - Math.min(1, invDisc / afterItemSum))) : 0;
    const grossBeforeInvDisc = origQty > 0 ? item.unitPrice * origQty : 0;
    const netRatio = origQty > 0 ? netQty / origQty : 0;
    let netRevenueWithTax = this.moneyRound(itemShare * netRatio);
    const tax = this.settings.settings().taxDiscount;
    if (tax.taxEnabled && tax.taxMethod === 'included' && tax.taxRate > 0) {
      netRevenueWithTax = this.moneyRound(netRevenueWithTax / (1 + tax.taxRate / 100));
    }
    const unitCost = this.historicalCost(item.productId, item.batchId, invoice.createdAt, products, purchases);
    const cogs = this.moneyRound(netQty * unitCost);
    return {
      productId: item.productId,
      productName: item.productName || product?.name || '',
      productNameAr: item.productNameAr || product?.nameAr || product?.name || '',
      category: product?.category || reportsCopy.uncategorized,
      categoryAr: product?.categoryAr || product?.category || reportsCopy.uncategorized,
      origQty,
      returnedQty,
      netQty,
      grossSalesLine: this.moneyRound(grossBeforeInvDisc),
      discountLine: this.moneyRound(Number(item.discountAmount || 0) + (Number(item.lineTotal || 0) - itemShare)),
      netRevenueExTax: netRevenueWithTax,
      unitCost,
      cogs,
      grossProfit: this.moneyRound(netRevenueWithTax - cogs),
    };
  }

  private historicalCost(
    productId: string,
    batchId: string,
    timestampIso: string,
    products: Map<string, PharmacyProduct>,
    purchases: readonly PurchaseInvoice[],
  ): number {
    const datePart = String(timestampIso || '').slice(0, 10);
    let qtySum = 0;
    let costSum = 0;
    for (const invoice of purchases) {
      if (invoice.status === 'draft') continue;
      const invDate = (invoice.purchaseDate || invoice.createdAt).slice(0, 10);
      if (datePart && invDate > datePart) continue;
      for (const line of invoice.items) {
        if (line.productId !== productId || Number(line.quantity || 0) <= 0) continue;
        if (batchId && line.batchId === batchId && Number.isFinite(Number(line.unitCost))) {
          return this.moneyRound(Number(line.unitCost));
        }
        qtySum += Number(line.quantity);
        costSum += Number(line.quantity) * Number(line.unitCost || 0);
      }
    }
    if (qtySum > 0) return this.moneyRound(costSum / qtySum);
    const product = products.get(productId);
    const batch = product?.batches.find((row) => row.id === batchId);
    if (batch && Number.isFinite(Number(batch.purchaseCost))) return this.moneyRound(Number(batch.purchaseCost));
    return this.wacOf(product ?? null);
  }

  private wacOf(product: PharmacyProduct | null): number {
    if (!product) return 0;
    let totalQty = 0;
    let totalCost = 0;
    for (const batch of product.batches) {
      const qty = Number(batch.availableQty || 0);
      if (qty > 0 && Number.isFinite(Number(batch.purchaseCost))) {
        totalQty += qty;
        totalCost += qty * Number(batch.purchaseCost);
      }
    }
    if (totalQty > 0) return this.moneyRound(totalCost / totalQty);
    for (const batch of product.batches) {
      const qty = Number(batch.initialQty || 0);
      if (qty > 0 && Number.isFinite(Number(batch.purchaseCost))) {
        totalQty += qty;
        totalCost += qty * Number(batch.purchaseCost);
      }
    }
    if (totalQty > 0) return this.moneyRound(totalCost / totalQty);
    return this.moneyRound(Number(product.purchasePrice || 0));
  }

  private supplierStatement(
    supplierId: string,
    opening: number,
    from: string,
    to: string,
  ): ReportSupplierStatement {
    const events = this.supplierEvents(supplierId).sort((left, right) => left.createdAt.localeCompare(right.createdAt));
    let running = this.moneyRound(opening);
    let openingBalance = running;
    let periodPurchases = 0;
    let periodReturns = 0;
    let periodPayments = 0;
    const rows: ReportSupplierLedgerEvent[] = [];
    let opened = false;
    for (const event of events) {
      if (!opened && event.dateIso >= from) {
        openingBalance = running;
        opened = true;
      }
      if (event.dateIso < from) {
        running = this.moneyRound(running + event.amountAdded - event.amountSettled);
        continue;
      }
      if (event.dateIso > to) continue;
      running = this.moneyRound(running + event.amountAdded - event.amountSettled);
      if (event.txType === 'purchase') periodPurchases = this.moneyRound(periodPurchases + event.amountAdded);
      if (event.txType === 'return') periodReturns = this.moneyRound(periodReturns + event.amountSettled);
      if (event.txType === 'payment') periodPayments = this.moneyRound(periodPayments + event.amountSettled);
      rows.push({ ...event, balanceAfter: running });
    }
    if (!opened) openingBalance = running;
    return {
      openingBalance,
      periodPurchases,
      periodReturns,
      periodPayments,
      closingBalance: this.moneyRound(openingBalance + periodPurchases - periodReturns - periodPayments),
      rows,
    };
  }

  private supplierEvents(supplierId: string): SupplierEvent[] {
    const events: SupplierEvent[] = [];
    for (const invoice of this.purchases.allInvoices()) {
      if (invoice.supplierId !== supplierId || invoice.status === 'draft') continue;
      events.push({
        createdAt: invoice.createdAt,
        dateIso: (invoice.purchaseDate || invoice.createdAt).slice(0, 10),
        txType: 'purchase',
        referenceNumber: invoice.invoiceNumber,
        description: reportsCopy.purchaseDesc,
        descriptionAr: reportsCopy.purchaseDesc,
        amountAdded: this.moneyRound(invoice.totalAmount),
        amountSettled: 0,
      });
      if (invoice.paidAmount > 0) {
        events.push({
          createdAt: invoice.createdAt,
          dateIso: (invoice.purchaseDate || invoice.createdAt).slice(0, 10),
          txType: 'payment',
          referenceNumber: invoice.invoiceNumber,
          description: reportsCopy.paymentDesc,
          descriptionAr: reportsCopy.paymentDesc,
          amountAdded: 0,
          amountSettled: this.moneyRound(invoice.paidAmount),
        });
      }
    }
    for (const ret of this.purchases.allReturns()) {
      if (ret.supplierId !== supplierId || ret.status === 'draft') continue;
      events.push({
        createdAt: ret.createdAt,
        dateIso: (ret.returnDate || ret.createdAt).slice(0, 10),
        txType: 'return',
        referenceNumber: ret.returnNumber,
        description: reportsCopy.returnDesc,
        descriptionAr: reportsCopy.returnDesc,
        amountAdded: 0,
        amountSettled: this.moneyRound(ret.totalAmount),
      });
    }
    return events;
  }

  private supplierOutstanding(supplierId: string): number {
    const opening = this.suppliers.options().find((row) => row.id === supplierId)?.openingBalance || 0;
    let purchases = 0;
    let returns = 0;
    let payments = 0;
    for (const invoice of this.purchases.allInvoices()) {
      if (invoice.supplierId !== supplierId || invoice.status === 'draft') continue;
      purchases = this.moneyRound(purchases + invoice.totalAmount);
      payments = this.moneyRound(payments + invoice.paidAmount);
    }
    for (const ret of this.purchases.allReturns()) {
      if (ret.supplierId !== supplierId || ret.status === 'draft') continue;
      returns = this.moneyRound(returns + ret.totalAmount);
    }
    return Math.max(0, this.moneyRound(opening + purchases - returns - payments));
  }

  private collectReturns(
    invoice: SalesInvoice,
    filters: ReportFilters,
    products: Map<string, PharmacyProduct>,
    from: string,
    to: string,
    rows: ReportSalesReturnRow[],
  ): number {
    let sum = 0;
    for (const ret of invoice.returns) {
      if (!this.inRange(ret.createdAt, from, to)) continue;
      for (const item of ret.items) {
        const product = products.get(item.productId);
        const category = product?.category || reportsCopy.uncategorized;
        if (filters.productId !== 'all' && item.productId !== filters.productId) continue;
        if (filters.category !== 'all' && category !== filters.category) continue;
        const value = this.moneyRound(item.refundLineTotal || 0);
        sum = this.moneyRound(sum + value);
        rows.push({
          returnId: ret.returnId,
          invoiceNumber: invoice.invoiceNumber,
          createdAt: ret.createdAt,
          productId: item.productId,
          productName: item.productName || product?.name || '',
          productNameAr: item.productNameAr || product?.nameAr || item.productName || '',
          batchNumber: item.batchNumber || '—',
          quantityReturned: item.quantityReturned || 0,
          refundTotal: value,
          reason: ret.reason || '—',
          processedByName: ret.processedByName || '—',
          processedByNameAr: ret.processedByNameAr || ret.processedByName || '—',
        });
      }
    }
    return sum;
  }

  private addProductSale(map: Map<string, ReportProductSalesRow>, fin: LineFinancials): void {
    const prev = map.get(fin.productId) || {
      productId: fin.productId,
      productName: fin.productName,
      productNameAr: fin.productNameAr,
      category: fin.category,
      categoryAr: fin.categoryAr,
      qtySold: 0,
      returnedQty: 0,
      grossValue: 0,
      netValue: 0,
    };
    prev.qtySold += fin.netQty;
    prev.returnedQty += fin.returnedQty;
    prev.grossValue = this.moneyRound(prev.grossValue + fin.grossSalesLine);
    prev.netValue = this.moneyRound(prev.netValue + fin.netRevenueExTax);
    map.set(fin.productId, prev);
  }

  private addCategoryValue(
    map: Map<string, ReportCategorySlice>,
    category: string,
    categoryAr: string,
    value: number,
    qty: number,
  ): void {
    const prev = map.get(category) || { key: category, label: category, labelAr: categoryAr, value: 0, qty: 0 };
    prev.value = this.moneyRound(prev.value + value);
    prev.qty = (prev.qty || 0) + qty;
    map.set(category, prev);
  }

  private addProfitCategory(map: Map<string, ReportCategorySlice>, fin: LineFinancials): void {
    const prev = map.get(fin.category) || {
      key: fin.category,
      label: fin.category,
      labelAr: fin.categoryAr,
      value: 0,
      profit: 0,
      revenue: 0,
      cogs: 0,
    };
    prev.profit = this.moneyRound((prev.profit || 0) + fin.grossProfit);
    prev.revenue = this.moneyRound((prev.revenue || 0) + fin.netRevenueExTax);
    prev.cogs = this.moneyRound((prev.cogs || 0) + fin.cogs);
    prev.value = prev.profit;
    map.set(fin.category, prev);
  }

  private addProfitProduct(map: Map<string, ReportProductProfitRow>, fin: LineFinancials): void {
    const prev = map.get(fin.productId) || {
      productId: fin.productId,
      productName: fin.productName,
      productNameAr: fin.productNameAr,
      category: fin.category,
      categoryAr: fin.categoryAr,
      unitsSold: 0,
      revenue: 0,
      cogs: 0,
      grossProfit: 0,
      marginPct: 0,
    };
    prev.unitsSold += fin.netQty;
    prev.revenue = this.moneyRound(prev.revenue + fin.netRevenueExTax);
    prev.cogs = this.moneyRound(prev.cogs + fin.cogs);
    prev.grossProfit = this.moneyRound(prev.grossProfit + fin.grossProfit);
    prev.marginPct = prev.revenue > 0 ? this.roundPct((prev.grossProfit / prev.revenue) * 100) : 0;
    map.set(fin.productId, prev);
  }

  private filteredPurchaseLines(
    invoice: PurchaseInvoice,
    filters: ReportFilters,
    products: Map<string, PharmacyProduct>,
    byCategory: Map<string, ReportCategorySlice>,
  ): { matched: boolean; sum: number; units: number } {
    let sum = 0;
    let units = 0;
    let matched = false;
    for (const item of invoice.items) {
      const product = products.get(item.productId);
      const category = product?.category || reportsCopy.uncategorized;
      const categoryAr = product?.categoryAr || category;
      if (filters.productId !== 'all' && item.productId !== filters.productId) continue;
      if (filters.category !== 'all' && category !== filters.category) continue;
      matched = true;
      const value = this.moneyRound(item.lineTotal || 0);
      sum = this.moneyRound(sum + value);
      units += item.quantity || 0;
      const slice = byCategory.get(category) || { key: category, label: category, labelAr: categoryAr, value: 0, units: 0 };
      slice.value = this.moneyRound(slice.value + value);
      slice.units = (slice.units || 0) + (item.quantity || 0);
      byCategory.set(category, slice);
    }
    return { matched, sum, units };
  }

  private returnValue(ret: PurchaseReturn, filters: ReportFilters, products: Map<string, PharmacyProduct>): number {
    if (filters.productId === 'all' && filters.category === 'all') return this.moneyRound(ret.totalAmount || 0);
    let value = 0;
    for (const item of ret.items) {
      const product = products.get(item.productId);
      const category = product?.category || reportsCopy.uncategorized;
      if (filters.productId !== 'all' && item.productId !== filters.productId) continue;
      if (filters.category !== 'all' && category !== filters.category) continue;
      value = this.moneyRound(value + Number(item.lineReturnValue || 0));
    }
    return value;
  }

  private addPurchaseBucket(
    map: Map<string, { label: string; gross: number; returns: number; net: number }>,
    key: string,
    gross: number,
    returns: number,
  ): void {
    const prev = map.get(key) || { label: key, gross: 0, returns: 0, net: 0 };
    prev.gross = this.moneyRound(prev.gross + gross);
    prev.returns = this.moneyRound(prev.returns + returns);
    prev.net = Math.max(0, this.moneyRound(prev.gross - prev.returns));
    map.set(key, prev);
  }

  private addSupplierPurchase(map: Map<string, ReportSupplierPurchaseRow>, invoice: PurchaseInvoice, value: number): void {
    const supplier = this.suppliers.options().find((row) => row.id === invoice.supplierId);
    const prev = map.get(invoice.supplierId) || this.emptySupplierPurchase(invoice.supplierId, supplier?.name, supplier?.nameAr);
    prev.invoicesCount += 1;
    prev.totalPurchases = this.moneyRound(prev.totalPurchases + value);
    prev.paidAmount = this.moneyRound(prev.paidAmount + invoice.paidAmount);
    prev.outstandingAmount = this.moneyRound(prev.outstandingAmount + this.invoiceOutstanding(invoice));
    map.set(invoice.supplierId, prev);
  }

  private addSupplierReturn(map: Map<string, ReportSupplierPurchaseRow>, ret: PurchaseReturn, value: number): void {
    const supplier = this.suppliers.options().find((row) => row.id === ret.supplierId);
    const prev = map.get(ret.supplierId) || this.emptySupplierPurchase(ret.supplierId, supplier?.name, supplier?.nameAr);
    prev.totalReturns = this.moneyRound(prev.totalReturns + value);
    map.set(ret.supplierId, prev);
  }

  private emptySupplierPurchase(id: string, name?: string, nameAr?: string): ReportSupplierPurchaseRow {
    return {
      supplierId: id,
      supplierName: name || '—',
      supplierNameAr: nameAr || name || '—',
      invoicesCount: 0,
      totalPurchases: 0,
      totalReturns: 0,
      paidAmount: 0,
      outstandingAmount: 0,
    };
  }

  private toPurchaseRow(invoice: PurchaseInvoice, displayTotal: number, displayUnits: number): ReportPurchaseInvoiceRow {
    const supplier = this.suppliers.options().find((row) => row.id === invoice.supplierId);
    const outstanding = this.invoiceOutstanding(invoice);
    return {
      ...invoice,
      supplierName: supplier?.name || '—',
      supplierNameAr: supplier?.nameAr || supplier?.name || '—',
      displayTotal,
      displayUnits,
      outstandingAmount: outstanding,
      paymentStatus: this.paymentStatus(invoice, outstanding),
    };
  }

  private invoiceOutstanding(invoice: PurchaseInvoice): number {
    if (invoice.status === 'draft') return 0;
    return Math.max(0, this.moneyRound(invoice.totalAmount - invoice.paidAmount));
  }

  private paymentStatus(invoice: PurchaseInvoice, outstanding: number): 'unpaid' | 'partially_paid' | 'paid' {
    if (invoice.status === 'draft' || outstanding > 0.009 && invoice.paidAmount <= 0.009) return 'unpaid';
    if (outstanding <= 0.009) return 'paid';
    return 'partially_paid';
  }

  private toBatchValuation(
    product: PharmacyProduct,
    batchId: string,
    batchNumber: string,
    expiryDate: string,
    days: number,
    qty: number,
    unitCost: number,
    value: number,
  ): ReportBatchValuationRow {
    return {
      productId: product.id,
      productName: product.name,
      productNameAr: product.nameAr,
      category: product.category || reportsCopy.uncategorized,
      categoryAr: product.categoryAr || product.category || reportsCopy.uncategorized,
      batchId,
      batchNumber,
      expiryDate,
      daysRemaining: days,
      availableQty: qty,
      unitCost,
      totalValue: value,
    };
  }

  private addSlice(map: Map<string, ReportCategorySlice>, key: string, labelAr: string, value: number): void {
    const prev = map.get(key) || { key, label: key, labelAr, value: 0 };
    prev.value += value;
    map.set(key, prev);
  }

  private addValueSlice(
    map: Map<string, ReportCategorySlice>,
    key: string,
    labelAr: string,
    value: number,
    qty: number,
  ): void {
    const prev = map.get(key) || { key, label: key, labelAr, value: 0, qty: 0, productsCount: 0 };
    prev.value = this.moneyRound(prev.value + value);
    prev.qty = (prev.qty || 0) + qty;
    prev.productsCount = (prev.productsCount || 0) + 1;
    map.set(key, prev);
  }

  private batchPurchaseLookup(): Map<
    string,
    { purchaseInvoiceId: string; purchaseInvoiceNumber: string; supplierId: string; supplierName: string; supplierNameAr: string }
  > {
    const map = new Map<
      string,
      { purchaseInvoiceId: string; purchaseInvoiceNumber: string; supplierId: string; supplierName: string; supplierNameAr: string }
    >();
    for (const invoice of this.purchases.allInvoices()) {
      if (invoice.status === 'draft') continue;
      const supplier = this.suppliers.options().find((row) => row.id === invoice.supplierId);
      for (const line of invoice.items) {
        map.set(`${line.productId}::${String(line.batchNumber || '').toLowerCase()}`, {
          purchaseInvoiceId: invoice.id,
          purchaseInvoiceNumber: invoice.invoiceNumber,
          supplierId: invoice.supplierId,
          supplierName: supplier?.name || '—',
          supplierNameAr: supplier?.nameAr || supplier?.name || '—',
        });
      }
    }
    return map;
  }

  private productMap(): Map<string, PharmacyProduct> {
    return new Map(this.pos.catalog().map((product) => [product.id, product]));
  }

  private reorderOf(
    product: PharmacyProduct,
    invCfg: { allowProductSpecificReorderLevels: boolean; defaultReorderLevel: number },
  ): number {
    if (invCfg.allowProductSpecificReorderLevels === false) return Number(invCfg.defaultReorderLevel ?? 10);
    return Number(product.lowStockThreshold ?? invCfg.defaultReorderLevel ?? 10);
  }

  private toProductOptions(): readonly ReportNamedOption[] {
    return this.pos.catalog().map((product) => ({ id: product.id, label: product.nameAr || product.name }));
  }

  private toCategoryOptions(): readonly ReportNamedOption[] {
    const set = new Set<string>();
    for (const product of this.pos.catalog()) {
      if (product.category) set.add(product.category);
    }
    return [...set].map((category) => ({ id: category, label: category }));
  }

  private toSupplierOptions(): readonly ReportNamedOption[] {
    return this.suppliers.options().map((supplier) => ({ id: supplier.id, label: supplier.nameAr || supplier.name }));
  }

  private toEmployeeOptions(): readonly ReportNamedOption[] {
    return this.employees.allEmployees().map((employee) => ({
      id: employee.id,
      label: employee.nameAr || employee.name,
    }));
  }

  private countFilters(filters: ReportFilters): number {
    let count = 0;
    if (filters.search) count += 1;
    if (filters.productId !== 'all') count += 1;
    if (filters.category !== 'all') count += 1;
    if (filters.supplierId !== 'all') count += 1;
    if (filters.employeeId !== 'all') count += 1;
    if (filters.movementType !== 'all') count += 1;
    if (filters.stockStatus !== 'all') count += 1;
    if (filters.profitRange !== 'all') count += 1;
    if (filters.expirationBucket !== 'all') count += 1;
    return count;
  }

  private matchesSaleSearch(invoice: ReportSalesTransaction, search: string): boolean {
    if (!search) return true;
    return (
      invoice.invoiceNumber.toLowerCase().includes(search) ||
      invoice.employeeName.toLowerCase().includes(search) ||
      invoice.employeeNameAr.toLowerCase().includes(search)
    );
  }

  private matchesPurchaseSearch(invoice: ReportPurchaseInvoiceRow, search: string): boolean {
    if (!search) return true;
    return (
      invoice.invoiceNumber.toLowerCase().includes(search) ||
      invoice.supplierInvoiceNumber.toLowerCase().includes(search) ||
      invoice.supplierName.toLowerCase().includes(search) ||
      invoice.supplierNameAr.toLowerCase().includes(search)
    );
  }

  private matchesProfitRange(row: ReportProductProfitRow, range: ReportFilters['profitRange']): boolean {
    if (range === 'positive') return row.grossProfit > 0;
    if (range === 'negative') return row.grossProfit < 0;
    if (range === 'high_margin') return row.marginPct >= 25;
    return true;
  }

  private matchesProfitSearch(row: ReportProductProfitRow, search: string): boolean {
    if (!search) return true;
    return (
      row.productName.toLowerCase().includes(search) ||
      row.productNameAr.toLowerCase().includes(search) ||
      row.category.toLowerCase().includes(search)
    );
  }

  private matchesInventorySearch(row: ReportInventoryProductRow, search: string): boolean {
    return (
      row.name.toLowerCase().includes(search) ||
      row.nameAr.toLowerCase().includes(search) ||
      row.barcode.toLowerCase().includes(search) ||
      row.internalCode.toLowerCase().includes(search)
    );
  }

  private matchesMovementSearch(movement: ReportInventoryMovementRow, search: string): boolean {
    return (
      movement.productName.toLowerCase().includes(search) ||
      movement.productNameAr.toLowerCase().includes(search) ||
      String(movement.batchNumber || '').toLowerCase().includes(search) ||
      String(movement.referenceNumber || '').toLowerCase().includes(search)
    );
  }

  private matchesSupplierSearch(row: ReportSupplierRow, search: string): boolean {
    return (
      row.name.toLowerCase().includes(search) ||
      row.nameAr.toLowerCase().includes(search) ||
      String(row.code || '').toLowerCase().includes(search)
    );
  }

  private compareSales(left: ReportSalesTransaction, right: ReportSalesTransaction, sort: ReportSalesSort): number {
    if (sort === 'date_asc') return left.createdAt.localeCompare(right.createdAt);
    if (sort === 'total_desc') return right.displayTotal - left.displayTotal;
    if (sort === 'total_asc') return left.displayTotal - right.displayTotal;
    return right.createdAt.localeCompare(left.createdAt);
  }

  private compareBest(left: ReportProductSalesRow, right: ReportProductSalesRow, sort: ReportBestProductSort): number {
    if (sort === 'value_desc') return right.netValue - left.netValue;
    if (sort === 'qty_asc') return left.qtySold - right.qtySold;
    return right.qtySold - left.qtySold;
  }

  private compareProfit(left: ReportProductProfitRow, right: ReportProductProfitRow, sort: ReportProfitSort): number {
    if (sort === 'profit_asc') return left.grossProfit - right.grossProfit;
    if (sort === 'margin_desc') return right.marginPct - left.marginPct;
    if (sort === 'margin_asc') return left.marginPct - right.marginPct;
    return right.grossProfit - left.grossProfit;
  }

  private accountStatusOf(outstanding: number, payments: number): 'paid' | 'partially_paid' | 'outstanding' {
    if (outstanding > 0.009) return payments > 0 ? 'partially_paid' : 'outstanding';
    return 'paid';
  }

  private delta(current: number, previous: number, hasPrev: boolean): ReportComparisonDelta {
    if (!hasPrev || Math.abs(previous) < 0.005) return { available: false, pct: 0, direction: 'flat' };
    const pct = this.roundPct(((current - previous) / Math.abs(previous)) * 100);
    return {
      available: true,
      pct,
      direction: pct > 0.05 ? 'up' : pct < -0.05 ? 'down' : 'flat',
    };
  }

  private inRange(iso: string, from: string, to: string): boolean {
    const day = String(iso || '').slice(0, 10);
    if (!day) return false;
    if (from && day < from) return false;
    if (to && day > to) return false;
    return true;
  }

  private bucketOf(iso: string, grouping: ReportGrouping): string {
    const day = String(iso || '').slice(0, 10);
    if (!day) return '';
    if (grouping === 'monthly') return day.slice(0, 7);
    if (grouping === 'weekly') {
      const date = this.parseIso(day);
      const weekday = date.getDay();
      const diffToMonday = weekday === 0 ? -6 : 1 - weekday;
      return this.toIso(this.addDays(date, diffToMonday));
    }
    return day;
  }

  private resetPages(): void {
    this.salesPageState.set(1);
    this.profitPageState.set(1);
    this.purchasePageState.set(1);
    this.inventoryPageState.set(1);
    this.supplierPageState.set(1);
  }

  private moneyRound(value: number): number {
    return this.calc.roundCurrency(value);
  }

  private roundPct(value: number): number {
    return Math.round((Number(value || 0) + Number.EPSILON) * 10) / 10;
  }

  private startOfToday(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  private addDays(date: Date, offset: number): Date {
    const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    copy.setDate(copy.getDate() + offset);
    return copy;
  }

  private toIso(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  private parseIso(iso: string): Date {
    const [year, month, day] = String(iso).split('-').map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
  }
}
