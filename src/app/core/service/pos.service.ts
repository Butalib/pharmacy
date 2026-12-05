import { Injector, Service, computed, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { HistoryService } from './history.service';
import { PosCalculations } from './pos-calculations.service';
import { CartLine, CartLineView, CartSummary } from '../models/pos/cart-line';
import { createSeedProducts } from '../models/pos/catalog-seed';
import { posCopy } from '../models/pos/copy';
import {
  CatalogFilter,
  CatalogRow,
  PharmacyProduct,
  ProductBatch,
  StockState,
  StockTone,
  TextPart,
} from '../models/pos/product';
import {
  BatchChoice,
  BatchDialog,
  CashierLimits,
  CheckoutQuote,
  CompletedSale,
  InvoiceTotals,
  SoldLine,
  pharmacyReceipt,
} from '../models/pos/sale';

const SEARCH_DELAY_MS = 110;
const SALE_DELAY_MS = 200;
const BARCODE_MIN = 6;
const FIRST_INVOICE = 1050;

interface SaleSnapshot {
  lines: readonly CartLine[];
  totals: InvoiceTotals;
  invoiceDiscountPct: number;
  cash: number;
  cashierNameEn: string;
  cashierNameAr: string;
  employeeId: string;
}

@Service()
export class PosService {
  private readonly auth = inject(AuthService);
  private readonly calc = inject(PosCalculations);
  private readonly injector = inject(Injector);
  private readonly products = signal<PharmacyProduct[]>(createSeedProducts());
  private readonly debouncedQuery = signal('');
  private readonly cart = signal<readonly CartLine[]>([]);
  private readonly itemErrors = signal<Readonly<Record<string, string>>>({});
  private readonly batchProductId = signal<string | null>(null);
  private searchTimer = 0;
  private invoiceSequence = FIRST_INVOICE;

  readonly searchQuery = signal('');
  readonly searching = signal(false);
  readonly activeFilter = signal<CatalogFilter>('all');
  readonly highlightedIndex = signal(0);
  readonly mobileTab = signal<'catalog' | 'cart'>('catalog');
  readonly invoiceDiscountInput = signal('0');
  readonly invoiceDiscountError = signal('');
  readonly clearOpen = signal(false);
  readonly checkoutOpen = signal(false);
  readonly checkoutCash = signal('');
  readonly submitting = signal(false);
  readonly checkoutError = signal('');
  readonly completed = signal<CompletedSale | null>(null);
  readonly showReceipt = signal(true);

  readonly resultCount = computed(() => this.filteredProducts().length);
  readonly rows = computed(() => this.filteredProducts().map((product, index) => this.toRow(product, index)));
  readonly lines = computed(() => this.cart().map((line) => this.toLineView(line)));
  readonly summary = computed(() => this.toSummary());
  readonly batchDialog = computed(() => this.toBatchDialog());
  readonly quote = computed(() => (this.checkoutOpen() ? this.toQuote() : null));

  catalog(): readonly PharmacyProduct[] {
    return this.products();
  }

  productById(id: string): PharmacyProduct | undefined {
    return this.products().find((product) => product.id === id);
  }

  upsertProduct(product: PharmacyProduct): void {
    this.products.update((list) => {
      const index = list.findIndex((item) => item.id === product.id);
      if (index === -1) return [product, ...list];
      const next = [...list];
      next[index] = product;
      return next;
    });
  }

  removeProduct(id: string): void {
    this.products.update((list) => list.filter((product) => product.id !== id));
  }

  relabelCategory(previousValue: string, nextValue: string, nextLabelAr: string): void {
    this.products.update((list) =>
      list.map((product) => {
        if (product.category !== previousValue) return product;
        return { ...product, category: nextValue, categoryAr: nextLabelAr };
      }),
    );
  }

  applyInventoryBatchQty(productId: string, batchId: string, availableQty: number): void {
    this.products.update((list) =>
      list.map((product) => {
        if (product.id !== productId) return product;
        return {
          ...product,
          batches: product.batches.map((batch) => (batch.id === batchId ? { ...batch, availableQty } : batch)),
        };
      }),
    );
  }

  setSearch(value: string): void {
    this.searchQuery.set(value);
    if (this.tryBarcode(value.trim())) return;
    this.searching.set(value.length > 0);
    window.clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => this.publishQuery(value), SEARCH_DELAY_MS);
  }

  clearSearch(): void {
    window.clearTimeout(this.searchTimer);
    this.searchQuery.set('');
    this.debouncedQuery.set('');
    this.searching.set(false);
    this.highlightedIndex.set(0);
  }

  setFilter(filter: CatalogFilter): void {
    this.activeFilter.set(filter);
    this.highlightedIndex.set(0);
  }

  resetCatalog(): void {
    this.clearSearch();
    this.activeFilter.set('all');
  }

  moveHighlight(step: number): void {
    const count = this.filteredProducts().length;
    if (count === 0) return;
    const next = Math.min(count - 1, Math.max(0, this.highlightedIndex() + step));
    this.highlightedIndex.set(next);
  }

  submitSearch(): void {
    const raw = this.searchQuery().trim();
    if (!raw) return;
    const product = this.productByCode(raw);
    if (!product) {
      this.selectHighlighted();
      return;
    }
    this.chooseProduct(product);
    this.clearSearch();
  }

  selectHighlighted(): void {
    const product = this.filteredProducts()[this.highlightedIndex()];
    if (product) this.chooseProduct(product);
  }

  pickProduct(id: string): void {
    const index = this.filteredProducts().findIndex((product) => product.id === id);
    if (index >= 0) this.highlightedIndex.set(index);
    const product = this.products().find((item) => item.id === id);
    if (product) this.chooseProduct(product);
  }

  selectBatch(productId: string, batchId: string): void {
    const product = this.products().find((item) => item.id === productId);
    const batch = product?.batches.find((item) => item.id === batchId);
    if (product && batch) this.addBatch(product, batch);
  }

  increaseQuantity(id: string): void {
    this.cart.update((lines) => lines.map((line) => this.raised(line, id)));
  }

  decreaseQuantity(id: string): void {
    this.cart.update((lines) => lines.map((line) => this.lowered(line, id)));
  }

  setQuantity(id: string, raw: string): void {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return;
    this.cart.update((lines) => lines.map((line) => this.withQuantity(line, id, parsed)));
  }

  setItemDiscount(id: string, raw: string): void {
    const discountPct = this.readNumber(raw);
    this.cart.update((lines) => lines.map((line) => (line.id === id ? { ...line, discountPct } : line)));
    this.revalidate();
  }

  setInvoiceDiscount(raw: string): void {
    this.invoiceDiscountInput.set(raw);
    this.revalidate();
  }

  removeLine(id: string): void {
    this.cart.update((lines) => lines.filter((line) => line.id !== id));
    this.dropItemError(id);
    this.revalidate();
  }

  askToClear(): void {
    if (this.cart().length === 0) return;
    this.clearOpen.set(true);
  }

  confirmClear(): void {
    this.cart.set([]);
    this.resetDiscounts();
    this.clearOpen.set(false);
  }

  showCatalog(): void {
    this.mobileTab.set('catalog');
  }

  showCart(): void {
    this.mobileTab.set('cart');
  }

  openCheckout(): void {
    if (!this.canPay()) return;
    this.checkoutError.set('');
    this.checkoutCash.set(this.totals().finalTotal.toFixed(2));
    this.checkoutOpen.set(true);
  }

  setCash(raw: string): void {
    this.checkoutCash.set(raw);
  }

  setExactCash(): void {
    this.checkoutCash.set(this.totals().finalTotal.toFixed(2));
  }

  completeSale(): void {
    if (this.submitting() || !this.cashCovers() || !this.canPay()) return;
    this.submitting.set(true);
    this.checkoutError.set('');
    const snapshot = this.snapshot();
    window.setTimeout(() => this.finishSale(snapshot), SALE_DELAY_MS);
  }

  closeActive(): void {
    if (this.submitting()) return;
    if (this.completed()) {
      this.startNewSale();
      return;
    }
    this.batchProductId.set(null);
    this.clearOpen.set(false);
    this.checkoutOpen.set(false);
  }

  startNewSale(): void {
    this.completed.set(null);
    this.mobileTab.set('catalog');
  }

  toggleReceipt(): void {
    this.showReceipt.update((open) => !open);
  }

  modalOpen(): boolean {
    return this.batchProductId() !== null || this.clearOpen() || this.checkoutOpen() || this.completed() !== null;
  }

  private publishQuery(value: string): void {
    this.debouncedQuery.set(value);
    this.searching.set(false);
    this.highlightedIndex.set(0);
  }

  private tryBarcode(raw: string): boolean {
    if (raw.length < BARCODE_MIN) return false;
    const product = this.products().find((item) => item.barcode.toLowerCase() === raw.toLowerCase());
    if (!product) return false;
    this.chooseProduct(product);
    this.clearSearch();
    return true;
  }

  private productByCode(raw: string): PharmacyProduct | null {
    const lower = raw.toLowerCase();
    return (
      this.products().find((item) => item.barcode.toLowerCase() === lower) ??
      this.products().find((item) => item.internalCode.toLowerCase() === lower) ??
      null
    );
  }

  private chooseProduct(product: PharmacyProduct): void {
    const batches = this.calc.sellableBatches(product);
    if (batches.length === 0) return;
    if (batches.length === 1) {
      this.addBatch(product, batches[0]);
      return;
    }
    this.batchProductId.set(product.id);
  }

  private addBatch(product: PharmacyProduct, batch: ProductBatch): void {
    const fresh = product.batches.find((item) => item.id === batch.id) ?? batch;
    if (fresh.availableQty <= 0 || this.calc.isBatchExpired(fresh)) return;
    this.cart.update((lines) => this.withLine(lines, product, fresh));
    this.batchProductId.set(null);
    this.revalidate();
  }

  private withLine(lines: readonly CartLine[], product: PharmacyProduct, batch: ProductBatch): CartLine[] {
    const id = `${product.id}::${batch.id}`;
    const existing = lines.find((line) => line.id === id);
    if (!existing) return [...lines, this.newLine(product, batch, id)];
    if (existing.quantity >= batch.availableQty) return [...lines];
    return lines.map((line) => this.bumped(line, id, batch.availableQty));
  }

  private bumped(line: CartLine, id: string, availableStock: number): CartLine {
    if (line.id !== id) return line;
    return { ...line, quantity: line.quantity + 1, availableStock };
  }

  private newLine(product: PharmacyProduct, batch: ProductBatch, id: string): CartLine {
    return {
      id,
      productId: product.id,
      batchId: batch.id,
      batchNumber: batch.batchNumber,
      expiryDate: batch.expiryDate,
      productName: product.name,
      productNameAr: product.nameAr,
      strength: product.strength,
      dosageForm: product.dosageForm,
      dosageFormAr: product.dosageFormAr,
      unitPrice: product.sellingPrice,
      quantity: 1,
      availableStock: batch.availableQty,
      discountPct: 0,
    };
  }

  private raised(line: CartLine, id: string): CartLine {
    if (line.id !== id || line.quantity >= line.availableStock) return line;
    return { ...line, quantity: line.quantity + 1 };
  }

  private lowered(line: CartLine, id: string): CartLine {
    if (line.id !== id || line.quantity <= 1) return line;
    return { ...line, quantity: line.quantity - 1 };
  }

  private withQuantity(line: CartLine, id: string, quantity: number): CartLine {
    if (line.id !== id) return line;
    return { ...line, quantity: Math.min(line.availableStock, Math.max(1, quantity)) };
  }

  private filteredProducts(): PharmacyProduct[] {
    const query = this.debouncedQuery().trim().toLowerCase();
    return this.products().filter((product) => this.passes(product, query));
  }

  private passes(product: PharmacyProduct, query: string): boolean {
    return this.passesFilter(product) && this.passesQuery(product, query);
  }

  private passesFilter(product: PharmacyProduct): boolean {
    const state = this.calc.stockState(product);
    const checks: Record<CatalogFilter, boolean> = {
      all: true,
      in_stock: state === 'available',
      low_stock: state === 'low_stock',
      out_of_stock: state === 'out_of_stock' || state === 'expired_only',
      expiring_soon: this.calc.hasExpiringSoonStock(product),
    };
    return checks[this.activeFilter()];
  }

  private passesQuery(product: PharmacyProduct, query: string): boolean {
    if (!query) return true;
    return this.searchable(product).some((value) => value.toLowerCase().includes(query));
  }

  private searchable(product: PharmacyProduct): string[] {
    return [
      product.name,
      product.nameAr,
      product.activeIngredient,
      product.activeIngredientAr,
      product.internalCode,
      product.barcode,
    ];
  }

  private toRow(product: PharmacyProduct, index: number): CatalogRow {
    const state = this.calc.stockState(product);
    const query = this.searchQuery();
    const sellable = this.calc.sellableStock(product);
    return {
      id: product.id,
      index,
      name: splitMatch(product.nameAr, query),
      code: splitMatch(product.internalCode, query),
      ingredient: splitMatch(product.activeIngredientAr, query),
      strength: product.strength,
      form: product.dosageFormAr,
      barcode: splitMatch(product.barcode, query),
      priceLabel: this.calc.formatEgp(product.sellingPrice),
      stockQty: sellable,
      stockLabel: stockLabels[state],
      stockTone: stockTones[state],
      expiringSoon: this.calc.hasExpiringSoonStock(product) && sellable > 0,
      batchCount: product.batches.length,
      disabled: sellable === 0,
      highlighted: index === this.highlightedIndex() && sellable > 0,
    };
  }

  private toLineView(line: CartLine): CartLineView {
    const discount = this.calc.lineDiscount(line);
    return {
      id: line.id,
      name: line.productNameAr,
      strength: line.strength,
      form: line.dosageFormAr,
      batchNumber: line.batchNumber,
      expiryDate: line.expiryDate,
      expiringSoon: this.calc.isExpirySoon(line.expiryDate),
      quantity: line.quantity,
      availableStock: line.availableStock,
      discountPct: line.discountPct,
      discountError: this.itemErrors()[line.id] ?? '',
      grossLabel: this.calc.formatEgp(this.calc.lineGross(line)),
      subtotalLabel: this.calc.formatEgp(this.calc.lineSubtotal(line)),
      unitLabel: this.calc.formatEgp(line.unitPrice),
      showStrike: discount > 0,
      atMinimum: line.quantity <= 1,
      atMaximum: line.quantity >= line.availableStock,
    };
  }

  private toSummary(): CartSummary {
    const totals = this.totals();
    return {
      unitCount: this.cart().reduce((sum, line) => sum + line.quantity, 0),
      subtotalLabel: this.calc.formatEgp(totals.subtotal),
      itemDiscountLabel: this.calc.formatEgp(totals.itemDiscountsTotal),
      invoiceDiscountLabel: this.calc.formatEgp(totals.invoiceDiscountAmount),
      totalDiscountLabel: this.calc.formatEgp(totals.totalDiscount),
      finalLabel: this.calc.formatEgp(totals.finalTotal),
      invoiceInput: this.invoiceDiscountInput(),
      invoiceError: this.invoiceDiscountError(),
      canCheckout: this.canPay(),
      discountsOn: true,
      invoiceOn: true,
      capLabel: this.capLabel(),
      empty: this.cart().length === 0,
    };
  }

  private toBatchDialog(): BatchDialog | null {
    const id = this.batchProductId();
    const product = this.products().find((item) => item.id === id);
    if (!product) return null;
    const earliest = this.calc.sellableBatches(product)[0]?.id;
    const choices = [...product.batches]
      .sort((left, right) => left.expiryDate.localeCompare(right.expiryDate))
      .map((batch) => this.toChoice(product.id, batch, earliest));
    return {
      titleName: product.nameAr,
      strength: product.strength,
      form: product.dosageFormAr,
      priceLabel: this.calc.formatEgp(product.sellingPrice),
      choices,
    };
  }

  private toChoice(productId: string, batch: ProductBatch, earliest: string | undefined): BatchChoice {
    const expired = this.calc.isBatchExpired(batch);
    const empty = batch.availableQty <= 0;
    return {
      id: batch.id,
      productId,
      batchNumber: batch.batchNumber,
      expiryDate: batch.expiryDate,
      availableQty: batch.availableQty,
      recommended: batch.id === earliest,
      disabled: expired || empty,
      expired,
      empty,
      expiringSoon: this.calc.isBatchExpiringSoon(batch),
    };
  }

  private toQuote(): CheckoutQuote {
    const enough = this.cashCovers();
    return {
      totalLabel: this.calc.formatEgp(this.totals().finalTotal),
      cash: this.checkoutCash(),
      enough,
      changeLabel: enough ? this.calc.formatEgp(this.changeDue()) : '',
      submitting: this.submitting(),
      error: this.checkoutError(),
    };
  }

  private totals(): InvoiceTotals {
    return this.calc.invoiceTotals(this.cart(), this.readNumber(this.invoiceDiscountInput()));
  }

  private canPay(): boolean {
    const blocked = this.invoiceDiscountError() || Object.keys(this.itemErrors()).length > 0;
    return this.cart().length > 0 && !blocked;
  }

  private capLabel(): string {
    const verdict = this.calc.invoiceDiscountAllowed(0, this.limits());
    return `(max ${verdict.maxAllowed}%)`;
  }

  private revalidate(): void {
    const limits = this.limits();
    this.itemErrors.set(this.itemErrorMap(limits));
    this.invoiceDiscountError.set(this.invoiceError(limits));
  }

  private itemErrorMap(limits: CashierLimits): Record<string, string> {
    const errors: Record<string, string> = {};
    for (const line of this.cart()) {
      const verdict = this.calc.itemDiscountAllowed(line.discountPct, limits);
      if (!verdict.valid) errors[line.id] = this.discountMessage(verdict.maxAllowed);
    }
    return errors;
  }

  private invoiceError(limits: CashierLimits): string {
    const verdict = this.calc.invoiceDiscountAllowed(this.readNumber(this.invoiceDiscountInput()), limits);
    if (verdict.valid) return '';
    return this.discountMessage(verdict.maxAllowed);
  }

  private discountMessage(maxAllowed: number): string {
    return `${posCopy.invalidDiscount} (max ${maxAllowed}%)`;
  }

  private limits(): CashierLimits {
    if (this.auth.signedInPerson()?.owner) {
      return { maxItemDiscountPct: 25, maxInvoiceDiscountPct: 20 };
    }
    return { maxItemDiscountPct: 10, maxInvoiceDiscountPct: 5 };
  }

  private resetDiscounts(): void {
    this.invoiceDiscountInput.set('0');
    this.invoiceDiscountError.set('');
    this.itemErrors.set({});
  }

  private dropItemError(id: string): void {
    const next = { ...this.itemErrors() };
    delete next[id];
    this.itemErrors.set(next);
  }

  private cashCovers(): boolean {
    const cash = this.calc.roundCurrency(this.readNumber(this.checkoutCash()));
    return cash >= 0 && cash >= this.calc.roundCurrency(this.totals().finalTotal);
  }

  private changeDue(): number {
    return this.calc.roundCurrency(this.readNumber(this.checkoutCash()) - this.totals().finalTotal);
  }

  private snapshot(): SaleSnapshot {
    const person = this.auth.signedInPerson();
    return {
      lines: this.cart(),
      totals: this.totals(),
      invoiceDiscountPct: this.readNumber(this.invoiceDiscountInput()),
      cash: this.calc.roundCurrency(this.readNumber(this.checkoutCash())),
      cashierNameEn: person?.nameEn ?? '',
      cashierNameAr: person?.nameAr ?? '',
      employeeId: person?.username ?? '',
    };
  }

  private finishSale(snapshot: SaleSnapshot): void {
    const next = this.deduct(snapshot.lines);
    this.submitting.set(false);
    if (!next) {
      this.checkoutError.set(posCopy.saleStockFailed);
      return;
    }
    this.products.set(next);
    this.cart.set([]);
    this.resetDiscounts();
    this.checkoutOpen.set(false);
    const sale = this.toSale(snapshot);
    this.recordHistory(snapshot, sale.invoiceNumber);
    this.completed.set(sale);
    this.showReceipt.set(true);
  }

  private recordHistory(snapshot: SaleSnapshot, invoiceNumber: string): void {
    this.injector.get(HistoryService).recordCashSale({
      invoiceNumber,
      createdAt: new Date().toISOString(),
      lines: snapshot.lines,
      totals: snapshot.totals,
      invoiceDiscountPct: snapshot.invoiceDiscountPct,
      cash: snapshot.cash,
      cashierNameEn: snapshot.cashierNameEn,
      cashierNameAr: snapshot.cashierNameAr,
      employeeId: snapshot.employeeId,
    });
  }

  private deduct(lines: readonly CartLine[]): PharmacyProduct[] | null {
    const next = this.products().map((product) => this.copyProduct(product));
    for (const line of lines) {
      const batch = this.findBatch(next, line);
      if (!batch || batch.availableQty < line.quantity) return null;
      batch.availableQty -= line.quantity;
    }
    return next;
  }

  private copyProduct(product: PharmacyProduct): PharmacyProduct {
    return { ...product, batches: product.batches.map((batch) => ({ ...batch })) };
  }

  private findBatch(products: PharmacyProduct[], line: CartLine): ProductBatch | undefined {
    return products.find((product) => product.id === line.productId)?.batches.find((batch) => batch.id === line.batchId);
  }

  private toSale(snapshot: SaleSnapshot): CompletedSale {
    const now = new Date();
    return {
      invoiceNumber: this.nextInvoiceNumber(now),
      whenLabel: this.dayAndTime(now),
      receiptWhen: this.dayAndTimeWithSeconds(now),
      cashierName: snapshot.cashierNameAr,
      pharmacyName: pharmacyReceipt.name,
      address: pharmacyReceipt.address,
      phone: pharmacyReceipt.phone,
      footer: posCopy.thankYouReceipt,
      itemCount: snapshot.lines.length,
      unitCount: snapshot.lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotalLabel: this.calc.formatEgp(snapshot.totals.subtotal),
      discountLabel: this.calc.formatEgp(snapshot.totals.totalDiscount),
      hasDiscount: snapshot.totals.totalDiscount > 0,
      finalTotalLabel: this.calc.formatEgp(snapshot.totals.finalTotal),
      cashLabel: this.calc.formatEgp(snapshot.cash),
      changeLabel: this.calc.formatEgp(this.calc.roundCurrency(snapshot.cash - snapshot.totals.finalTotal)),
      lines: snapshot.lines.map((line) => this.toSoldLine(line)),
    };
  }

  private toSoldLine(line: CartLine): SoldLine {
    const discount = this.calc.lineDiscount(line);
    return {
      name: line.productNameAr,
      strength: line.strength,
      batchNumber: line.batchNumber,
      quantity: line.quantity,
      unitPriceLabel: this.calc.formatEgp(line.unitPrice),
      lineTotalLabel: this.calc.formatEgp(this.calc.lineSubtotal(line)),
      discountLabel: this.calc.formatEgp(discount),
      hasDiscount: discount > 0,
    };
  }

  private nextInvoiceNumber(now: Date): string {
    const number = `INV-${now.getFullYear()}-${String(this.invoiceSequence).padStart(5, '0')}`;
    this.invoiceSequence += 1;
    return number;
  }

  private dayAndTime(now: Date): string {
    const time = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${now.toLocaleDateString('ar-EG')} ${time}`;
  }

  private dayAndTimeWithSeconds(now: Date): string {
    const time = now.toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    return `${now.toLocaleDateString('ar-EG')} ${time}`;
  }

  private readNumber(raw: string): number {
    const value = Number(raw);
    return Number.isFinite(value) ? value : 0;
  }
}

const stockLabels: Record<StockState, string> = {
  available: posCopy.inStock,
  low_stock: posCopy.lowStock,
  out_of_stock: posCopy.outOfStock,
  expired_only: posCopy.expiredOnly,
};

const stockTones: Record<StockState, StockTone> = {
  available: 'ok',
  low_stock: 'warn',
  out_of_stock: 'danger',
  expired_only: 'danger',
};

function splitMatch(text: string, query: string): TextPart[] {
  const trimmed = query.trim();
  if (!trimmed) return [{ text, match: false }];
  const pattern = new RegExp(`(${escapePattern(trimmed)})`, 'gi');
  return text
    .split(pattern)
    .filter((part) => part.length > 0)
    .map((part) => ({ text: part, match: part.toLowerCase() === trimmed.toLowerCase() }));
}

function escapePattern(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
