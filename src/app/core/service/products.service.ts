import { Service, computed, inject, signal } from '@angular/core';
import { productsCopy } from '../models/products/copy';
import {
  ProductFilterPatch,
  ProductFilters,
  ProductSortKey,
  emptyProductFilters,
} from '../models/products/filters';
import {
  ProductDeleteError,
  ProductForm,
  ProductFormErrors,
  ProductFormPatch,
  ProductValidationError,
  dosageFormOptions,
  emptyProductForm,
  manufacturerOptions,
  routeOptions,
  unitOptions,
} from '../models/products/form';
import { ProductCatalogRow, ProductDetailView, ProductKpiCard, TablePager } from '../models/products/row';
import { PharmacyProduct } from '../models/pos/product';
import { accessDeniedCopy } from '../models/access/copy';
import { CategoryService } from './category.service';
import { PermissionService } from './permission.service';
import { PosCalculations } from './pos-calculations.service';
import { PosService } from './pos.service';

const PAGE_SIZE = 8;

@Service()
export class ProductsService {
  private readonly pos = inject(PosService);
  private readonly calc = inject(PosCalculations);
  private readonly categories = inject(CategoryService);
  private readonly permissions = inject(PermissionService);
  private readonly filters = signal<ProductFilters>(emptyProductFilters);
  private readonly sortKey = signal<ProductSortKey>('name');
  private readonly sortAsc = signal(true);
  private readonly page = signal(1);
  private readonly form = signal<ProductForm>(emptyProductForm);
  private readonly errors = signal<ProductFormErrors>({});
  private readonly dirty = signal(false);
  private readonly editId = signal<string | null>(null);
  private readonly deleteTargetId = signal<string | null>(null);

  readonly filterState = computed(() => this.filters());
  readonly sortState = computed(() => ({ key: this.sortKey(), asc: this.sortAsc() }));
  readonly activeFilterCount = computed(() => this.countActiveFilters(this.filters()));
  readonly formState = computed(() => this.form());
  readonly formErrors = computed(() => this.errors());
  readonly isDirty = computed(() => this.dirty());
  readonly deleteTarget = computed(() => this.deleteTargetId());
  readonly categoryChoices = computed(() => this.categories.options());
  readonly manufacturerChoices = manufacturerOptions;
  readonly dosageChoices = dosageFormOptions;
  readonly unitChoices = unitOptions;
  readonly routeChoices = routeOptions;
  readonly dosageFilterOptions = computed(() => this.uniqueField('dosageForm'));
  readonly strengthFilterOptions = computed(() => this.uniqueField('strength'));
  readonly manufacturerFilterOptions = computed(() => this.uniqueField('manufacturer'));
  readonly kpis = computed(() => this.toKpis());
  readonly catalogRows = computed(() => this.sorted(this.matched()).map((product) => this.toRow(product)));
  readonly pager = computed(() => this.toPager(this.catalogRows().length, this.page()));
  readonly rows = computed(() => {
    const all = this.catalogRows();
    const start = (this.pager().page - 1) * PAGE_SIZE;
    return all.slice(start, start + PAGE_SIZE);
  });

  patchFilter(patch: ProductFilterPatch): void {
    this.filters.update((current) => ({ ...current, ...patch }));
    this.page.set(1);
  }

  clearFilters(): void {
    this.filters.set(emptyProductFilters);
    this.page.set(1);
  }

  toggleSort(key: ProductSortKey): void {
    if (this.sortKey() === key) {
      this.sortAsc.update((asc) => !asc);
      return;
    }
    this.sortKey.set(key);
    this.sortAsc.set(true);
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

  canCreate(): boolean {
    return this.permissions.can('canCreateProduct');
  }

  canEdit(): boolean {
    return this.permissions.can('canEditProduct');
  }

  canViewPurchasePrice(): boolean {
    return this.permissions.can('canViewPurchasePrice');
  }

  beginCreate(): void {
    if (!this.canCreate()) throw new Error(accessDeniedCopy.actionDenied);
    this.editId.set(null);
    this.form.set({ ...emptyProductForm });
    this.errors.set({});
    this.dirty.set(false);
  }

  beginEdit(id: string): void {
    if (!this.canEdit()) throw new Error(accessDeniedCopy.actionDenied);
    const product = this.pos.productById(id);
    if (!product) throw new Error(productsCopy.notFound);
    this.editId.set(id);
    this.form.set(this.toForm(product));
    this.errors.set({});
    this.dirty.set(false);
  }

  patchForm(patch: ProductFormPatch): void {
    this.form.update((current) => ({ ...current, ...patch }));
    this.dirty.set(true);
  }

  resetForm(): void {
    const id = this.editId();
    if (id) this.beginEdit(id);
    else this.beginCreate();
  }

  detail(id: string): ProductDetailView | null {
    const product = this.pos.productById(id);
    return product ? this.toDetail(product) : null;
  }

  save(addAnother = false): PharmacyProduct {
    const editingId = this.editId();
    if (editingId ? !this.canEdit() : !this.canCreate()) {
      throw new Error(accessDeniedCopy.actionDenied);
    }
    const draft = this.form();
    const errors = this.validate(draft, editingId);
    if (Object.keys(errors).length > 0) {
      this.errors.set(errors);
      throw new ProductValidationError(errors);
    }

    const product = this.buildProduct(draft, editingId);
    this.pos.upsertProduct(product);
    this.errors.set({});
    this.dirty.set(false);

    if (addAnother) {
      this.beginCreate();
    } else {
      this.editId.set(product.id);
      this.form.set(this.toForm(product));
    }
    return product;
  }

  askDelete(id: string): void {
    this.deleteTargetId.set(id);
  }

  cancelDelete(): void {
    this.deleteTargetId.set(null);
  }

  confirmDelete(): void {
    if (!this.canEdit()) throw new Error(accessDeniedCopy.actionDenied);
    const id = this.deleteTargetId();
    if (!id) return;
    const product = this.pos.productById(id);
    if (!product) throw new Error(productsCopy.notFound);
    const stocked = product.batches.some((batch) => batch.availableQty > 0);
    if (stocked) throw new ProductDeleteError(productsCopy.errDeleteStock);
    this.pos.removeProduct(id);
    this.deleteTargetId.set(null);
  }

  exportCsv(): void {
    const header = [
      'name',
      'nameAr',
      'internalCode',
      'barcode',
      'category',
      'manufacturer',
      'purchasePrice',
      'sellingPrice',
    ];
    const lines = this.sorted(this.matched()).map((product) =>
      [
        product.name,
        product.nameAr,
        product.internalCode,
        product.barcode,
        product.category ?? '',
        product.manufacturer ?? '',
        String(product.purchasePrice ?? 0),
        String(product.sellingPrice),
      ]
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(','),
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'products.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private matched(): PharmacyProduct[] {
    const filters = this.filters();
    const query = filters.search.trim().toLowerCase();
    return this.pos.catalog().filter((product) => {
      if (filters.category !== 'all' && product.category !== filters.category) return false;
      if (filters.manufacturer !== 'all' && product.manufacturer !== filters.manufacturer) return false;
      if (filters.dosageForm !== 'all' && product.dosageForm !== filters.dosageForm) return false;
      if (filters.strength !== 'all' && product.strength !== filters.strength) return false;
      if (!query) return true;
      return this.searchable(product).some((value) => value.toLowerCase().includes(query));
    });
  }

  private sorted(list: readonly PharmacyProduct[]): PharmacyProduct[] {
    const key = this.sortKey();
    const dir = this.sortAsc() ? 1 : -1;
    return [...list].sort((left, right) => {
      if (key === 'purchasePrice' || key === 'sellingPrice') {
        const leftValue = key === 'purchasePrice' ? Number(left.purchasePrice ?? 0) : left.sellingPrice;
        const rightValue = key === 'purchasePrice' ? Number(right.purchasePrice ?? 0) : right.sellingPrice;
        return (leftValue - rightValue) * dir;
      }
      if (key === 'category') {
        return (left.categoryAr ?? left.category ?? '').localeCompare(right.categoryAr ?? right.category ?? '') * dir;
      }
      if (key === 'manufacturer') {
        return (
          (left.manufacturerAr ?? left.manufacturer ?? '').localeCompare(
            right.manufacturerAr ?? right.manufacturer ?? '',
          ) * dir
        );
      }
      return (left.nameAr || left.name).localeCompare(right.nameAr || right.name) * dir;
    });
  }

  private toKpis(): ProductKpiCard[] {
    const products = this.pos.catalog();
    const active = products.filter(
      (product) => this.calc.sellableStock(product) > 0 && this.calc.stockState(product) !== 'out_of_stock',
    ).length;
    const low = products.filter((product) => this.calc.stockState(product) === 'low_stock').length;
    const out = products.filter((product) => this.calc.sellableStock(product) === 0).length;
    return [
      {
        id: 'total',
        label: productsCopy.kpiTotal,
        value: String(products.length),
        icon: 'pill',
        iconClass: 'bg-slate-100 text-slate-700',
        valueClass: 'text-slate-900',
      },
      {
        id: 'active',
        label: productsCopy.kpiActive,
        value: String(active),
        icon: 'checkCircle',
        iconClass: 'bg-emerald-50 text-emerald-700',
        valueClass: 'text-emerald-700',
      },
      {
        id: 'low',
        label: productsCopy.kpiLowStock,
        value: String(low),
        icon: 'alertTriangle',
        iconClass: low > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500',
        valueClass: low > 0 ? 'text-amber-700' : 'text-slate-900',
      },
      {
        id: 'out',
        label: productsCopy.kpiOutOfStock,
        value: String(out),
        icon: 'packageX',
        iconClass: out > 0 ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-500',
        valueClass: out > 0 ? 'text-red-700' : 'text-slate-900',
      },
    ];
  }

  private toRow(product: PharmacyProduct): ProductCatalogRow {
    return {
      id: product.id,
      name: product.name,
      nameAr: product.nameAr,
      internalCode: product.internalCode,
      barcode: product.barcode,
      category: product.category ?? '',
      categoryAr: product.categoryAr ?? product.category ?? '',
      manufacturer: product.manufacturer ?? '',
      manufacturerAr: product.manufacturerAr ?? product.manufacturer ?? '',
      purchasePrice: Number(product.purchasePrice ?? 0),
      sellingPrice: product.sellingPrice,
      purchasePriceLabel: this.calc.formatEgp(Number(product.purchasePrice ?? 0)),
      sellingPriceLabel: this.calc.formatEgp(product.sellingPrice),
    };
  }

  private toDetail(product: PharmacyProduct): ProductDetailView {
    return {
      id: product.id,
      name: product.name,
      nameAr: product.nameAr,
      activeIngredient: product.activeIngredient,
      activeIngredientAr: product.activeIngredientAr,
      internalCode: product.internalCode,
      barcode: product.barcode,
      description: product.description ?? '',
      descriptionAr: product.descriptionAr ?? '',
      dosageForm: product.dosageForm,
      dosageFormAr: product.dosageFormAr,
      strength: product.strength,
      unitOfMeasurement: product.unitOfMeasurement ?? '',
      unitOfMeasurementAr: product.unitOfMeasurementAr ?? '',
      packSize: product.packSize == null ? '—' : String(product.packSize),
      routeOfAdministration: product.routeOfAdministration ?? '',
      routeOfAdministrationAr: product.routeOfAdministrationAr ?? '',
      category: product.category ?? '',
      categoryAr: product.categoryAr ?? '',
      manufacturer: product.manufacturer ?? '',
      manufacturerAr: product.manufacturerAr ?? '',
      purchasePriceLabel: this.calc.formatEgp(Number(product.purchasePrice ?? 0)),
      sellingPriceLabel: this.calc.formatEgp(product.sellingPrice),
    };
  }

  private toForm(product: PharmacyProduct): ProductForm {
    return {
      name: product.name,
      nameAr: product.nameAr,
      activeIngredient: product.activeIngredient,
      activeIngredientAr: product.activeIngredientAr,
      internalCode: product.internalCode,
      barcode: product.barcode,
      description: product.description ?? '',
      descriptionAr: product.descriptionAr ?? '',
      dosageForm: product.dosageForm,
      strength: product.strength,
      unitOfMeasurement: product.unitOfMeasurement ?? 'Box',
      packSize: product.packSize == null ? '' : String(product.packSize),
      routeOfAdministration: product.routeOfAdministration ?? 'Oral',
      purchasePrice: product.purchasePrice == null ? '' : String(product.purchasePrice),
      sellingPrice: String(product.sellingPrice),
      category: product.category ?? '',
      manufacturer: product.manufacturer ?? '',
    };
  }

  private buildProduct(form: ProductForm, editingId: string | null): PharmacyProduct {
    const existing = editingId ? this.pos.productById(editingId) : undefined;
    const dosage = dosageFormOptions.find((item) => item.value === form.dosageForm);
    const unit = unitOptions.find((item) => item.value === form.unitOfMeasurement);
    const route = routeOptions.find((item) => item.value === form.routeOfAdministration);
    const manufacturer = manufacturerOptions.find((item) => item.value === form.manufacturer);
    const categoryLabelAr = this.categories.labelArFor(form.category);
    const packSizeRaw = form.packSize.trim();
    const packSize = packSizeRaw === '' ? null : Number(packSizeRaw);

    return {
      id: existing?.id ?? `med-${Date.now().toString(36)}`,
      internalCode: form.internalCode.trim(),
      name: form.name.trim(),
      nameAr: form.nameAr.trim() || form.name.trim(),
      activeIngredient: form.activeIngredient.trim(),
      activeIngredientAr: form.activeIngredientAr.trim() || form.activeIngredient.trim(),
      strength: form.strength.trim(),
      dosageForm: form.dosageForm,
      dosageFormAr: dosage?.labelAr ?? form.dosageForm,
      barcode: form.barcode.trim(),
      sellingPrice: this.calc.roundCurrency(Number(form.sellingPrice)),
      lowStockThreshold: existing?.lowStockThreshold ?? 10,
      batches: existing?.batches ?? [],
      unitOfMeasurement: form.unitOfMeasurement,
      unitOfMeasurementAr: unit?.labelAr ?? form.unitOfMeasurement,
      packSize,
      routeOfAdministration: form.routeOfAdministration,
      routeOfAdministrationAr: route?.labelAr ?? form.routeOfAdministration,
      description: form.description.trim(),
      descriptionAr: form.descriptionAr.trim() || form.description.trim(),
      category: form.category,
      categoryAr: categoryLabelAr,
      manufacturer: form.manufacturer,
      manufacturerAr: manufacturer?.labelAr ?? form.manufacturer,
      purchasePrice: this.calc.roundCurrency(Number(form.purchasePrice || 0)),
    };
  }

  private validate(form: ProductForm, editingId: string | null): ProductFormErrors {
    const errors: ProductFormErrors = {};
    if (!form.name.trim()) errors.name = productsCopy.errNameRequired;
    if (!form.dosageForm) errors.dosageForm = productsCopy.errDosageRequired;
    if (!form.category || !this.categories.options().some((item) => item.value === form.category)) {
      errors.category = productsCopy.errCategoryRequired;
    }
    if (!form.manufacturer || !manufacturerOptions.some((item) => item.value === form.manufacturer)) {
      errors.manufacturer = productsCopy.errManufacturerRequired;
    }

    const selling = Number(form.sellingPrice);
    if (form.sellingPrice.trim() === '' || !Number.isFinite(selling)) {
      errors.sellingPrice = productsCopy.errSellingRequired;
    } else if (selling < 0) {
      errors.sellingPrice = productsCopy.errSellingNeg;
    }

    const purchase = Number(form.purchasePrice || 0);
    if (form.purchasePrice.trim() !== '' && (!Number.isFinite(purchase) || purchase < 0)) {
      errors.purchasePrice = productsCopy.errPurchaseNeg;
    }

    const pack = form.packSize.trim();
    if (pack !== '') {
      const packNumber = Number(pack);
      if (!Number.isInteger(packNumber) || packNumber < 1) errors.packSize = productsCopy.errPackInt;
    }

    const barcode = form.barcode.trim().toLowerCase();
    if (barcode) {
      const dupBarcode = this.pos
        .catalog()
        .some((product) => product.id !== editingId && product.barcode.toLowerCase() === barcode);
      if (dupBarcode) errors.barcode = productsCopy.errDupBarcode;
    }

    const code = form.internalCode.trim().toLowerCase();
    if (code) {
      const dupCode = this.pos
        .catalog()
        .some((product) => product.id !== editingId && product.internalCode.toLowerCase() === code);
      if (dupCode) errors.internalCode = productsCopy.errDupCode;
    }

    return errors;
  }

  private searchable(product: PharmacyProduct): string[] {
    return [
      product.name,
      product.nameAr,
      product.activeIngredient,
      product.activeIngredientAr,
      product.barcode,
      product.internalCode,
    ];
  }

  private uniqueField(field: 'dosageForm' | 'strength' | 'manufacturer'): string[] {
    const values = this.pos
      .catalog()
      .map((product) => product[field] ?? '')
      .filter((value) => value.length > 0);
    return [...new Set(values)].sort((left, right) => left.localeCompare(right));
  }

  private countActiveFilters(filters: ProductFilters): number {
    let count = 0;
    if (filters.search.trim()) count += 1;
    if (filters.category !== 'all') count += 1;
    if (filters.manufacturer !== 'all') count += 1;
    if (filters.dosageForm !== 'all') count += 1;
    if (filters.strength !== 'all') count += 1;
    return count;
  }

  private toPager(total: number, requestedPage: number): TablePager {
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
