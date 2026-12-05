import { Service, computed, inject, signal } from '@angular/core';
import {
  BatchStatus,
  BatchStatusFilter,
  InventoryBatchProductOption,
  InventoryBatchRow,
  InventoryBatchSummary,
} from '../models/inventory/batch-row';
import { InventoryTab, inventoryCopy } from '../models/inventory/copy';
import {
  ExpirationRow,
  ExpirationThresholds,
  defaultExpirationThresholds,
} from '../models/inventory/expiration';
import {
  InventoryCardId,
  InventoryExpBucket,
  InventoryExpFilter,
  InventoryFilterOption,
  InventoryFilterPatch,
  InventoryFilters,
  InventoryStockFilter,
  emptyInventoryFilters,
} from '../models/inventory/filters';
import { InventoryCard, ShortageRow } from '../models/inventory/overview';
import { InventoryProductDetail, InventoryProductRow } from '../models/inventory/product-row';
import { PharmacyProduct, ProductBatch, StockState } from '../models/pos/product';
import { InventoryOpsService } from './inventory-ops.service';
import { PermissionService } from './permission.service';
import { PosCalculations } from './pos-calculations.service';
import { PosService } from './pos.service';

@Service()
export class InventoryService {
  private readonly pos = inject(PosService);
  private readonly calc = inject(PosCalculations);
  private readonly permissions = inject(PermissionService);
  readonly ops = inject(InventoryOpsService);
  private readonly tab = signal<InventoryTab>('overview');
  private readonly filters = signal<InventoryFilters>(emptyInventoryFilters);
  private readonly expBucket = signal<InventoryExpBucket>('all');
  private readonly detailId = signal<string | null>(null);
  private readonly selectedProductId = signal<string>('');
  private readonly batchStatus = signal<BatchStatusFilter>('all');
  private readonly expSortAsc = signal(true);
  private readonly thresholds = signal<ExpirationThresholds>(defaultExpirationThresholds);

  readonly cards = computed(() => this.toCards());
  readonly shortages = computed(() => this.shortList());
  readonly filterState = computed(() => this.filters());
  readonly bucket = computed(() => this.expBucket());
  readonly rows = computed(() => this.matched().map((product) => this.toRow(product)));
  readonly categories = computed(() => this.options((product) => product.categoryAr || product.category || ''));
  readonly manufacturers = computed(() =>
    this.options((product) => product.manufacturerAr || product.manufacturer || ''),
  );
  readonly activeFilterCount = computed(() => this.countActive(this.filters()));
  readonly detail = computed(() => this.toDetail(this.detailId()));
  readonly batchProducts = computed(() => this.batchProductOptions());
  readonly batchSummary = computed(() => this.toBatchSummary(this.selectedProduct()));
  readonly batchRows = computed(() => this.toBatchRows(this.selectedProduct(), this.batchStatus()));
  readonly batchFilter = computed(() => this.batchStatus());
  readonly expirationRows = computed(() => this.toExpirationRows());
  readonly expirationSortAsc = computed(() => this.expSortAsc());
  readonly expirationThresholds = computed(() => this.thresholds());

  active(tab: InventoryTab): boolean {
    return this.tab() === tab;
  }

  select(tab: InventoryTab): void {
    this.tab.set(tab);
  }

  summaryDate(): string {
    const date = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: '2-digit' });
    return `${inventoryCopy.summaryDate} ${date}`;
  }

  cardActive(id: InventoryCardId): boolean {
    const filters = this.filters();
    if (id === 'products') return this.onProducts(filters) && filters.stock === 'all' && filters.exp === 'all';
    if (id === 'quantity') return this.onProducts(filters) && filters.stock === 'in_stock';
    if (id === 'low') return this.onProducts(filters) && filters.stock === 'low_stock';
    if (id === 'out') return this.onProducts(filters) && filters.stock === 'out_of_stock';
    if (id === 'soon') return this.tab() === 'expiration' && this.expBucket() === 'within_90';
    return this.tab() === 'expiration' && this.expBucket() === 'expired';
  }

  applyCard(id: InventoryCardId): void {
    if (id === 'soon') return this.openExpiration('within_90');
    if (id === 'expired') return this.openExpiration('expired');
    this.openProducts(this.stockForCard(id));
  }

  patchFilter(patch: InventoryFilterPatch): void {
    this.filters.update((current) => ({ ...current, ...patch }));
  }

  clearFilters(): void {
    this.filters.set(emptyInventoryFilters);
  }

  setBucket(bucket: InventoryExpBucket): void {
    this.expBucket.set(bucket);
    this.tab.set('expiration');
  }

  toggleExpSort(): void {
    this.expSortAsc.update((value) => !value);
  }

  patchThresholds(patch: Partial<ExpirationThresholds>): void {
    this.thresholds.update((current) => ({ ...current, ...patch }));
  }

  openDetail(id: string): void {
    this.detailId.set(id);
  }

  closeDetail(): void {
    this.detailId.set(null);
  }

  openBatches(id: string): void {
    this.closeDetail();
    this.selectedProductId.set(id);
    this.tab.set('batches');
  }

  selectBatchProduct(id: string): void {
    this.selectedProductId.set(id);
  }

  setBatchStatus(status: BatchStatusFilter): void {
    this.batchStatus.set(status);
  }

  openStockCountHeader(): void {
    this.tab.set('counts');
    this.ops.openCountCreate();
  }

  openAdjustmentHeader(): void {
    this.tab.set('adjustments');
  }

  exportProductsCsv(): void {
    const rows = this.matched();
    const lines = [
      ['name', 'code', 'barcode', 'category', 'qty', 'reorder', 'status'].join(','),
      ...rows.map((product) =>
        [
          this.csv(product.nameAr),
          this.csv(product.internalCode),
          this.csv(product.barcode),
          this.csv(product.categoryAr || product.category || ''),
          this.calc.physicalStock(product),
          product.lowStockThreshold,
          this.csv(this.statusLabel(this.calc.stockState(product))),
        ].join(','),
      ),
    ];
    this.downloadCsv('inventory-products.csv', lines.join('\n'));
  }

  exportExpirationCsv(): void {
    const lines = [
      ['product', 'batch', 'expiry', 'qty', 'days', 'supplier', 'status'].join(','),
      ...this.toExpirationRows().map((row) =>
        [
          this.csv(row.productName),
          this.csv(row.batchNumber),
          this.csv(row.expiryDate),
          row.qty,
          this.csv(row.daysLabel),
          this.csv(row.supplier),
          this.csv(row.statusLabel),
        ].join(','),
      ),
    ];
    this.downloadCsv('inventory-expiration.csv', lines.join('\n'));
  }

  private openProducts(stock: InventoryStockFilter): void {
    this.tab.set('products');
    this.filters.set({ ...emptyInventoryFilters, stock, exp: 'all' });
  }

  private openExpiration(bucket: InventoryExpBucket): void {
    this.tab.set('expiration');
    this.expBucket.set(bucket);
  }

  private stockForCard(id: InventoryCardId): InventoryStockFilter {
    if (id === 'quantity') return 'in_stock';
    if (id === 'low') return 'low_stock';
    if (id === 'out') return 'out_of_stock';
    return 'all';
  }

  private onProducts(filters: InventoryFilters): boolean {
    return this.tab() === 'products' && filters.exp === 'all';
  }

  private toCards(): readonly InventoryCard[] {
    const products = this.pos.catalog();
    const low = this.matching(products, 'low_stock');
    const out = this.matching(products, 'out_of_stock') + this.matching(products, 'expired_only');
    const soon = this.soonBatches(products);
    const expired = this.expiredBatches(products);
    return [
      this.card('products', inventoryCopy.totalProducts, products.length, 'text-slate-900', 'products'),
      this.card('quantity', inventoryCopy.totalQuantity, this.quantity(products), 'text-teal-800', 'products'),
      this.card('low', inventoryCopy.lowStock, low, this.hot(low, 'text-amber-700'), 'products'),
      this.card('out', inventoryCopy.outOfStock, out, this.hot(out, 'text-red-700'), 'products'),
      this.card('soon', inventoryCopy.expiringSoon, soon, this.hot(soon, 'text-amber-700'), 'expiration'),
      this.card('expired', inventoryCopy.expired, expired, this.hot(expired, 'text-red-700'), 'expiration'),
    ];
  }

  private shortList(): readonly ShortageRow[] {
    return this.pos.catalog().filter((product) => this.short(product)).map((product) => this.toShortage(product));
  }

  private matched(): PharmacyProduct[] {
    const filters = this.filters();
    return this.pos.catalog().filter((product) => this.passes(product, filters));
  }

  private passes(product: PharmacyProduct, filters: InventoryFilters): boolean {
    if (!this.passesStock(product, filters.stock)) return false;
    if (!this.passesExp(product, filters.exp)) return false;
    if (!this.passesCategory(product, filters.category)) return false;
    if (!this.passesManufacturer(product, filters.manufacturer)) return false;
    if (!this.passesQty(product, filters.qtyMin, filters.qtyMax)) return false;
    if (!this.passesExpDates(product, filters.expFrom, filters.expTo)) return false;
    return this.passesSearch(product, filters.search);
  }

  private passesStock(product: PharmacyProduct, stock: InventoryStockFilter): boolean {
    const state = this.calc.stockState(product);
    if (stock === 'in_stock') return state === 'available';
    if (stock === 'low_stock') return state === 'low_stock';
    if (stock === 'out_of_stock') return state === 'out_of_stock' || state === 'expired_only';
    return true;
  }

  private passesExp(product: PharmacyProduct, exp: InventoryExpFilter): boolean {
    if (exp === 'expired') return this.calc.hasExpiredStock(product);
    if (exp === 'expiring_soon') return this.calc.hasExpiringSoonStock(product);
    if (exp === 'valid') return !this.calc.hasExpiredStock(product) && !this.calc.hasExpiringSoonStock(product);
    return true;
  }

  private passesCategory(product: PharmacyProduct, category: string): boolean {
    if (category === 'all') return true;
    return (product.categoryAr || product.category || '') === category;
  }

  private passesManufacturer(product: PharmacyProduct, manufacturer: string): boolean {
    if (manufacturer === 'all') return true;
    return (product.manufacturerAr || product.manufacturer || '') === manufacturer;
  }

  private passesQty(product: PharmacyProduct, minRaw: string, maxRaw: string): boolean {
    const qty = this.calc.physicalStock(product);
    const min = this.numberOrNull(minRaw);
    const max = this.numberOrNull(maxRaw);
    if (min !== null && qty < min) return false;
    if (max !== null && qty > max) return false;
    return true;
  }

  private passesExpDates(product: PharmacyProduct, from: string, to: string): boolean {
    const nearest = this.calc.nearestActiveExpiration(product);
    if (from && (!nearest || nearest < from)) return false;
    if (to && (!nearest || nearest > to)) return false;
    return true;
  }

  private passesSearch(product: PharmacyProduct, raw: string): boolean {
    const query = raw.trim().toLowerCase();
    if (!query) return true;
    return this.searchBlob(product).includes(query);
  }

  private searchBlob(product: PharmacyProduct): string {
    return [
      product.name,
      product.nameAr,
      product.activeIngredient,
      product.activeIngredientAr,
      product.internalCode,
      product.barcode,
    ]
      .join(' ')
      .toLowerCase();
  }

  private toRow(product: PharmacyProduct): InventoryProductRow {
    const state = this.calc.stockState(product);
    const nearest = this.calc.nearestActiveExpiration(product);
    return {
      id: product.id,
      name: product.nameAr,
      code: product.internalCode,
      strength: product.strength,
      manufacturer: product.manufacturerAr || product.manufacturer || '—',
      ingredient: product.activeIngredientAr,
      barcode: product.barcode,
      category: product.categoryAr || product.category || '—',
      totalQty: this.calc.physicalStock(product),
      sellableQty: this.calc.sellableStock(product),
      reorder: product.lowStockThreshold,
      statusLabel: this.statusLabel(state),
      statusTone: this.statusTone(state),
      nearestExp: nearest ?? '—',
      expTone: this.expTone(product, nearest),
      batchCount: product.batches.length,
    };
  }

  private toDetail(id: string | null): InventoryProductDetail | null {
    if (!id) return null;
    const product = this.pos.catalog().find((item) => item.id === id);
    if (!product) return null;
    const state = this.calc.stockState(product);
    const physical = this.calc.physicalStock(product);
    const sellable = this.calc.sellableStock(product);
    return {
      id: product.id,
      name: product.nameAr,
      code: product.internalCode,
      barcode: product.barcode,
      ingredient: product.activeIngredientAr,
      strengthForm: `${product.strength} · ${product.dosageFormAr}`,
      category: product.categoryAr || product.category || '—',
      manufacturer: product.manufacturerAr || product.manufacturer || '—',
      priceLabel: this.calc.formatEgp(product.sellingPrice),
      qtyLabel: `${physical} (${sellable} ${inventoryCopy.valid})`,
      reorder: product.lowStockThreshold,
      statusLabel: this.statusLabel(state),
      batchCount: product.batches.length,
    };
  }

  private statusLabel(state: StockState): string {
    if (state === 'low_stock') return inventoryCopy.lowStock;
    if (state === 'out_of_stock') return inventoryCopy.outOfStock;
    if (state === 'expired_only') return inventoryCopy.expiredOnly;
    return inventoryCopy.inStock;
  }

  private statusTone(state: StockState): string {
    if (state === 'low_stock') return 'text-amber-700';
    if (state === 'out_of_stock' || state === 'expired_only') return 'text-red-700';
    return 'text-emerald-700';
  }

  private expTone(product: PharmacyProduct, nearest: string | null): string {
    if (!nearest) return 'text-slate-400';
    if (this.calc.hasExpiredStock(product)) return 'font-semibold text-red-700';
    if (this.calc.hasExpiringSoonStock(product)) return 'font-semibold text-amber-700';
    return 'text-slate-700';
  }

  private options(pick: (product: PharmacyProduct) => string): InventoryFilterOption[] {
    const values = [...new Set(this.pos.catalog().map(pick).filter((value) => value.length > 0))].sort((a, b) =>
      a.localeCompare(b, 'ar'),
    );
    return values.map((value) => ({ value, label: value }));
  }

  private countActive(filters: InventoryFilters): number {
    return [
      filters.search.trim() !== '',
      filters.stock !== 'all',
      filters.exp !== 'all',
      filters.category !== 'all',
      filters.manufacturer !== 'all',
      filters.qtyMin !== '',
      filters.qtyMax !== '',
      filters.expFrom !== '',
      filters.expTo !== '',
    ].filter(Boolean).length;
  }

  private numberOrNull(raw: string): number | null {
    if (raw === '') return null;
    const value = Number(raw);
    if (!Number.isFinite(value)) return null;
    return value;
  }

  private card(id: InventoryCardId, label: string, value: number, tone: string, tab: InventoryTab): InventoryCard {
    return { id, label, value: value.toLocaleString('en-US'), tone, tab };
  }

  private toShortage(product: PharmacyProduct): ShortageRow {
    const state = this.calc.stockState(product);
    return {
      id: product.id,
      name: product.nameAr,
      code: `${product.internalCode} · ${product.barcode}`,
      level: `${this.calc.sellableStock(product)} / ${product.lowStockThreshold}`,
      tone: state === 'low_stock' ? 'text-amber-700' : 'text-red-700',
    };
  }

  private short(product: PharmacyProduct): boolean {
    const state = this.calc.stockState(product);
    return state === 'low_stock' || state === 'out_of_stock' || state === 'expired_only';
  }

  private quantity(products: readonly PharmacyProduct[]): number {
    return products.reduce((sum, product) => sum + this.calc.physicalStock(product), 0);
  }

  private matching(products: readonly PharmacyProduct[], state: StockState): number {
    return products.filter((product) => this.calc.stockState(product) === state).length;
  }

  private soonBatches(products: readonly PharmacyProduct[]): number {
    return products.reduce((sum, product) => sum + this.calc.soonBatchCount(product), 0);
  }

  private expiredBatches(products: readonly PharmacyProduct[]): number {
    return products.reduce((sum, product) => sum + this.calc.expiredBatchCount(product), 0);
  }

  private hot(count: number, tone: string): string {
    if (count > 0) return tone;
    return 'text-slate-900';
  }

  private selectedProduct(): PharmacyProduct | undefined {
    const id = this.selectedProductId();
    return this.pos.catalog().find((product) => product.id === id) ?? this.pos.catalog()[0];
  }

  private batchProductOptions(): InventoryBatchProductOption[] {
    return this.pos.catalog().map((product) => ({
      id: product.id,
      label: `${product.nameAr} (${product.internalCode})`,
    }));
  }

  private toBatchSummary(product: PharmacyProduct | undefined): InventoryBatchSummary | null {
    if (!product) return null;
    const state = this.calc.stockState(product);
    return {
      productId: product.id,
      name: product.nameAr,
      ingredient: product.activeIngredientAr,
      strengthForm: `${product.strength} · ${product.dosageFormAr}`,
      barcode: product.barcode,
      sellable: this.calc.sellableStock(product),
      physical: this.calc.physicalStock(product),
      reorder: product.lowStockThreshold,
      statusLabel: this.statusLabel(state),
      statusTone: this.statusTone(state),
    };
  }

  private toBatchRows(product: PharmacyProduct | undefined, filter: BatchStatusFilter): InventoryBatchRow[] {
    if (!product) return [];
    const warn = this.thresholds().d90;
    return [...product.batches]
      .sort((left, right) => left.expiryDate.localeCompare(right.expiryDate))
      .filter((batch) => this.passesBatchFilter(batch, product.lowStockThreshold, filter, warn))
      .map((batch) => this.toBatchRow(batch, product.lowStockThreshold, warn));
  }

  private passesBatchFilter(
    batch: ProductBatch,
    low: number,
    filter: BatchStatusFilter,
    warn: number,
  ): boolean {
    if (filter === 'all') return true;
    const status = this.calc.batchStatus(batch, low, warn);
    if (filter === 'valid') return status === 'available' || status === 'low_qty';
    return status === filter;
  }

  canViewCosts(): boolean {
    return this.permissions.can('canViewCosts');
  }

  private toBatchRow(batch: ProductBatch, low: number, warn: number): InventoryBatchRow {
    const status = this.calc.batchStatus(batch, low, warn);
    const meta = this.batchStatusMeta(status);
    return {
      id: batch.id,
      batchNumber: batch.batchNumber,
      supplier: batch.supplierAr || batch.supplier || '—',
      purchaseDate: batch.purchaseDate || '—',
      expiryDate: batch.expiryDate,
      initialQty: batch.initialQty ?? batch.availableQty,
      availableQty: batch.availableQty,
      costLabel: this.canViewCosts()
        ? this.calc.formatEgp(batch.purchaseCost ?? 0)
        : inventoryCopy.costRestricted,
      statusLabel: meta.label,
      statusTone: meta.tone,
      rowTone: status === 'expired' ? 'bg-red-50/40' : status === 'depleted' ? 'bg-slate-50/70 text-slate-500' : '',
      expiryTone:
        status === 'expired' ? 'text-red-700' : status === 'expiring_soon' ? 'text-amber-700' : 'text-slate-800',
    };
  }

  private batchStatusMeta(status: BatchStatus): { label: string; tone: string } {
    if (status === 'expired') return { label: inventoryCopy.expired, tone: 'text-red-700 font-semibold' };
    if (status === 'depleted') return { label: inventoryCopy.batchDepleted, tone: 'text-slate-500 font-medium' };
    if (status === 'expiring_soon') return { label: inventoryCopy.expiringSoon, tone: 'text-amber-700 font-semibold' };
    if (status === 'low_qty') return { label: inventoryCopy.batchLowQty, tone: 'text-amber-700 font-semibold' };
    return { label: inventoryCopy.batchAvailable, tone: 'text-emerald-700 font-semibold' };
  }

  private toExpirationRows(): ExpirationRow[] {
    const bucket = this.expBucket();
    const thresholds = this.thresholds();
    const rows: ExpirationRow[] = [];
    for (const product of this.pos.catalog()) {
      for (const batch of product.batches) {
        if (batch.availableQty <= 0) continue;
        const category = this.calc.expirationCategory(batch, thresholds);
        if (!this.passesExpBucket(category, bucket)) continue;
        rows.push(this.toExpirationRow(product, batch, category));
      }
    }
    rows.sort((left, right) =>
      this.expSortAsc()
        ? left.expiryDate.localeCompare(right.expiryDate)
        : right.expiryDate.localeCompare(left.expiryDate),
    );
    return rows;
  }

  private passesExpBucket(category: string, bucket: InventoryExpBucket): boolean {
    if (bucket === 'all') return true;
    if (bucket === 'within_60') return category === 'within_30' || category === 'within_60';
    if (bucket === 'within_90') {
      return category === 'within_30' || category === 'within_60' || category === 'within_90';
    }
    return category === bucket;
  }

  private toExpirationRow(
    product: PharmacyProduct,
    batch: ProductBatch,
    category: string,
  ): ExpirationRow {
    const days = this.calc.daysUntilExpiry(batch.expiryDate);
    const expired = category === 'expired';
    const warn = category !== 'expired' && category !== 'valid';
    return {
      productId: product.id,
      productName: product.nameAr,
      batchNumber: batch.batchNumber,
      expiryDate: batch.expiryDate,
      qty: batch.availableQty,
      daysLabel: days < 0 ? `${Math.abs(days)} ${inventoryCopy.expExpiredAgo}` : `${days}d`,
      daysTone: expired ? 'text-red-700' : warn ? 'text-amber-700' : 'text-emerald-700',
      supplier: batch.supplierAr || batch.supplier || '—',
      statusLabel: expired ? inventoryCopy.expired : warn ? inventoryCopy.expiringSoon : inventoryCopy.valid,
      statusTone: expired ? 'text-red-700' : warn ? 'text-amber-700' : 'text-emerald-700',
      rowTone: expired ? 'bg-red-50/50' : warn ? 'bg-amber-50/30' : '',
      expiryTone: expired ? 'text-red-700' : warn ? 'text-amber-700' : 'text-slate-800',
    };
  }

  private csv(value: string): string {
    return `"${value.replaceAll('"', '""')}"`;
  }

  private downloadCsv(name: string, content: string): void {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }
}
