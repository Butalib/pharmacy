import { Service, computed, inject, signal } from '@angular/core';
import { historyCopy } from '../models/history/copy';
import {
  HistoryDatePreset,
  HistoryFilterPatch,
  HistoryFilters,
  HistoryInvoiceDetail,
  HistoryInvoiceRow,
  HistoryKpiCard,
  HistoryReceiptLine,
  HistoryReturnDialog,
  HistoryReturnLineView,
  HistoryReturnView,
  InvoiceStatus,
  SalesInvoice,
  SalesInvoiceItem,
  SalesReturnLine,
  SalesReturnRecord,
  emptyHistoryFilters,
} from '../models/history/invoice';
import { createSeedInvoices } from '../models/history/invoice-seed';
import { CartLine } from '../models/pos/cart-line';
import { InvoiceTotals, pharmacyReceipt } from '../models/pos/sale';
import { accessDeniedCopy } from '../models/access/copy';
import { AuthService } from './auth.service';
import { PermissionService } from './permission.service';
import { PosCalculations } from './pos-calculations.service';
import { PosService } from './pos.service';

export interface CashSaleRecord {
  invoiceNumber: string;
  createdAt: string;
  lines: readonly CartLine[];
  totals: InvoiceTotals;
  invoiceDiscountPct: number;
  cash: number;
  cashierNameEn: string;
  cashierNameAr: string;
  employeeId: string;
}

@Service()
export class HistoryService {
  private readonly auth = inject(AuthService);
  private readonly permissions = inject(PermissionService);
  private readonly calc = inject(PosCalculations);
  private readonly pos = inject(PosService);
  private readonly invoices = signal<SalesInvoice[]>(createSeedInvoices());
  private readonly filters = signal<HistoryFilters>(emptyHistoryFilters);
  private readonly detailNo = signal<string | null>(null);
  private readonly returnNo = signal<string | null>(null);
  private readonly returnQty = signal<Readonly<Record<string, number>>>({});
  private readonly returnReason = signal('');
  private readonly returnError = signal('');

  readonly filterState = computed(() => this.filters());
  readonly datePreset = computed(() => this.presetOf(this.filters()));
  readonly kpis = computed(() => this.toKpis(this.matched()));
  readonly rows = computed(() => this.matched().map((invoice) => this.toRow(invoice)));
  readonly detail = computed(() => this.toDetail(this.detailNo()));
  readonly returnDialog = computed(() => this.toReturnDialog(this.returnNo()));

  patchFilter(patch: HistoryFilterPatch): void {
    this.filters.update((current) => ({ ...current, ...patch }));
  }

  setToday(): void {
    const today = this.isoDay(new Date());
    this.filters.update((current) => ({ ...current, dateFrom: today, dateTo: today }));
  }

  setLast7(): void {
    const today = new Date();
    const past = new Date();
    past.setDate(today.getDate() - 7);
    this.filters.update((current) => ({
      ...current,
      dateFrom: this.isoDay(past),
      dateTo: this.isoDay(today),
    }));
  }

  setAllDates(): void {
    this.filters.update((current) => ({ ...current, dateFrom: '', dateTo: '' }));
  }

  clearFilters(): void {
    this.filters.set(emptyHistoryFilters);
  }

  openDetail(invoiceNumber: string): void {
    this.returnNo.set(null);
    this.detailNo.set(invoiceNumber);
  }

  openReturn(invoiceNumber: string): void {
    if (!this.permissions.can('canProcessReturn')) {
      this.returnError.set(accessDeniedCopy.actionDenied);
      return;
    }
    const invoice = this.find(invoiceNumber);
    if (!invoice) return;
    this.detailNo.set(null);
    this.returnQty.set(this.zeroQty(invoice));
    this.returnReason.set('');
    this.returnError.set('');
    this.returnNo.set(invoiceNumber);
  }

  closeModal(): void {
    this.detailNo.set(null);
    this.returnNo.set(null);
  }

  modalOpen(): boolean {
    return this.detailNo() !== null || this.returnNo() !== null;
  }

  setReturnQty(key: string, raw: string, max: number): void {
    const qty = this.clampedQty(raw, max);
    this.returnQty.update((current) => ({ ...current, [key]: qty }));
    this.returnError.set('');
  }

  setReturnReason(value: string): void {
    this.returnReason.set(value);
  }

  confirmReturn(): void {
    if (!this.permissions.can('canProcessReturn')) {
      this.returnError.set(accessDeniedCopy.actionDenied);
      return;
    }
    const invoiceNumber = this.returnNo();
    if (!invoiceNumber) return;
    const result = this.applyReturn(invoiceNumber);
    if (!result.ok) {
      this.returnError.set(result.message);
      return;
    }
    this.returnNo.set(null);
    this.detailNo.set(invoiceNumber);
  }

  recordCashSale(sale: CashSaleRecord): void {
    this.invoices.update((list) => [this.toInvoice(sale), ...list]);
  }

  allInvoices(): readonly SalesInvoice[] {
    return this.invoices();
  }

  salesForEmployee(employeeId: string): readonly SalesInvoice[] {
    return this.invoices().filter((invoice) => invoice.employeeId === employeeId);
  }

  private matched(): SalesInvoice[] {
    const filters = this.filters();
    return this.invoices().filter((invoice) => this.passes(invoice, filters));
  }

  private passes(invoice: SalesInvoice, filters: HistoryFilters): boolean {
    const query = filters.query.trim().toLowerCase();
    if (query && !invoice.invoiceNumber.toLowerCase().includes(query)) return false;
    const day = invoice.createdAt.slice(0, 10);
    if (filters.dateFrom && day < filters.dateFrom) return false;
    if (filters.dateTo && day > filters.dateTo) return false;
    return true;
  }

  private toKpis(list: readonly SalesInvoice[]): readonly HistoryKpiCard[] {
    const sales = this.sumSales(list);
    const returns = this.sumReturns(list);
    const net = this.calc.roundCurrency(sales - returns);
    return [
      {
        id: 'tx',
        label: historyCopy.kpiTransactions,
        value: String(list.length),
        icon: 'receipt',
        iconClass: 'bg-slate-100 text-slate-700',
        valueClass: 'text-slate-900',
      },
      {
        id: 'sales',
        label: historyCopy.kpiTotalSales,
        value: this.calc.formatEgp(sales),
        icon: 'trendingUp',
        iconClass: 'bg-emerald-50 text-emerald-700',
        valueClass: 'text-emerald-700',
      },
      {
        id: 'returns',
        label: historyCopy.kpiTotalReturns,
        value: this.calc.formatEgp(returns),
        icon: 'rotateCcw',
        iconClass: returns > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500',
        valueClass: returns > 0 ? 'text-amber-700' : 'text-slate-900',
      },
      {
        id: 'net',
        label: historyCopy.kpiNetSales,
        value: this.calc.formatEgp(net),
        icon: 'banknote',
        iconClass: 'bg-teal-50 text-teal-700',
        valueClass: 'text-teal-800',
      },
    ];
  }

  private sumSales(list: readonly SalesInvoice[]): number {
    return this.calc.roundCurrency(list.reduce((sum, invoice) => sum + invoice.finalTotal, 0));
  }

  private sumReturns(list: readonly SalesInvoice[]): number {
    return this.calc.roundCurrency(
      list.reduce((sum, invoice) => sum + invoice.returns.reduce((inner, row) => inner + row.totalRefund, 0), 0),
    );
  }

  private toRow(invoice: SalesInvoice): HistoryInvoiceRow {
    return {
      invoiceNumber: invoice.invoiceNumber,
      whenLabel: this.dateTime(invoice.createdAt),
      cashierName: invoice.employeeNameAr,
      itemCount: invoice.items.reduce((sum, item) => sum + item.quantity, 0),
      totalLabel: this.calc.formatEgp(invoice.finalTotal),
      status: invoice.status,
      statusLabel: this.statusLabel(invoice.status),
      statusTone: this.statusTone(invoice.status),
      canReturn:
        this.permissions.can('canProcessReturn') &&
        invoice.items.some((item) => item.returnedQty < item.quantity),
    };
  }

  private toDetail(invoiceNumber: string | null): HistoryInvoiceDetail | null {
    if (!invoiceNumber) return null;
    const invoice = this.find(invoiceNumber);
    if (!invoice) return null;
    return {
      invoiceNumber: invoice.invoiceNumber,
      statusLabel: this.statusLabel(invoice.status),
      lines: invoice.items.map((item) => ({
        name: item.productNameAr,
        batchNumber: item.batchNumber,
        quantity: item.quantity,
        lineTotalLabel: this.calc.formatEgp(item.lineTotal),
        returnedQty: item.returnedQty,
      })),
      returns: invoice.returns.map((row) => this.toReturnView(row)),
      pharmacyName: pharmacyReceipt.name,
      address: pharmacyReceipt.address,
      phone: pharmacyReceipt.phone,
      receiptWhen: this.dateTimeWithSeconds(invoice.createdAt),
      cashierName: invoice.employeeNameAr,
      footer: historyCopy.thankYouReceipt,
      subtotalLabel: this.calc.formatEgp(invoice.subtotal),
      discountLabel: this.calc.formatEgp(invoice.totalDiscount),
      hasDiscount: invoice.totalDiscount > 0,
      finalTotalLabel: this.calc.formatEgp(invoice.finalTotal),
      cashLabel: this.calc.formatEgp(invoice.cashReceived),
      changeLabel: this.calc.formatEgp(invoice.changeDue),
      receiptLines: invoice.items.map((item) => this.toReceiptLine(item)),
    };
  }

  private toReturnView(row: SalesReturnRecord): HistoryReturnView {
    return {
      returnId: row.returnId,
      refundLabel: this.calc.formatEgp(row.totalRefund),
      byName: row.processedByNameAr,
      reason: row.reason,
      itemsLabel: row.items.map((item) => `${item.productNameAr} ×${item.quantityReturned}`).join('، '),
    };
  }

  private toReceiptLine(item: SalesInvoiceItem): HistoryReceiptLine {
    return {
      name: item.productNameAr,
      strength: item.strength,
      batchNumber: item.batchNumber,
      quantity: item.quantity,
      unitPriceLabel: this.calc.formatEgp(item.unitPrice),
      lineTotalLabel: this.calc.formatEgp(item.lineTotal),
      discountLabel: this.calc.formatEgp(item.discountAmount),
      hasDiscount: item.discountAmount > 0,
    };
  }

  private toReturnDialog(invoiceNumber: string | null): HistoryReturnDialog | null {
    if (!invoiceNumber) return null;
    const invoice = this.find(invoiceNumber);
    if (!invoice) return null;
    const lines = invoice.items.map((item) => this.toReturnLine(item));
    const refund = this.estimateRefund(invoice, this.returnQty());
    return {
      invoiceNumber: invoice.invoiceNumber,
      lines,
      reason: this.returnReason(),
      refundLabel: this.calc.formatEgp(refund),
      refundAmount: refund,
      error: this.returnError(),
    };
  }

  private toReturnLine(item: SalesInvoiceItem): HistoryReturnLineView {
    const key = this.lineKey(item);
    const maxReturnable = item.quantity - item.returnedQty;
    return {
      key,
      name: item.productNameAr,
      batchNumber: item.batchNumber,
      soldQty: item.quantity,
      returnedQty: item.returnedQty,
      maxReturnable,
      qty: this.returnQty()[key] ?? 0,
      disabled: maxReturnable <= 0,
    };
  }

  private applyReturn(invoiceNumber: string): { ok: true } | { ok: false; message: string } {
    const invoice = this.find(invoiceNumber);
    if (!invoice) return { ok: false, message: historyCopy.returnEmpty };
    const qtyMap = this.returnQty();
    const person = this.auth.signedInPerson();
    const built = this.buildReturn(invoice, qtyMap, person?.username ?? '', person?.nameEn ?? '', person?.nameAr ?? '');
    if (!built) return { ok: false, message: historyCopy.returnEmpty };
    this.restock(built.lines);
    this.invoices.update((list) => list.map((row) => (row.invoiceNumber === invoiceNumber ? built.invoice : row)));
    return { ok: true };
  }

  private buildReturn(
    invoice: SalesInvoice,
    qtyMap: Readonly<Record<string, number>>,
    employeeId: string,
    nameEn: string,
    nameAr: string,
  ): { invoice: SalesInvoice; lines: readonly SalesReturnLine[] } | null {
    const factor = 1 - (invoice.invoiceDiscountPct || 0) / 100;
    const returnLines: SalesReturnLine[] = [];
    let totalRefund = 0;
    const items = invoice.items.map((item) => {
      const qty = Math.min(Math.floor(qtyMap[this.lineKey(item)] || 0), item.quantity - item.returnedQty);
      if (qty <= 0) return item;
      const unitNet = this.calc.roundCurrency((item.lineTotal / item.quantity) * factor);
      const lineRefund = this.calc.roundCurrency(unitNet * qty);
      totalRefund = this.calc.roundCurrency(totalRefund + lineRefund);
      returnLines.push({
        productId: item.productId,
        batchId: item.batchId,
        batchNumber: item.batchNumber,
        productName: item.productName,
        productNameAr: item.productNameAr,
        quantityReturned: qty,
        refundUnitAmount: unitNet,
        refundLineTotal: lineRefund,
      });
      return { ...item, returnedQty: item.returnedQty + qty };
    });
    if (returnLines.length === 0) return null;
    const record: SalesReturnRecord = {
      returnId: `RET-${Date.now().toString().slice(-6)}`,
      invoiceNumber: invoice.invoiceNumber,
      createdAt: new Date().toISOString(),
      processedById: employeeId,
      processedByName: nameEn,
      processedByNameAr: nameAr,
      reason: this.returnReason().trim() || 'Customer Return',
      items: returnLines,
      totalRefund,
    };
    return {
      lines: returnLines,
      invoice: {
        ...invoice,
        items,
        status: this.nextStatus(items),
        returns: [record, ...invoice.returns],
      },
    };
  }

  private restock(lines: readonly SalesReturnLine[]): void {
    for (const line of lines) {
      const product = this.pos.catalog().find((row) => row.id === line.productId);
      const batch = product?.batches.find((row) => row.id === line.batchId);
      if (!batch) continue;
      this.pos.applyInventoryBatchQty(line.productId, line.batchId, batch.availableQty + line.quantityReturned);
    }
  }

  private toInvoice(sale: CashSaleRecord): SalesInvoice {
    const items = sale.lines.map((line) => this.toSaleItem(line));
    return {
      invoiceNumber: sale.invoiceNumber,
      createdAt: sale.createdAt,
      employeeId: sale.employeeId,
      employeeName: sale.cashierNameEn,
      employeeNameAr: sale.cashierNameAr,
      items,
      subtotal: sale.totals.subtotal,
      itemDiscountsTotal: sale.totals.itemDiscountsTotal,
      invoiceDiscountPct: sale.invoiceDiscountPct,
      invoiceDiscountAmount: sale.totals.invoiceDiscountAmount,
      totalDiscount: sale.totals.totalDiscount,
      finalTotal: sale.totals.finalTotal,
      paymentMethod: 'cash',
      cashReceived: sale.cash,
      changeDue: this.calc.roundCurrency(sale.cash - sale.totals.finalTotal),
      status: 'completed',
      returns: [],
    };
  }

  private toSaleItem(line: CartLine): SalesInvoiceItem {
    const discountAmount = this.calc.lineDiscount(line);
    return {
      productId: line.productId,
      batchId: line.batchId,
      batchNumber: line.batchNumber,
      expiryDate: line.expiryDate,
      productName: line.productName,
      productNameAr: line.productNameAr,
      strength: line.strength,
      dosageForm: line.dosageForm,
      dosageFormAr: line.dosageFormAr,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      discountPct: line.discountPct,
      discountAmount,
      lineTotal: this.calc.lineSubtotal(line),
      returnedQty: 0,
    };
  }

  private estimateRefund(invoice: SalesInvoice, qtyMap: Readonly<Record<string, number>>): number {
    const factor = 1 - (invoice.invoiceDiscountPct || 0) / 100;
    let sum = 0;
    for (const item of invoice.items) {
      const qty = qtyMap[this.lineKey(item)] || 0;
      if (qty <= 0) continue;
      const unitNet = this.calc.roundCurrency((item.lineTotal / item.quantity) * factor);
      sum = this.calc.roundCurrency(sum + unitNet * qty);
    }
    return sum;
  }

  private nextStatus(items: readonly SalesInvoiceItem[]): InvoiceStatus {
    if (items.every((item) => item.returnedQty >= item.quantity)) return 'returned';
    if (items.some((item) => item.returnedQty > 0)) return 'partially_returned';
    return 'completed';
  }

  private zeroQty(invoice: SalesInvoice): Record<string, number> {
    const map: Record<string, number> = {};
    for (const item of invoice.items) map[this.lineKey(item)] = 0;
    return map;
  }

  private find(invoiceNumber: string): SalesInvoice | undefined {
    return this.invoices().find((invoice) => invoice.invoiceNumber === invoiceNumber);
  }

  private lineKey(item: Pick<SalesInvoiceItem, 'productId' | 'batchId'>): string {
    return `${item.productId}::${item.batchId}`;
  }

  private statusLabel(status: InvoiceStatus): string {
    if (status === 'returned') return historyCopy.statusReturned;
    if (status === 'partially_returned') return historyCopy.statusPartialReturn;
    return historyCopy.statusCompleted;
  }

  private statusTone(status: InvoiceStatus): string {
    if (status === 'returned') return 'text-red-700';
    if (status === 'partially_returned') return 'text-amber-700';
    return 'text-emerald-700';
  }

  private presetOf(filters: HistoryFilters): HistoryDatePreset {
    const today = this.isoDay(new Date());
    const past = new Date();
    past.setDate(past.getDate() - 7);
    const past7 = this.isoDay(past);
    if (filters.dateFrom === today && filters.dateTo === today) return 'today';
    if (filters.dateFrom === past7 && filters.dateTo === today) return 'last7';
    if (!filters.dateFrom && !filters.dateTo) return 'all';
    return 'custom';
  }

  private clampedQty(raw: string, max: number): number {
    const value = Math.floor(Number(raw));
    if (!Number.isFinite(value) || value < 0) return 0;
    return Math.min(value, max);
  }

  private isoDay(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  private dateTime(iso: string): string {
    const date = new Date(iso);
    const time = date.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${date.toLocaleDateString('ar-EG')} ${time}`;
  }

  private dateTimeWithSeconds(iso: string): string {
    const date = new Date(iso);
    const time = date.toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    return `${date.toLocaleDateString('ar-EG')} ${time}`;
  }
}
