import { Service } from '@angular/core';
import { BatchStatus } from '../models/inventory/batch-row';
import {
  ExpirationBucket,
  ExpirationThresholds,
  defaultExpirationThresholds,
} from '../models/inventory/expiration';
import { CartLine } from '../models/pos/cart-line';
import { PharmacyProduct, ProductBatch, StockState } from '../models/pos/product';
import {
  CashierLimits,
  DiscountVerdict,
  InvoiceTotals,
  saleDiscountRules,
} from '../models/pos/sale';

const EXPIRING_SOON_DAYS = 90;
const MONEY_FACTOR = 100;
const DAY_MS = 86_400_000;

@Service()
export class PosCalculations {
  roundCurrency(value: number): number {
    return Math.round((Number(value || 0) + Number.EPSILON) * MONEY_FACTOR) / MONEY_FACTOR;
  }

  formatEgp(amount: number): string {
    const safe = Number.isFinite(Number(amount)) ? this.roundCurrency(Number(amount)) : 0;
    const formatted = safe.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${formatted} ج.م`;
  }

  daysUntilExpiry(expiryDate: string): number {
    const today = this.startOfToday();
    const expiry = this.parseDate(expiryDate);
    return Math.floor((expiry.getTime() - today.getTime()) / DAY_MS);
  }

  isBatchExpired(batch: ProductBatch): boolean {
    return this.daysUntilExpiry(batch.expiryDate) < 0;
  }

  isBatchExpiringSoon(batch: ProductBatch): boolean {
    return this.isExpirySoon(batch.expiryDate);
  }

  isExpirySoon(expiryDate: string): boolean {
    const days = this.daysUntilExpiry(expiryDate);
    return days >= 0 && days <= EXPIRING_SOON_DAYS;
  }

  sellableBatches(product: PharmacyProduct): ProductBatch[] {
    return product.batches
      .filter((batch) => this.canSell(batch))
      .sort((left, right) => left.expiryDate.localeCompare(right.expiryDate));
  }

  sellableStock(product: PharmacyProduct): number {
    return this.sellableBatches(product).reduce((sum, batch) => sum + batch.availableQty, 0);
  }

  hasExpiringSoonStock(product: PharmacyProduct): boolean {
    return product.batches.some((batch) => batch.availableQty > 0 && this.isBatchExpiringSoon(batch));
  }

  hasExpiredStock(product: PharmacyProduct): boolean {
    return product.batches.some((batch) => batch.availableQty > 0 && this.isBatchExpired(batch));
  }

  nearestActiveExpiration(product: PharmacyProduct): string | null {
    const sellable = this.sellableBatches(product);
    if (sellable.length > 0) return sellable[0].expiryDate;
    const stocked = this.stockedBatches(product).sort((left, right) => left.expiryDate.localeCompare(right.expiryDate));
    return stocked[0]?.expiryDate ?? null;
  }

  batchStatus(batch: ProductBatch, lowThreshold: number, warningDays = EXPIRING_SOON_DAYS): BatchStatus {
    if (batch.availableQty <= 0) return 'depleted';
    if (this.isBatchExpired(batch)) return 'expired';
    if (this.isExpirySoonWithin(batch.expiryDate, warningDays)) return 'expiring_soon';
    if (batch.availableQty <= lowThreshold) return 'low_qty';
    return 'available';
  }

  expirationCategory(
    batch: ProductBatch,
    thresholds: ExpirationThresholds = defaultExpirationThresholds,
  ): Exclude<ExpirationBucket, 'all'> {
    const days = this.daysUntilExpiry(batch.expiryDate);
    if (days < 0) return 'expired';
    if (days <= thresholds.d30) return 'within_30';
    if (days <= thresholds.d60) return 'within_60';
    if (days <= thresholds.d90) return 'within_90';
    return 'valid';
  }

  isExpirySoonWithin(expiryDate: string, warningDays: number): boolean {
    const days = this.daysUntilExpiry(expiryDate);
    return days >= 0 && days <= warningDays;
  }

  stockState(product: PharmacyProduct): StockState {
    const sellable = this.sellableStock(product);
    if (sellable === 0) return this.onlyExpired(product) ? 'expired_only' : 'out_of_stock';
    if (sellable <= product.lowStockThreshold) return 'low_stock';
    return 'available';
  }

  physicalStock(product: PharmacyProduct): number {
    return product.batches.reduce((sum, batch) => sum + batch.availableQty, 0);
  }

  soonBatchCount(product: PharmacyProduct): number {
    return this.stockedBatches(product).filter((batch) => this.isBatchExpiringSoon(batch)).length;
  }

  expiredBatchCount(product: PharmacyProduct): number {
    return this.stockedBatches(product).filter((batch) => this.isBatchExpired(batch)).length;
  }

  lineGross(line: CartLine): number {
    return this.roundCurrency(line.unitPrice * line.quantity);
  }

  lineDiscount(line: CartLine): number {
    if (!this.itemDiscountsOpen()) return 0;
    const gross = this.lineGross(line);
    if (saleDiscountRules.discountType === 'fixed') return this.cappedAmount(gross, line.discountPct);
    const percent = Math.min(100, Math.max(0, line.discountPct));
    return this.roundCurrency((gross * percent) / 100);
  }

  lineSubtotal(line: CartLine): number {
    return Math.max(0, this.roundCurrency(this.lineGross(line) - this.lineDiscount(line)));
  }

  invoiceTotals(lines: readonly CartLine[], invoiceDiscountValue: number): InvoiceTotals {
    const subtotal = this.sumGross(lines);
    const itemDiscountsTotal = this.sumItemDiscounts(lines);
    const afterItems = Math.max(0, this.roundCurrency(subtotal - itemDiscountsTotal));
    const invoiceDiscountAmount = this.invoiceShare(afterItems, invoiceDiscountValue);
    const totalDiscount = this.roundCurrency(itemDiscountsTotal + invoiceDiscountAmount);
    const net = Math.max(0, this.roundCurrency(subtotal - totalDiscount));
    return this.withTax(subtotal, itemDiscountsTotal, invoiceDiscountAmount, totalDiscount, net);
  }

  itemDiscountAllowed(discountValue: number, limits: CashierLimits): DiscountVerdict {
    return this.discountAllowed(discountValue, limits.maxItemDiscountPct, saleDiscountRules.allowItemDiscounts);
  }

  invoiceDiscountAllowed(discountValue: number, limits: CashierLimits): DiscountVerdict {
    return this.discountAllowed(
      discountValue,
      limits.maxInvoiceDiscountPct,
      saleDiscountRules.allowInvoiceDiscounts,
    );
  }

  private stockedBatches(product: PharmacyProduct): ProductBatch[] {
    return product.batches.filter((batch) => batch.availableQty > 0);
  }

  private canSell(batch: ProductBatch): boolean {
    return batch.availableQty > 0 && !this.isBatchExpired(batch);
  }

  private onlyExpired(product: PharmacyProduct): boolean {
    const physical = product.batches.reduce((sum, batch) => sum + batch.availableQty, 0);
    return physical > 0 && this.sellableStock(product) === 0;
  }

  private itemDiscountsOpen(): boolean {
    return saleDiscountRules.discountsEnabled && saleDiscountRules.allowItemDiscounts;
  }

  private cappedAmount(gross: number, value: number): number {
    return Math.min(gross, this.roundCurrency(Math.max(0, value)));
  }

  private sumGross(lines: readonly CartLine[]): number {
    return this.roundCurrency(lines.reduce((sum, line) => sum + this.lineGross(line), 0));
  }

  private sumItemDiscounts(lines: readonly CartLine[]): number {
    return this.roundCurrency(lines.reduce((sum, line) => sum + this.lineDiscount(line), 0));
  }

  private invoiceShare(afterItems: number, invoiceDiscountValue: number): number {
    if (!saleDiscountRules.discountsEnabled || !saleDiscountRules.allowInvoiceDiscounts) return 0;
    const raw = Math.max(0, Number.isFinite(invoiceDiscountValue) ? invoiceDiscountValue : 0);
    if (saleDiscountRules.discountType === 'fixed') return this.cappedAmount(afterItems, raw);
    const percent = Math.min(100, raw);
    return Math.min(afterItems, this.roundCurrency((afterItems * percent) / 100));
  }

  private withTax(
    subtotal: number,
    itemDiscountsTotal: number,
    invoiceDiscountAmount: number,
    totalDiscount: number,
    net: number,
  ): InvoiceTotals {
    const tax = this.taxOf(net);
    return {
      subtotal,
      itemDiscountsTotal,
      invoiceDiscountAmount,
      totalDiscount,
      taxEnabled: tax.enabled,
      taxName: saleDiscountRules.taxName,
      taxRate: tax.rate,
      taxAmount: tax.amount,
      finalTotal: tax.total,
    };
  }

  private taxOf(net: number): { enabled: boolean; rate: number; amount: number; total: number } {
    const enabled = saleDiscountRules.taxEnabled && saleDiscountRules.taxRate > 0 && net > 0;
    if (!enabled) return { enabled: false, rate: 0, amount: 0, total: net };
    if (saleDiscountRules.taxMethod === 'included') return this.includedTax(net);
    const amount = this.roundCurrency((net * saleDiscountRules.taxRate) / 100);
    return { enabled: true, rate: saleDiscountRules.taxRate, amount, total: this.roundCurrency(net + amount) };
  }

  private includedTax(net: number): { enabled: boolean; rate: number; amount: number; total: number } {
    const preTax = this.roundCurrency(net / (1 + saleDiscountRules.taxRate / 100));
    const amount = Math.max(0, this.roundCurrency(net - preTax));
    return { enabled: true, rate: saleDiscountRules.taxRate, amount, total: net };
  }

  private discountAllowed(value: number, employeeMax: number, featureOn: boolean): DiscountVerdict {
    if (!saleDiscountRules.discountsEnabled || !featureOn) {
      return { valid: !(value > 0), maxAllowed: 0 };
    }
    const systemMax = saleDiscountRules.maxDiscountLimitEnabled ? saleDiscountRules.maxDiscountLimitValue : 100;
    const maxAllowed = Math.min(employeeMax, systemMax);
    const inRange = Number.isFinite(value) && value >= 0 && value <= 100;
    return { valid: inRange && value <= maxAllowed, maxAllowed };
  }

  private startOfToday(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  private parseDate(expiryDate: string): Date {
    const [year, month, day] = expiryDate.split('-').map(Number);
    return new Date(year || 1970, (month || 1) - 1, day || 1);
  }
}
