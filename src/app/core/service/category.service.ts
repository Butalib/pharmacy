import { Service, computed, inject, signal } from '@angular/core';
import {
  Category,
  CategoryDetail,
  CategoryForm,
  CategoryFormErrors,
  CategoryFormPatch,
  CategoryKpiCard,
  CategoryPager,
  CategoryRow,
  CategoryValidationError,
  emptyCategoryForm,
} from '../models/categories/category';
import { createSeedCategories } from '../models/categories/category-seed';
import { categoriesCopy } from '../models/categories/copy';
import { PharmacyProduct } from '../models/pos/product';
import { PosService } from './pos.service';

const PAGE_SIZE = 8;

@Service()
export class CategoryService {
  private readonly pos = inject(PosService);
  private readonly categories = signal<Category[]>(createSeedCategories());
  private readonly search = signal('');
  private readonly page = signal(1);
  private readonly form = signal<CategoryForm>(emptyCategoryForm);
  private readonly errors = signal<CategoryFormErrors>({});
  private readonly dirty = signal(false);
  private readonly editId = signal<string | null>(null);

  readonly searchQuery = computed(() => this.search());
  readonly formState = computed(() => this.form());
  readonly formErrors = computed(() => this.errors());
  readonly isDirty = computed(() => this.dirty());
  readonly catalogRows = computed(() => this.toRows(this.filtered()));
  readonly pager = computed(() => this.toPager(this.catalogRows().length, this.page()));
  readonly rows = computed(() => {
    const all = this.catalogRows();
    const start = (this.pager().page - 1) * PAGE_SIZE;
    return all.slice(start, start + PAGE_SIZE);
  });
  readonly kpis = computed(() => this.toKpis());
  readonly options = computed(() => this.categories());

  setSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  clearSearch(): void {
    this.search.set('');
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

  beginCreate(): void {
    this.editId.set(null);
    this.form.set({ ...emptyCategoryForm });
    this.errors.set({});
    this.dirty.set(false);
  }

  beginEdit(id: string): void {
    const category = this.find(id);
    if (!category) throw new Error(categoriesCopy.notFound);
    this.editId.set(id);
    this.form.set({ value: category.value, labelAr: category.labelAr });
    this.errors.set({});
    this.dirty.set(false);
  }

  patchForm(patch: CategoryFormPatch): void {
    this.form.update((current) => ({ ...current, ...patch }));
    this.dirty.set(true);
  }

  resetForm(): void {
    const id = this.editId();
    if (id) this.beginEdit(id);
    else this.beginCreate();
  }

  detail(id: string): CategoryDetail | null {
    const category = this.find(id);
    if (!category) return null;
    return {
      id: category.id,
      value: category.value,
      labelAr: category.labelAr,
      productCount: this.productCount(category.value),
    };
  }

  save(): Category {
    const draft = this.normalized(this.form());
    const errors = this.validate(draft, this.editId());
    if (Object.keys(errors).length > 0) {
      this.errors.set(errors);
      throw new CategoryValidationError(errors);
    }

    const editingId = this.editId();
    if (editingId) {
      const previous = this.find(editingId);
      if (!previous) throw new Error(categoriesCopy.notFound);
      const updated: Category = { id: editingId, ...draft };
      this.categories.update((list) => list.map((item) => (item.id === editingId ? updated : item)));
      if (previous.value !== updated.value || previous.labelAr !== updated.labelAr) {
        this.pos.relabelCategory(previous.value, updated.value, updated.labelAr);
      }
      this.dirty.set(false);
      this.errors.set({});
      return updated;
    }

    const created: Category = {
      id: `cat-${Date.now().toString(36)}`,
      ...draft,
    };
    this.categories.update((list) => [created, ...list]);
    this.editId.set(created.id);
    this.dirty.set(false);
    this.errors.set({});
    return created;
  }

  remove(id: string): void {
    const category = this.find(id);
    if (!category) throw new Error(categoriesCopy.notFound);
    if (this.productCount(category.value) > 0) {
      throw new Error(categoriesCopy.errDeleteInUse);
    }
    this.categories.update((list) => list.filter((item) => item.id !== id));
  }

  labelArFor(value: string): string {
    return this.categories().find((item) => item.value === value)?.labelAr ?? value;
  }

  private filtered(): Category[] {
    const query = this.search().trim().toLowerCase();
    if (!query) return this.categories();
    return this.categories().filter(
      (item) => item.value.toLowerCase().includes(query) || item.labelAr.toLowerCase().includes(query),
    );
  }

  private toRows(list: readonly Category[]): CategoryRow[] {
    return list.map((item) => {
      const productCount = this.productCount(item.value);
      return {
        id: item.id,
        value: item.value,
        labelAr: item.labelAr,
        productCount,
        inUse: productCount > 0,
      };
    });
  }

  private toKpis(): CategoryKpiCard[] {
    const all = this.categories();
    const used = all.filter((item) => this.productCount(item.value) > 0).length;
    const empty = all.length - used;
    return [
      {
        id: 'total',
        label: categoriesCopy.kpiTotal,
        value: String(all.length),
        icon: 'tags',
        iconClass: 'bg-slate-100 text-slate-700',
        valueClass: 'text-slate-900',
      },
      {
        id: 'used',
        label: categoriesCopy.kpiUsed,
        value: String(used),
        icon: 'checkCircle',
        iconClass: 'bg-emerald-50 text-emerald-700',
        valueClass: 'text-emerald-700',
      },
      {
        id: 'empty',
        label: categoriesCopy.kpiEmpty,
        value: String(empty),
        icon: 'packageX',
        iconClass: empty > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500',
        valueClass: empty > 0 ? 'text-amber-700' : 'text-slate-900',
      },
    ];
  }

  private productCount(value: string): number {
    return this.pos.catalog().filter((product: PharmacyProduct) => product.category === value).length;
  }

  private find(id: string): Category | undefined {
    return this.categories().find((item) => item.id === id);
  }

  private normalized(form: CategoryForm): CategoryForm {
    return {
      value: form.value.trim(),
      labelAr: form.labelAr.trim(),
    };
  }

  private validate(form: CategoryForm, editingId: string | null): CategoryFormErrors {
    const errors: CategoryFormErrors = {};
    if (form.value.length < 2) errors.value = categoriesCopy.errValueRequired;
    if (form.labelAr.length < 2) errors.labelAr = categoriesCopy.errLabelArRequired;
    const dup = this.categories().some(
      (item) => item.value.toLowerCase() === form.value.toLowerCase() && item.id !== editingId,
    );
    if (dup) errors.value = categoriesCopy.errValueDup;
    return errors;
  }

  private toPager(total: number, requestedPage: number): CategoryPager {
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
