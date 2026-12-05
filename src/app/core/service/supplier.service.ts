import { Service, computed, inject, signal } from '@angular/core';
import { accessDeniedCopy } from '../models/access/copy';
import {
  Supplier,
  SupplierDetail,
  SupplierForm,
  SupplierFormErrors,
  SupplierFormPatch,
  SupplierKpiCard,
  SupplierPager,
  SupplierRow,
  SupplierStatusFilter,
  SupplierValidationError,
  emptySupplierForm,
} from '../models/suppliers/supplier';
import { createSeedSuppliers } from '../models/suppliers/supplier-seed';
import { suppliersCopy } from '../models/suppliers/copy';
import { PermissionService } from './permission.service';

const PAGE_SIZE = 8;

@Service()
export class SupplierService {
  private readonly permissions = inject(PermissionService);
  private readonly suppliers = signal<Supplier[]>(createSeedSuppliers());
  private readonly search = signal('');
  private readonly statusFilter = signal<SupplierStatusFilter>('all');
  private readonly page = signal(1);
  private readonly form = signal<SupplierForm>(emptySupplierForm);
  private readonly errors = signal<SupplierFormErrors>({});
  private readonly dirty = signal(false);
  private readonly editId = signal<string | null>(null);

  readonly searchQuery = computed(() => this.search());
  readonly status = computed(() => this.statusFilter());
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
  readonly options = computed(() => this.suppliers());

  setSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  clearSearch(): void {
    this.search.set('');
    this.page.set(1);
  }

  setStatusFilter(filter: SupplierStatusFilter): void {
    this.statusFilter.set(filter);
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

  canCreate(): boolean {
    return this.permissions.can('canCreateSupplier');
  }

  canEdit(): boolean {
    return this.permissions.can('canEditSupplier');
  }

  canDeactivate(): boolean {
    return this.permissions.can('canDeactivateSupplier');
  }

  beginCreate(): void {
    if (!this.canCreate()) throw new Error(accessDeniedCopy.actionDenied);
    this.editId.set(null);
    this.form.set({ ...emptySupplierForm, code: this.nextCode() });
    this.errors.set({});
    this.dirty.set(false);
  }

  beginEdit(id: string): void {
    if (!this.canEdit()) throw new Error(accessDeniedCopy.actionDenied);
    const supplier = this.find(id);
    if (!supplier) throw new Error(suppliersCopy.notFound);
    this.editId.set(id);
    this.form.set(this.toForm(supplier));
    this.errors.set({});
    this.dirty.set(false);
  }

  patchForm(patch: SupplierFormPatch): void {
    this.form.update((current) => ({ ...current, ...patch }));
    this.dirty.set(true);
  }

  resetForm(): void {
    const id = this.editId();
    if (id) this.beginEdit(id);
    else this.beginCreate();
  }

  detail(id: string): SupplierDetail | null {
    return this.find(id) ?? null;
  }

  save(): Supplier {
    const editingId = this.editId();
    if (editingId ? !this.canEdit() : !this.canCreate()) {
      throw new Error(accessDeniedCopy.actionDenied);
    }
    const draft = this.normalized(this.form());
    this.rejectUnauthorizedDeactivate(draft, editingId);
    const errors = this.validate(draft, editingId);
    if (Object.keys(errors).length > 0) {
      this.errors.set(errors);
      throw new SupplierValidationError(errors);
    }

    if (editingId) {
      const previous = this.find(editingId);
      if (!previous) throw new Error(suppliersCopy.notFound);
      const updated: Supplier = {
        ...previous,
        ...draft,
      };
      this.suppliers.update((list) => list.map((item) => (item.id === editingId ? updated : item)));
      this.dirty.set(false);
      this.errors.set({});
      return updated;
    }

    const created: Supplier = {
      id: `sup-${Date.now().toString(36)}`,
      ...draft,
      openingBalance: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    this.suppliers.update((list) => [created, ...list]);
    this.editId.set(created.id);
    this.dirty.set(false);
    this.errors.set({});
    return created;
  }

  remove(id: string): void {
    if (!this.canEdit()) throw new Error(accessDeniedCopy.actionDenied);
    const supplier = this.find(id);
    if (!supplier) throw new Error(suppliersCopy.notFound);
    this.suppliers.update((list) => list.filter((item) => item.id !== id));
  }

  labelFor(id: string): string {
    const supplier = this.find(id);
    return supplier?.nameAr || supplier?.name || id;
  }

  private rejectUnauthorizedDeactivate(draft: SupplierForm, editingId: string | null): void {
    if (draft.status !== 'inactive') return;
    if (this.canDeactivate()) return;
    const previous = editingId ? this.find(editingId) : null;
    if (previous?.status === 'inactive') return;
    throw new Error(accessDeniedCopy.actionDenied);
  }

  private filtered(): Supplier[] {
    const query = this.search().trim().toLowerCase();
    const status = this.statusFilter();
    return this.suppliers().filter((item) => {
      if (status !== 'all' && item.status !== status) return false;
      if (!query) return true;
      return this.matchesQuery(item, query);
    });
  }

  private matchesQuery(item: Supplier, query: string): boolean {
    const haystack = [
      item.name,
      item.nameAr,
      item.code,
      item.phone,
      item.altPhone,
      item.taxNumber,
      item.contactPerson,
      item.contactPersonAr,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  }

  private toRows(list: readonly Supplier[]): SupplierRow[] {
    return list.map((item) => ({
      id: item.id,
      code: item.code,
      name: item.name,
      nameAr: item.nameAr,
      phone: item.phone,
      contactPerson: item.contactPersonAr || item.contactPerson,
      taxNumber: item.taxNumber,
      status: item.status,
    }));
  }

  private toKpis(): SupplierKpiCard[] {
    const all = this.suppliers();
    const active = all.filter((item) => item.status === 'active').length;
    const inactive = all.length - active;
    return [
      {
        id: 'total',
        label: suppliersCopy.kpiTotal,
        value: String(all.length),
        icon: 'building',
        iconClass: 'bg-slate-100 text-slate-700',
        valueClass: 'text-slate-900',
        filter: 'all',
      },
      {
        id: 'active',
        label: suppliersCopy.kpiActive,
        value: String(active),
        icon: 'checkCircle',
        iconClass: 'bg-emerald-50 text-emerald-700',
        valueClass: 'text-emerald-700',
        filter: 'active',
      },
      {
        id: 'inactive',
        label: suppliersCopy.kpiInactive,
        value: String(inactive),
        icon: 'ban',
        iconClass: inactive > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500',
        valueClass: inactive > 0 ? 'text-amber-700' : 'text-slate-900',
        filter: 'inactive',
      },
    ];
  }

  private find(id: string): Supplier | undefined {
    return this.suppliers().find((item) => item.id === id);
  }

  private toForm(supplier: Supplier): SupplierForm {
    return {
      name: supplier.name,
      nameAr: supplier.nameAr,
      code: supplier.code,
      contactPerson: supplier.contactPerson,
      contactPersonAr: supplier.contactPersonAr,
      phone: supplier.phone,
      altPhone: supplier.altPhone,
      email: supplier.email,
      taxNumber: supplier.taxNumber,
      country: supplier.country,
      governorate: supplier.governorate,
      city: supplier.city,
      streetAddress: supplier.streetAddress,
      status: supplier.status,
      notes: supplier.notes,
    };
  }

  private normalized(form: SupplierForm): SupplierForm {
    return {
      name: form.name.trim(),
      nameAr: form.nameAr.trim(),
      code: form.code.trim(),
      contactPerson: form.contactPerson.trim(),
      contactPersonAr: form.contactPersonAr.trim(),
      phone: form.phone.trim(),
      altPhone: form.altPhone.trim(),
      email: form.email.trim(),
      taxNumber: form.taxNumber.trim(),
      country: form.country.trim(),
      governorate: form.governorate.trim(),
      city: form.city.trim(),
      streetAddress: form.streetAddress.trim(),
      status: form.status === 'inactive' ? 'inactive' : 'active',
      notes: form.notes.trim(),
    };
  }

  private validate(form: SupplierForm, editingId: string | null): SupplierFormErrors {
    const errors: SupplierFormErrors = {};
    if (!form.name) errors.name = suppliersCopy.errNameRequired;
    if (!form.code) errors.code = suppliersCopy.errCodeRequired;
    else if (this.isDuplicateCode(form.code, editingId)) errors.code = suppliersCopy.errCodeDup;
    if (!this.isValidPhone(form.phone)) errors.phone = suppliersCopy.errPhoneInvalid;
    if (!this.isValidPhone(form.altPhone)) errors.altPhone = suppliersCopy.errPhoneInvalid;
    if (form.email && !this.isValidEmail(form.email)) errors.email = suppliersCopy.errEmailInvalid;
    return errors;
  }

  private isDuplicateCode(code: string, editingId: string | null): boolean {
    return this.suppliers().some(
      (item) => item.code.toLowerCase() === code.toLowerCase() && item.id !== editingId,
    );
  }

  private isValidPhone(value: string): boolean {
    if (!value) return true;
    const digits = value.replace(/\D/g, '');
    return /^[+\d\s\-()]{7,24}$/.test(value) && digits.length >= 7 && digits.length <= 20;
  }

  private isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  private nextCode(): string {
    let maxNum = 1000;
    for (const item of this.suppliers()) {
      const match = item.code.match(/(\d+)$/);
      if (!match) continue;
      const num = Number.parseInt(match[1], 10);
      if (Number.isFinite(num) && num > maxNum) maxNum = num;
    }
    return `SUP-${maxNum + 1}`;
  }

  private toPager(total: number, requestedPage: number): SupplierPager {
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
