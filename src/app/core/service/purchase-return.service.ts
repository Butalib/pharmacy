import { Service, computed, inject, signal } from '@angular/core';
import {
  PurchaseReturn,
  PurchaseReturnKpiCard,
  PurchaseReturnPager,
  PurchaseReturnRow,
  PurchaseReturnStatusFilter,
} from '../models/purchases/return';
import { createSeedPurchaseReturns } from '../models/purchases/return-seed';
import { purchasesCopy } from '../models/purchases/copy';
import { PermissionService } from './permission.service';
import { PosCalculations } from './pos-calculations.service';
import { SupplierService } from './supplier.service';

const PAGE_SIZE = 8;

@Service()
export class PurchaseReturnService {
  private readonly calc = inject(PosCalculations);
  private readonly permissions = inject(PermissionService);
  private readonly suppliers = inject(SupplierService);

  private readonly returns = signal<PurchaseReturn[]>(createSeedPurchaseReturns());
  private readonly search = signal('');
  private readonly supplierId = signal('all');
  private readonly statusFilter = signal<PurchaseReturnStatusFilter>('all');
  private readonly dateFrom = signal('');
  private readonly dateTo = signal('');
  private readonly page = signal(1);

  readonly searchQuery = computed(() => this.search());
  readonly supplierFilter = computed(() => this.supplierId());
  readonly status = computed(() => this.statusFilter());
  readonly filterDateFrom = computed(() => this.dateFrom());
  readonly filterDateTo = computed(() => this.dateTo());
  readonly catalogRows = computed(() => this.toRows(this.filtered()));
  readonly pager = computed(() => this.toPager(this.catalogRows().length, this.page()));
  readonly rows = computed(() => {
    const all = this.catalogRows();
    const start = (this.pager().page - 1) * PAGE_SIZE;
    return all.slice(start, start + PAGE_SIZE);
  });
  readonly kpis = computed(() => this.toKpis());
  readonly supplierOptions = computed(() =>
    this.suppliers.options().map((item) => ({ id: item.id, label: item.nameAr || item.name })),
  );
  readonly hasActiveFilters = computed(
    () =>
      !!this.search().trim() ||
      this.supplierId() !== 'all' ||
      this.statusFilter() !== 'all' ||
      !!this.dateFrom() ||
      !!this.dateTo(),
  );

  setSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  setSupplier(id: string): void {
    this.supplierId.set(id);
    this.page.set(1);
  }

  setStatus(status: PurchaseReturnStatusFilter): void {
    this.statusFilter.set(status);
    this.page.set(1);
  }

  setDateFrom(value: string): void {
    this.dateFrom.set(value);
    this.page.set(1);
  }

  setDateTo(value: string): void {
    this.dateTo.set(value);
    this.page.set(1);
  }

  clearFilters(): void {
    this.search.set('');
    this.supplierId.set('all');
    this.statusFilter.set('all');
    this.dateFrom.set('');
    this.dateTo.set('');
    this.page.set(1);
  }

  setPage(page: number): void {
    this.page.set(page);
  }

  prevPage(): void {
    this.page.update((current) => Math.max(1, current - 1));
  }

  nextPage(): void {
    this.page.update((current) => Math.min(this.pager().totalPages, current + 1));
  }

  private filtered(): PurchaseReturn[] {
    const query = this.search().trim().toLowerCase();
    return this.returns().filter((item) => {
      if (this.supplierId() !== 'all' && item.supplierId !== this.supplierId()) return false;
      if (this.statusFilter() !== 'all' && item.status !== this.statusFilter()) return false;
      if (this.dateFrom() && item.returnDate < this.dateFrom()) return false;
      if (this.dateTo() && item.returnDate > this.dateTo()) return false;
      if (!query) return true;
      const supplier = this.suppliers.labelFor(item.supplierId).toLowerCase();
      const haystack = [
        item.returnNumber,
        item.invoiceNumber,
        supplier,
        item.reasonAr,
        item.reason,
        ...item.items.flatMap((line) => [line.productName, line.productNameAr, line.batchNumber]),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }

  private toRows(list: readonly PurchaseReturn[]): PurchaseReturnRow[] {
    return list.map((item) => ({
      id: item.id,
      returnNumber: item.returnNumber,
      returnDate: item.returnDate,
      supplierName: this.suppliers.labelFor(item.supplierId),
      invoiceNumber: item.invoiceNumber,
      productsCount: new Set(item.items.map((line) => line.productId)).size,
      returnQty: item.items.reduce((sum, line) => sum + line.returnQty, 0),
      totalAmount: item.totalAmount,
      totalAmountLabel: this.moneyLabel(item.totalAmount),
      reason: item.reasonAr || item.reason,
      status: item.status,
    }));
  }

  private moneyLabel(amount: number): string {
    if (!this.permissions.can('canViewPurchaseCosts')) return purchasesCopy.costRestricted;
    return this.calc.formatEgp(amount);
  }

  private toKpis(): PurchaseReturnKpiCard[] {
    const all = this.returns();
    const completed = all.filter((item) => item.status === 'completed');
    const drafts = all.filter((item) => item.status === 'draft').length;
    const value = this.calc.roundCurrency(completed.reduce((sum, item) => sum + item.totalAmount, 0));
    const monthKey = this.todayIso().slice(0, 7);
    const thisMonth = completed.filter((item) => item.returnDate.startsWith(monthKey)).length;
    return [
      {
        id: 'total',
        label: purchasesCopy.retKpiTotal,
        value: String(completed.length),
        icon: 'refreshCw',
        iconClass: 'bg-slate-100 text-slate-700',
        valueClass: 'text-slate-900',
      },
      {
        id: 'value',
        label: purchasesCopy.retKpiValue,
        value: this.moneyLabel(value),
        icon: 'wallet',
        iconClass: 'bg-orange-50 text-orange-700',
        valueClass: 'text-orange-700',
      },
      {
        id: 'month',
        label: purchasesCopy.retKpiMonth,
        value: String(thisMonth),
        icon: 'fileText',
        iconClass: 'bg-slate-100 text-slate-700',
        valueClass: 'text-slate-900',
      },
      {
        id: 'pending',
        label: purchasesCopy.retKpiPending,
        value: String(drafts),
        icon: 'alertTriangle',
        iconClass: drafts > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500',
        valueClass: drafts > 0 ? 'text-amber-700' : 'text-slate-900',
      },
    ];
  }

  private todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private toPager(total: number, requestedPage: number): PurchaseReturnPager {
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(Math.max(1, requestedPage), totalPages);
    const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const to = Math.min(page * PAGE_SIZE, total);
    return {
      page,
      totalPages,
      total,
      from,
      to,
      pages: Array.from({ length: totalPages }, (_, index) => index + 1),
    };
  }
}
