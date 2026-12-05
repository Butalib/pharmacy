import { Service, computed, inject, signal } from '@angular/core';
import {
  PurchaseDetail,
  PurchaseForm,
  PurchaseFormErrors,
  PurchaseFormFieldErrors,
  PurchaseFormPatch,
  PurchaseInvoice,
  PurchaseKpiCard,
  PurchaseLineFieldErrors,
  PurchaseLineForm,
  PurchaseLineItem,
  PurchaseLineView,
  PurchasePager,
  PurchaseAttachment,
  PurchasePaymentStatus,
  PurchaseProductHit,
  PurchaseRow,
  PurchaseTotals,
  PurchaseValidationError,
  emptyPurchaseForm,
  emptyPurchaseFormErrors,
} from '../models/purchases/invoice';
import {
  PurchaseEmployeeOption,
  PurchaseListFilters,
  PurchaseListKpiFilter,
  PurchaseReturnLinkStatus,
  PurchaseSortKey,
  emptyPurchaseListFilters,
} from '../models/purchases/filters';
import { PurchaseReturn } from '../models/purchases/return';
import { createSeedPurchaseInvoices } from '../models/purchases/invoice-seed';
import { createSeedPurchaseReturns } from '../models/purchases/return-seed';
import { purchasesCopy } from '../models/purchases/copy';
import { PermissionService } from './permission.service';
import { PosCalculations } from './pos-calculations.service';
import { PosService } from './pos.service';
import { SupplierService } from './supplier.service';

const PAGE_SIZE = 8;
const PRODUCT_RESULT_LIMIT = 8;

interface EnrichedInvoice extends PurchaseInvoice {
  supplierName: string;
  productsCount: number;
  totalQuantity: number;
  outstandingAmount: number;
  paymentStatus: PurchasePaymentStatus;
  returnStatus: PurchaseReturnLinkStatus;
  returnedUnits: number;
}

@Service()
export class PurchaseService {
  private readonly calc = inject(PosCalculations);
  private readonly permissions = inject(PermissionService);
  private readonly pos = inject(PosService);
  private readonly suppliers = inject(SupplierService);

  private readonly invoices = signal<PurchaseInvoice[]>(createSeedPurchaseInvoices());
  private readonly returns = signal<PurchaseReturn[]>(createSeedPurchaseReturns());
  private readonly search = signal('');
  private readonly listFilters = signal<PurchaseListFilters>({ ...emptyPurchaseListFilters });
  private readonly kpiFilter = signal<PurchaseListKpiFilter>('all');
  private readonly overviewFrom = signal('');
  private readonly overviewTo = signal('');
  private readonly sortKey = signal<PurchaseSortKey>('purchaseDate');
  private readonly sortAsc = signal(false);
  private readonly page = signal(1);
  private readonly form = signal<PurchaseForm>(emptyPurchaseForm);
  private readonly errors = signal<PurchaseFormErrors>(emptyPurchaseFormErrors);
  private readonly dirty = signal(false);
  private readonly editId = signal<string | null>(null);
  private readonly productSearch = signal('');
  private readonly supplierSearch = signal('');
  private readonly supplierMenuOpen = signal(false);

  readonly searchQuery = computed(() => this.search());
  readonly filters = computed(() => this.listFilters());
  readonly activeKpi = computed(() => this.kpiFilter());
  readonly overviewDateFrom = computed(() => this.overviewFrom());
  readonly overviewDateTo = computed(() => this.overviewTo());
  readonly currentSortKey = computed(() => this.sortKey());
  readonly currentSortAsc = computed(() => this.sortAsc());
  readonly formState = computed(() => this.form());
  readonly formErrors = computed(() => this.errors());
  readonly isDirty = computed(() => this.dirty());
  readonly productSearchQuery = computed(() => this.productSearch());
  readonly supplierSearchQuery = computed(() => this.supplierSearch());
  readonly isSupplierMenuOpen = computed(() => this.supplierMenuOpen());
  readonly formTotals = computed(() => this.calculateTotals(this.form()));
  readonly selectedSupplier = computed(() => {
    const id = this.form().supplierId;
    return id ? this.suppliers.detail(id) : null;
  });
  readonly supplierChoices = computed(() => this.filteredSuppliers());
  readonly supplierFilterOptions = computed(() =>
    this.suppliers.options().map((item) => ({ id: item.id, label: item.nameAr || item.name })),
  );
  readonly employeeOptions = computed(() => this.toEmployeeOptions());
  readonly productHits = computed(() => this.toProductHits());
  readonly enriched = computed(() => this.toEnriched(this.invoices()));
  readonly catalogRows = computed(() => this.toRows(this.sorted(this.filtered())));
  readonly activeFilterCount = computed(() => this.countActiveFilters());
  readonly pager = computed(() => this.toPager(this.catalogRows().length, this.page()));
  readonly rows = computed(() => {
    const all = this.catalogRows();
    const start = (this.pager().page - 1) * PAGE_SIZE;
    return all.slice(start, start + PAGE_SIZE);
  });
  readonly kpis = computed(() => this.toKpis());
  readonly returnsList = computed(() => this.returns());

  allInvoices(): readonly PurchaseInvoice[] {
    return this.invoices();
  }

  allReturns(): readonly PurchaseReturn[] {
    return this.returns();
  }

  setSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  clearSearch(): void {
    this.search.set('');
    this.page.set(1);
  }

  patchListFilters(patch: Partial<PurchaseListFilters>): void {
    this.listFilters.update((current) => ({ ...current, ...patch }));
    this.page.set(1);
  }

  clearListFilters(): void {
    this.search.set('');
    this.listFilters.set({ ...emptyPurchaseListFilters });
    this.kpiFilter.set('all');
    this.page.set(1);
  }

  setKpiFilter(filter: PurchaseListKpiFilter): void {
    this.kpiFilter.set(filter);
    const next: PurchaseListFilters = { ...emptyPurchaseListFilters };
    if (filter === 'confirmed') next.status = 'confirmed';
    if (filter === 'paid') {
      next.status = 'confirmed';
      next.paymentStatus = 'paid';
    }
    if (filter === 'unpaid') {
      next.status = 'confirmed';
      next.paymentStatus = 'unpaid';
    }
    if (filter === 'partially_paid') {
      next.status = 'confirmed';
      next.paymentStatus = 'partially_paid';
    }
    this.listFilters.set(next);
    this.page.set(1);
  }

  setOverviewFrom(value: string): void {
    this.overviewFrom.set(value);
  }

  setOverviewTo(value: string): void {
    this.overviewTo.set(value);
  }

  resetOverviewPeriod(): void {
    this.overviewFrom.set('');
    this.overviewTo.set('');
  }

  setSort(key: PurchaseSortKey): void {
    if (this.sortKey() === key) this.sortAsc.update((value) => !value);
    else {
      this.sortKey.set(key);
      this.sortAsc.set(key === 'purchaseDate' ? false : true);
    }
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

  beginCreate(): void {
    const today = this.todayIso();
    this.editId.set(null);
    this.form.set({
      ...emptyPurchaseForm,
      invoiceNumber: this.nextInvoiceNumber(),
      purchaseDate: today,
      receivingDate: today,
    });
    this.resetWorkspaceHelpers();
  }

  beginEdit(id: string): void {
    const invoice = this.find(id);
    if (!invoice) throw new Error(purchasesCopy.notFound);
    if (invoice.status !== 'draft') throw new Error(purchasesCopy.errConfirmedEdit);
    this.editId.set(id);
    this.form.set(this.toForm(invoice));
    this.resetWorkspaceHelpers();
  }

  patchForm(patch: PurchaseFormPatch): void {
    this.form.update((current) => ({ ...current, ...patch }));
    this.dirty.set(true);
  }

  setProductSearch(value: string): void {
    this.productSearch.set(value);
  }

  clearProductSearch(): void {
    this.productSearch.set('');
  }

  toggleSupplierMenu(): void {
    this.supplierMenuOpen.update((open) => !open);
    if (!this.supplierMenuOpen()) this.supplierSearch.set('');
  }

  closeSupplierMenu(): void {
    this.supplierMenuOpen.set(false);
    this.supplierSearch.set('');
  }

  setSupplierSearch(value: string): void {
    this.supplierSearch.set(value);
  }

  selectSupplier(supplierId: string): void {
    this.patchForm({ supplierId });
    this.closeSupplierMenu();
  }

  addProductLine(productId: string): void {
    const product = this.pos.productById(productId);
    if (!product) return;
    this.form.update((current) => ({
      ...current,
      items: [...current.items, this.newLineFromProduct(productId)],
    }));
    this.dirty.set(true);
  }

  duplicateProductLine(productId: string): void {
    this.addProductLine(productId);
  }

  patchLine(lineId: string, patch: Partial<PurchaseLineForm>): void {
    this.form.update((current) => ({
      ...current,
      items: current.items.map((item) => (item.lineId === lineId ? { ...item, ...patch } : item)),
    }));
    this.dirty.set(true);
  }

  removeLine(lineId: string): void {
    this.form.update((current) => ({
      ...current,
      items: current.items.filter((item) => item.lineId !== lineId),
    }));
    this.dirty.set(true);
  }

  addAttachments(files: readonly File[]): void {
    if (files.length === 0) return;
    const next: PurchaseAttachment[] = files.map((file) => ({
      id: `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: file.name,
      sizeLabel: this.formatFileSize(file.size),
    }));
    this.form.update((current) => ({
      ...current,
      attachments: [...current.attachments, ...next],
    }));
    this.dirty.set(true);
  }

  removeAttachment(id: string): void {
    this.form.update((current) => ({
      ...current,
      attachments: current.attachments.filter((item) => item.id !== id),
    }));
    this.dirty.set(true);
  }

  lineTotalLabel(line: PurchaseLineForm): string {
    return this.calc.formatEgp(this.lineTotals(line, this.form().taxEnabled).lineTotal);
  }

  isNearExpiry(expiryDate: string): boolean {
    const value = expiryDate.trim();
    if (!value) return false;
    const today = this.todayIso();
    if (value <= today) return false;
    return this.calc.daysUntilExpiry(value) <= 90;
  }

  resetForm(): void {
    const id = this.editId();
    if (id) this.beginEdit(id);
    else this.beginCreate();
  }

  detail(id: string): PurchaseDetail | null {
    const invoice = this.find(id);
    return invoice ? this.toDetail(invoice) : null;
  }

  save(): PurchaseInvoice {
    const draft = this.normalized(this.form());
    const errors = this.validate(draft, this.editId());
    if (Object.keys(errors.fields).length > 0 || Object.keys(errors.lines).length > 0) {
      this.errors.set(errors);
      throw new PurchaseValidationError(errors);
    }

    const totals = this.calculateTotals(draft);
    const editingId = this.editId();
    if (editingId) {
      const previous = this.find(editingId);
      if (!previous) throw new Error(purchasesCopy.notFound);
      if (previous.status !== 'draft') throw new Error(purchasesCopy.errConfirmedEdit);
      const updated: PurchaseInvoice = {
        ...previous,
        ...this.toInvoiceFields(draft, totals),
        items: this.toLineItems(draft),
      };
      this.invoices.update((list) => list.map((item) => (item.id === editingId ? updated : item)));
      this.dirty.set(false);
      this.errors.set(emptyPurchaseFormErrors);
      return updated;
    }

    const created: PurchaseInvoice = {
      id: `pinv-${Date.now().toString(36)}`,
      status: 'draft',
      paidAmount: 0,
      createdAt: this.todayIso(),
      notes: '',
      ...this.toInvoiceFields(draft, totals),
      createdById: 'emp-01',
      items: this.toLineItems(draft),
    };
    this.invoices.update((list) => [created, ...list]);
    this.editId.set(created.id);
    this.dirty.set(false);
    this.errors.set(emptyPurchaseFormErrors);
    return created;
  }

  remove(id: string): void {
    const invoice = this.find(id);
    if (!invoice) throw new Error(purchasesCopy.notFound);
    if (invoice.status !== 'draft') throw new Error(purchasesCopy.errConfirmedDelete);
    this.invoices.update((list) => list.filter((item) => item.id !== id));
  }

  labelFor(id: string): string {
    const invoice = this.find(id);
    return invoice?.invoiceNumber || id;
  }

  private filtered(): EnrichedInvoice[] {
    const query = this.search().trim().toLowerCase();
    const filters = this.listFilters();
    const kpi = this.kpiFilter();
    return this.enriched().filter((item) => {
      if (filters.supplierId !== 'all' && item.supplierId !== filters.supplierId) return false;
      if (filters.status !== 'all' && item.status !== filters.status) return false;
      if (filters.paymentStatus !== 'all' && item.paymentStatus !== filters.paymentStatus) return false;
      if (filters.returnStatus !== 'all' && item.returnStatus !== filters.returnStatus) return false;
      if (filters.employeeId !== 'all' && item.createdById !== filters.employeeId) return false;
      if (filters.dateFrom && item.purchaseDate < filters.dateFrom) return false;
      if (filters.dateTo && item.purchaseDate > filters.dateTo) return false;
      if (kpi === 'returns' && item.returnStatus === 'none') return false;
      if (!query) return true;
      return this.matchesQuery(item, query);
    });
  }

  private sorted(list: readonly EnrichedInvoice[]): EnrichedInvoice[] {
    const key = this.sortKey();
    const dir = this.sortAsc() ? 1 : -1;
    return [...list].sort((left, right) => {
      let cmp = 0;
      if (key === 'invoiceNumber') cmp = left.invoiceNumber.localeCompare(right.invoiceNumber);
      else if (key === 'supplierName') cmp = left.supplierName.localeCompare(right.supplierName, 'ar');
      else if (key === 'totalAmount') cmp = left.totalAmount - right.totalAmount;
      else if (key === 'outstandingAmount') cmp = left.outstandingAmount - right.outstandingAmount;
      else cmp = left.purchaseDate.localeCompare(right.purchaseDate);
      if (cmp === 0) cmp = right.createdAt.localeCompare(left.createdAt);
      return cmp * dir;
    });
  }

  private matchesQuery(item: EnrichedInvoice, query: string): boolean {
    const haystack = [
      item.invoiceNumber,
      item.supplierInvoiceNumber,
      item.supplierName,
      ...item.items.flatMap((line) => [line.productName, line.productNameAr, line.barcode, line.batchNumber]),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  }

  canViewCosts(): boolean {
    return this.permissions.can('canViewPurchaseCosts');
  }

  private moneyLabel(amount: number): string {
    if (!this.canViewCosts()) return purchasesCopy.costRestricted;
    return this.calc.formatEgp(amount);
  }

  private toRows(list: readonly EnrichedInvoice[]): PurchaseRow[] {
    return list.map((item) => ({
      id: item.id,
      invoiceNumber: item.invoiceNumber,
      supplierInvoiceNumber: item.supplierInvoiceNumber,
      supplierName: item.supplierName,
      purchaseDate: item.purchaseDate,
      productsCount: item.productsCount,
      totalQuantity: item.totalQuantity,
      totalAmount: item.totalAmount,
      totalAmountLabel: this.moneyLabel(item.totalAmount),
      paidAmount: item.paidAmount,
      paidAmountLabel: this.moneyLabel(item.paidAmount),
      outstandingAmount: item.outstandingAmount,
      outstandingAmountLabel: this.moneyLabel(item.outstandingAmount),
      status: item.status,
      paymentStatus: item.paymentStatus,
      returnStatus: item.returnStatus,
    }));
  }

  private toEnriched(list: readonly PurchaseInvoice[]): EnrichedInvoice[] {
    return list.map((item) => {
      const outstanding = this.outstanding(item);
      const payment = this.paymentStatus(item);
      const returnMeta = this.returnMeta(item);
      return {
        ...item,
        supplierName: this.suppliers.labelFor(item.supplierId),
        productsCount: this.productsCount(item.items),
        totalQuantity: this.totalQuantity(item.items),
        outstandingAmount: outstanding,
        paymentStatus: payment,
        returnStatus: returnMeta.status,
        returnedUnits: returnMeta.units,
      };
    });
  }

  private returnMeta(item: PurchaseInvoice): { status: PurchaseReturnLinkStatus; units: number } {
    const completed = this.returns().filter(
      (ret) => ret.invoiceId === item.id && ret.status !== 'draft',
    );
    const units = completed.reduce(
      (sum, ret) => sum + ret.items.reduce((lineSum, line) => lineSum + Number(line.returnQty || 0), 0),
      0,
    );
    const totalQty = this.totalQuantity(item.items);
    if (units <= 0) return { status: 'none', units: 0 };
    if (totalQty > 0 && units >= totalQty) return { status: 'full', units };
    return { status: 'partial', units };
  }

  private countActiveFilters(): number {
    const filters = this.listFilters();
    let count = 0;
    if (this.search().trim()) count += 1;
    if (filters.supplierId !== 'all') count += 1;
    if (filters.status !== 'all') count += 1;
    if (filters.paymentStatus !== 'all') count += 1;
    if (filters.returnStatus !== 'all') count += 1;
    if (filters.employeeId !== 'all') count += 1;
    if (filters.dateFrom) count += 1;
    if (filters.dateTo) count += 1;
    return count;
  }

  private toEmployeeOptions(): PurchaseEmployeeOption[] {
    const map = new Map<string, string>();
    for (const invoice of this.invoices()) {
      if (!invoice.createdById) continue;
      map.set(invoice.createdById, invoice.createdByNameAr || invoice.createdByName);
    }
    return [...map.entries()].map(([id, label]) => ({ id, label }));
  }

  private toDetail(item: PurchaseInvoice): PurchaseDetail {
    const outstanding = this.outstanding(item);
    return {
      ...item,
      supplierName: this.suppliers.labelFor(item.supplierId),
      supplierCode: this.suppliers.detail(item.supplierId)?.code ?? '',
      productsCount: this.productsCount(item.items),
      totalQuantity: this.totalQuantity(item.items),
      outstandingAmount: outstanding,
      paymentStatus: this.paymentStatus(item),
      totalAmountLabel: this.moneyLabel(item.totalAmount),
      paidAmountLabel: this.moneyLabel(item.paidAmount),
      outstandingAmountLabel: this.moneyLabel(outstanding),
      subtotalLabel: this.moneyLabel(item.subtotal),
      itemDiscountsLabel: this.moneyLabel(item.itemDiscountsTotal),
      invoiceDiscountLabel: this.moneyLabel(item.invoiceDiscount),
      taxAmountLabel: this.moneyLabel(item.taxAmount),
      shippingCostLabel: this.moneyLabel(item.shippingCost),
      lineViews: item.items.map((line) => this.toLineView(line, item.taxEnabled)),
    };
  }

  private toLineView(line: PurchaseLineItem, taxEnabled: boolean): PurchaseLineView {
    return {
      lineId: line.lineId,
      productName: line.productName,
      productNameAr: line.productNameAr,
      barcode: line.barcode,
      batchNumber: line.batchNumber,
      expiryDate: line.expiryDate,
      quantity: line.quantity,
      unitCostLabel: this.moneyLabel(line.unitCost),
      discountLabel: this.moneyLabel(line.discount),
      taxLabel: taxEnabled ? this.moneyLabel(line.tax) : '—',
      lineTotalLabel: this.moneyLabel(line.lineTotal),
    };
  }

  private toKpis(): PurchaseKpiCard[] {
    const from = this.overviewFrom();
    const to = this.overviewTo();
    const confirmed = this.enriched().filter((item) => {
      if (item.status !== 'confirmed') return false;
      if (from && item.purchaseDate < from) return false;
      if (to && item.purchaseDate > to) return false;
      return true;
    });
    const totalPurchases = this.calc.roundCurrency(
      confirmed.reduce((sum, item) => sum + item.totalAmount, 0),
    );
    const totalPaid = this.calc.roundCurrency(confirmed.reduce((sum, item) => sum + item.paidAmount, 0));
    const outstanding = this.calc.roundCurrency(
      confirmed.reduce((sum, item) => sum + item.outstandingAmount, 0),
    );
    const partial = confirmed.filter((item) => item.paymentStatus === 'partially_paid').length;
    const returnsValue = this.calc.roundCurrency(
      this.returns()
        .filter((ret) => {
          if (ret.status === 'draft') return false;
          if (from && ret.returnDate < from) return false;
          if (to && ret.returnDate > to) return false;
          return true;
        })
        .reduce((sum, ret) => sum + ret.totalAmount, 0),
    );
    const active = this.kpiFilter();
    return [
      {
        id: 'all',
        label: purchasesCopy.kpiTotalPurchases,
        value: this.moneyLabel(totalPurchases),
        icon: 'truck',
        iconClass: 'bg-slate-100 text-slate-700',
        valueClass: 'text-slate-900',
        filter: 'all',
        selectedClass: active === 'all' ? 'border-teal-600 ring-1 ring-teal-600' : 'border-slate-200',
      },
      {
        id: 'confirmed',
        label: purchasesCopy.kpiTotalInvoices,
        value: String(confirmed.length),
        icon: 'fileText',
        iconClass: 'bg-slate-100 text-slate-700',
        valueClass: 'text-slate-900',
        filter: 'confirmed',
        selectedClass: active === 'confirmed' ? 'border-teal-600 ring-1 ring-teal-600' : 'border-slate-200',
      },
      {
        id: 'paid',
        label: purchasesCopy.kpiTotalPaid,
        value: this.moneyLabel(totalPaid),
        icon: 'checkCircle',
        iconClass: 'bg-emerald-50 text-emerald-700',
        valueClass: 'text-emerald-700',
        filter: 'paid',
        selectedClass: active === 'paid' ? 'border-emerald-600 ring-1 ring-emerald-600' : 'border-slate-200',
      },
      {
        id: 'unpaid',
        label: purchasesCopy.kpiOutstanding,
        value: this.moneyLabel(outstanding),
        icon: 'wallet',
        iconClass: outstanding > 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-500',
        valueClass: outstanding > 0 ? 'text-rose-700' : 'text-slate-900',
        filter: 'unpaid',
        selectedClass: active === 'unpaid' ? 'border-rose-500 ring-1 ring-rose-500' : 'border-slate-200',
      },
      {
        id: 'partially_paid',
        label: purchasesCopy.kpiPartial,
        value: String(partial),
        icon: 'alertTriangle',
        iconClass: partial > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500',
        valueClass: partial > 0 ? 'text-amber-700' : 'text-slate-900',
        filter: 'partially_paid',
        selectedClass:
          active === 'partially_paid' ? 'border-amber-500 ring-1 ring-amber-500' : 'border-slate-200',
      },
      {
        id: 'returns',
        label: purchasesCopy.kpiReturns,
        value: this.moneyLabel(returnsValue),
        icon: 'refreshCw',
        iconClass: 'bg-orange-50 text-orange-700',
        valueClass: 'text-orange-700',
        filter: 'returns',
        selectedClass: active === 'returns' ? 'border-orange-500 ring-1 ring-orange-500' : 'border-slate-200',
      },
    ];
  }

  private toProductHits(): PurchaseProductHit[] {
    const query = this.productSearch().trim().toLowerCase();
    return this.pos
      .catalog()
      .filter((product) => {
        if (!query) return true;
        const haystack = [
          product.name,
          product.nameAr,
          product.activeIngredient,
          product.activeIngredientAr,
          product.barcode,
          product.internalCode,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      })
      .slice(0, PRODUCT_RESULT_LIMIT)
      .map((product) => {
        const purchasePrice = Number(product.purchasePrice ?? 0);
        const form = product.dosageFormAr || product.dosageForm || '';
        return {
          id: product.id,
          name: product.name,
          nameAr: product.nameAr,
          ingredient: product.activeIngredientAr || product.activeIngredient || '—',
          strengthForm: `${product.strength || '—'} · ${form || '—'}`,
          barcode: product.barcode || product.internalCode,
          stock: this.calc.physicalStock(product),
          purchasePrice,
          purchasePriceLabel: this.moneyLabel(purchasePrice),
        };
      });
  }

  private filteredSuppliers() {
    const query = this.supplierSearch().trim().toLowerCase();
    return this.suppliers
      .options()
      .filter((item) => item.status === 'active')
      .filter((item) => {
        if (!query) return true;
        const haystack = [item.name, item.nameAr, item.code, item.phone].join(' ').toLowerCase();
        return haystack.includes(query);
      });
  }

  private newLineFromProduct(productId: string): PurchaseLineForm {
    const product = this.pos.productById(productId);
    return {
      lineId: `pl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      productId,
      productName: product?.name ?? '',
      productNameAr: product?.nameAr ?? '',
      barcode: product?.barcode ?? '',
      batchNumber: '',
      expiryDate: '',
      quantity: '1',
      unitCost: String(product?.purchasePrice ?? 0),
      discount: '0',
      tax: '0',
    };
  }

  private resetWorkspaceHelpers(): void {
    this.errors.set(emptyPurchaseFormErrors);
    this.dirty.set(false);
    this.productSearch.set('');
    this.supplierSearch.set('');
    this.supplierMenuOpen.set(false);
  }

  private formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private find(id: string): PurchaseInvoice | undefined {
    return this.invoices().find((item) => item.id === id);
  }

  private toForm(invoice: PurchaseInvoice): PurchaseForm {
    return {
      invoiceNumber: invoice.invoiceNumber,
      supplierId: invoice.supplierId,
      supplierInvoiceNumber: invoice.supplierInvoiceNumber,
      purchaseDate: invoice.purchaseDate,
      receivingDate: invoice.receivingDate,
      recordedByName: invoice.createdByName,
      recordedByNameAr: invoice.createdByNameAr,
      taxEnabled: invoice.taxEnabled,
      invoiceDiscount: String(invoice.invoiceDiscount),
      shippingCost: String(invoice.shippingCost),
      internalNotes: invoice.internalNotes,
      supplierNotes: invoice.supplierNotes,
      attachments: [],
      items: invoice.items.map((item) => ({
        lineId: item.lineId,
        productId: item.productId,
        productName: item.productName,
        productNameAr: item.productNameAr,
        barcode: item.barcode,
        batchNumber: item.batchNumber,
        expiryDate: item.expiryDate,
        quantity: String(item.quantity),
        unitCost: String(item.unitCost),
        discount: String(item.discount),
        tax: String(item.tax),
      })),
    };
  }

  private normalized(form: PurchaseForm): PurchaseForm {
    return {
      invoiceNumber: form.invoiceNumber.trim(),
      supplierId: form.supplierId.trim(),
      supplierInvoiceNumber: form.supplierInvoiceNumber.trim(),
      purchaseDate: form.purchaseDate.trim(),
      receivingDate: form.receivingDate.trim(),
      recordedByName: form.recordedByName.trim(),
      recordedByNameAr: form.recordedByNameAr.trim(),
      taxEnabled: Boolean(form.taxEnabled),
      invoiceDiscount: form.invoiceDiscount.trim() || '0',
      shippingCost: form.shippingCost.trim() || '0',
      internalNotes: form.internalNotes.trim(),
      supplierNotes: form.supplierNotes.trim(),
      attachments: form.attachments,
      items: form.items.map((item) => ({
        ...item,
        batchNumber: item.batchNumber.trim(),
        expiryDate: item.expiryDate.trim(),
        quantity: item.quantity.trim(),
        unitCost: item.unitCost.trim() || '0',
        discount: item.discount.trim() || '0',
        tax: item.tax.trim() || '0',
      })),
    };
  }

  private validate(form: PurchaseForm, editingId: string | null): PurchaseFormErrors {
    const fields: PurchaseFormFieldErrors = {};
    const lines: Record<string, PurchaseLineFieldErrors> = {};
    const supplier = this.suppliers.detail(form.supplierId);

    if (!supplier) fields.supplierId = purchasesCopy.errSupplierRequired;
    else if (supplier.status !== 'active') fields.supplierId = purchasesCopy.errSupplierInactive;

    if (!form.supplierInvoiceNumber) fields.supplierInvoiceNumber = purchasesCopy.errSupInvRequired;
    if (!form.purchaseDate) fields.purchaseDate = purchasesCopy.errDateRequired;
    if (!form.receivingDate) fields.receivingDate = purchasesCopy.errDateRequired;
    else if (form.purchaseDate && form.receivingDate < form.purchaseDate) {
      fields.receivingDate = purchasesCopy.errReceivingBeforePurchase;
    }

    if (form.items.length === 0) fields.items = purchasesCopy.errEmptyItems;

    const today = this.todayIso();
    for (const item of form.items) {
      const lineErr: PurchaseLineFieldErrors = {};
      if (!this.pos.productById(item.productId)) lineErr.product = purchasesCopy.errProductRequired;
      if (!item.batchNumber) lineErr.batchNumber = purchasesCopy.errBatchRequired;
      if (!item.expiryDate) lineErr.expiryDate = purchasesCopy.errExpiryRequired;
      else if (item.expiryDate <= today) lineErr.expiryDate = purchasesCopy.errExpiredBatch;

      const quantity = Number(item.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isInteger(quantity)) {
        lineErr.quantity = purchasesCopy.errQtyPositive;
      }

      const unitCost = Number(item.unitCost);
      if (!Number.isFinite(unitCost) || unitCost < 0) lineErr.unitCost = purchasesCopy.errCostNonNeg;

      const gross =
        Number.isFinite(quantity) && Number.isFinite(unitCost)
          ? this.calc.roundCurrency(quantity * unitCost)
          : 0;
      const discount = Number(item.discount);
      if (!Number.isFinite(discount) || discount < 0 || discount > gross + 0.001) {
        lineErr.discount = purchasesCopy.errDiscountInvalid;
      }

      if (form.taxEnabled) {
        const tax = Number(item.tax);
        if (!Number.isFinite(tax) || tax < 0) lineErr.tax = purchasesCopy.errTaxInvalid;
      }

      if (Object.keys(lineErr).length > 0) lines[item.lineId] = lineErr;
    }

    const totals = this.calculateTotals(form);
    const rawInvDisc = Number(form.invoiceDiscount);
    const afterItemDisc = Math.max(0, this.calc.roundCurrency(totals.subtotal - totals.itemDiscountsTotal));
    if (!Number.isFinite(rawInvDisc) || rawInvDisc < 0 || rawInvDisc > afterItemDisc + 0.001) {
      fields.invoiceDiscount = purchasesCopy.errDiscountInvalid;
    }

    const shipping = Number(form.shippingCost);
    if (!Number.isFinite(shipping) || shipping < 0) fields.shippingCost = purchasesCopy.errCostNonNeg;

    void editingId;
    return { fields, lines };
  }

  private calculateTotals(form: PurchaseForm): PurchaseTotals {
    let subtotal = 0;
    let itemDiscountsTotal = 0;
    let itemTaxTotal = 0;
    let totalQuantity = 0;

    for (const item of form.items) {
      const quantity = Math.max(0, Number(item.quantity) || 0);
      totalQuantity += quantity;
      const line = this.lineTotals(item, form.taxEnabled);
      subtotal = this.calc.roundCurrency(subtotal + line.gross);
      itemDiscountsTotal = this.calc.roundCurrency(itemDiscountsTotal + line.discount);
      itemTaxTotal = this.calc.roundCurrency(itemTaxTotal + line.tax);
    }

    const afterItemDiscounts = Math.max(0, this.calc.roundCurrency(subtotal - itemDiscountsTotal));
    const rawInvDisc = Math.max(0, this.calc.roundCurrency(Number(form.invoiceDiscount) || 0));
    const invoiceDiscount = Math.min(afterItemDiscounts, rawInvDisc);
    const shippingCost = Math.max(0, this.calc.roundCurrency(Number(form.shippingCost) || 0));
    const grandTotal = Math.max(
      0,
      this.calc.roundCurrency(afterItemDiscounts - invoiceDiscount + itemTaxTotal + shippingCost),
    );

    return {
      subtotal,
      itemDiscountsTotal,
      invoiceDiscount,
      totalDiscounts: this.calc.roundCurrency(itemDiscountsTotal + invoiceDiscount),
      taxAmount: itemTaxTotal,
      shippingCost,
      grandTotal,
      totalQuantity,
      productsCount: this.productsCount(
        form.items.map((item) => ({ productId: item.productId }) as PurchaseLineItem),
      ),
    };
  }

  private lineTotals(
    item: PurchaseLineForm,
    taxEnabled: boolean,
  ): { gross: number; discount: number; tax: number; lineTotal: number } {
    const quantity = Math.max(0, Number(item.quantity) || 0);
    const unitCost = Math.max(0, Number(item.unitCost) || 0);
    const discountRaw = Math.max(0, Number(item.discount) || 0);
    const tax = taxEnabled ? Math.max(0, Number(item.tax) || 0) : 0;
    const gross = this.calc.roundCurrency(quantity * unitCost);
    const discount = Math.min(gross, discountRaw);
    const netBeforeTax = Math.max(0, this.calc.roundCurrency(gross - discount));
    const lineTotal = this.calc.roundCurrency(netBeforeTax + tax);
    return { gross, discount, tax, lineTotal };
  }

  private toInvoiceFields(
    form: PurchaseForm,
    totals: PurchaseTotals,
  ): Omit<PurchaseInvoice, 'id' | 'status' | 'paidAmount' | 'createdAt' | 'notes' | 'items' | 'createdById'> {
    return {
      invoiceNumber: form.invoiceNumber,
      supplierInvoiceNumber: form.supplierInvoiceNumber,
      supplierId: form.supplierId,
      purchaseDate: form.purchaseDate,
      receivingDate: form.receivingDate,
      subtotal: totals.subtotal,
      itemDiscountsTotal: totals.itemDiscountsTotal,
      invoiceDiscount: totals.invoiceDiscount,
      taxEnabled: form.taxEnabled,
      taxAmount: totals.taxAmount,
      shippingCost: totals.shippingCost,
      totalAmount: totals.grandTotal,
      internalNotes: form.internalNotes,
      supplierNotes: form.supplierNotes,
      createdByName: form.recordedByName,
      createdByNameAr: form.recordedByNameAr,
    };
  }

  private toLineItems(form: PurchaseForm): PurchaseLineItem[] {
    return form.items.map((item) => {
      const totals = this.lineTotals(item, form.taxEnabled);
      return {
        lineId: item.lineId,
        productId: item.productId,
        productName: item.productName,
        productNameAr: item.productNameAr,
        barcode: item.barcode,
        batchId: '',
        batchNumber: item.batchNumber,
        expiryDate: item.expiryDate,
        quantity: Number(item.quantity),
        unitCost: Number(item.unitCost),
        discount: totals.discount,
        tax: totals.tax,
        lineTotal: totals.lineTotal,
      };
    });
  }

  private paymentStatus(item: PurchaseInvoice): PurchasePaymentStatus {
    if (item.status === 'draft') return 'unpaid';
    const outstanding = this.outstanding(item);
    if (outstanding <= 0.009) return 'paid';
    if (item.paidAmount > 0.009) return 'partially_paid';
    return 'unpaid';
  }

  private outstanding(item: PurchaseInvoice): number {
    if (item.status === 'draft') return 0;
    return Math.max(0, this.calc.roundCurrency(item.totalAmount - item.paidAmount));
  }

  private productsCount(items: readonly { productId: string }[]): number {
    return new Set(items.map((item) => item.productId).filter(Boolean)).size;
  }

  private totalQuantity(items: readonly PurchaseLineItem[]): number {
    return items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  }

  private nextInvoiceNumber(): string {
    const year = new Date().getFullYear();
    let maxSeq = 405;
    for (const invoice of this.invoices()) {
      const match = String(invoice.invoiceNumber || '').match(/(\d+)$/);
      if (!match) continue;
      const value = Number.parseInt(match[1], 10);
      if (Number.isFinite(value) && value > maxSeq) maxSeq = value;
    }
    return `PINV-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
  }

  private todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private toPager(total: number, requestedPage: number): PurchasePager {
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
