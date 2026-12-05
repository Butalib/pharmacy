import { Service, computed, inject, signal } from '@angular/core';
import { employeesCopy } from '../models/employees/copy';
import {
  Employee,
  EmployeeActivitySummary,
  EmployeeDetail,
  EmployeeForm,
  EmployeeFormErrors,
  EmployeeFormPatch,
  EmployeeKpiCard,
  EmployeePager,
  EmployeeResetPasswordErrors,
  EmployeeResetPasswordForm,
  EmployeeResetValidationError,
  EmployeeRow,
  EmployeeStatus,
  EmployeeStatusFilter,
  EmployeeValidationError,
  PasswordStrength,
  emptyEmployeeForm,
  emptyResetPasswordForm,
} from '../models/employees/employee';
import { createSeedEmployees } from '../models/employees/employee-seed';
import { AuthService } from './auth.service';
import { HistoryService } from './history.service';

const PAGE_SIZE = 8;
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,32}$/;

@Service()
export class EmployeeService {
  private readonly auth = inject(AuthService);
  private readonly history = inject(HistoryService);
  private readonly employees = signal<Employee[]>(createSeedEmployees());
  private readonly search = signal('');
  private readonly statusFilter = signal<EmployeeStatusFilter>('all');
  private readonly page = signal(1);
  private readonly form = signal<EmployeeForm>(emptyEmployeeForm);
  private readonly errors = signal<EmployeeFormErrors>({});
  private readonly dirty = signal(false);
  private readonly editId = signal<string | null>(null);
  private readonly showPassword = signal(false);
  private readonly showConfirmPassword = signal(false);
  private readonly resetForm = signal<EmployeeResetPasswordForm>(emptyResetPasswordForm);
  private readonly resetErrors = signal<EmployeeResetPasswordErrors>({});

  readonly searchQuery = computed(() => this.search());
  readonly status = computed(() => this.statusFilter());
  readonly formState = computed(() => this.form());
  readonly formErrors = computed(() => this.errors());
  readonly isDirty = computed(() => this.dirty());
  readonly passwordVisible = computed(() => this.showPassword());
  readonly confirmPasswordVisible = computed(() => this.showConfirmPassword());
  readonly resetPasswordForm = computed(() => this.resetForm());
  readonly resetPasswordErrors = computed(() => this.resetErrors());
  readonly passwordStrength = computed(() => this.strengthOf(this.form().password));
  readonly resetPasswordStrength = computed(() => this.strengthOf(this.resetForm().newPassword));
  readonly catalogRows = computed(() => this.toRows(this.filtered()));
  readonly pager = computed(() => this.toPager(this.catalogRows().length, this.page()));
  readonly rows = computed(() => {
    const all = this.catalogRows();
    const start = (this.pager().page - 1) * PAGE_SIZE;
    return all.slice(start, start + PAGE_SIZE);
  });
  readonly kpis = computed(() => this.toKpis());

  allEmployees(): readonly Employee[] {
    return this.employees();
  }

  setSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  clearSearch(): void {
    this.search.set('');
    this.page.set(1);
  }

  setStatusFilter(filter: EmployeeStatusFilter): void {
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

  beginCreate(): void {
    this.editId.set(null);
    this.form.set({ ...emptyEmployeeForm });
    this.errors.set({});
    this.dirty.set(false);
    this.showPassword.set(false);
    this.showConfirmPassword.set(false);
  }

  beginEdit(id: string): void {
    const employee = this.requireManaged(id);
    this.editId.set(id);
    this.form.set(this.toForm(employee));
    this.errors.set({});
    this.dirty.set(false);
    this.showPassword.set(false);
    this.showConfirmPassword.set(false);
  }

  patchForm(patch: EmployeeFormPatch): void {
    this.form.update((current) => ({ ...current, ...patch }));
    this.dirty.set(true);
  }

  resetDraft(): void {
    const id = this.editId();
    if (id) this.beginEdit(id);
    else this.beginCreate();
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((value) => !value);
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword.update((value) => !value);
  }

  detail(id: string): EmployeeDetail | null {
    const employee = this.find(id);
    if (!employee || employee.accountType === 'owner') return null;
    return employee;
  }

  activitySummary(id: string): EmployeeActivitySummary {
    const sales = this.history.salesForEmployee(id);
    const recentRecords = sales
      .slice()
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, 8)
      .map((invoice) => ({
        ref: invoice.invoiceNumber,
        date: invoice.createdAt,
        amount: invoice.finalTotal,
      }));
    return {
      salesCount: sales.length,
      purchasesCount: 0,
      adjustmentsCount: 0,
      paymentsCount: 0,
      recentRecords,
    };
  }

  save(): Employee {
    this.requireOwner();
    const draft = this.normalized(this.form());
    const editingId = this.editId();
    const errors = this.validate(draft, editingId);
    if (Object.keys(errors).length > 0) {
      this.errors.set(errors);
      throw new EmployeeValidationError(errors);
    }

    if (editingId) {
      return this.updateEmployee(editingId, draft);
    }
    return this.createEmployee(draft);
  }

  setStatus(id: string, status: EmployeeStatus): Employee {
    this.requireOwner();
    const previous = this.requireManaged(id);
    const updated: Employee = {
      ...previous,
      status,
      updatedAt: new Date().toISOString(),
    };
    this.replace(updated);
    return updated;
  }

  beginResetPassword(id: string): void {
    this.requireManaged(id);
    this.resetForm.set({ ...emptyResetPasswordForm });
    this.resetErrors.set({});
  }

  patchResetPassword(patch: Partial<EmployeeResetPasswordForm>): void {
    this.resetForm.update((current) => ({ ...current, ...patch }));
  }

  applyResetPassword(id: string): void {
    this.requireOwner();
    this.requireManaged(id);
    const draft = this.resetForm();
    const errors = this.validateReset(draft);
    if (Object.keys(errors).length > 0) {
      this.resetErrors.set(errors);
      throw new EmployeeResetValidationError(errors);
    }
    const previous = this.requireManaged(id);
    this.replace({
      ...previous,
      secret: draft.newPassword,
      updatedAt: new Date().toISOString(),
    });
    this.resetForm.set({ ...emptyResetPasswordForm });
    this.resetErrors.set({});
  }

  remove(id: string): void {
    this.requireOwner();
    this.requireManaged(id);
    if (this.history.salesForEmployee(id).length > 0) {
      throw new Error(employeesCopy.errDeleteHistory);
    }
    this.employees.update((list) => list.filter((item) => item.id !== id));
  }

  labelFor(id: string): string {
    const employee = this.find(id);
    return employee?.nameAr || employee?.name || id;
  }

  formatDate(iso: string | null): string {
    if (!iso) return employeesCopy.profileNeverLoggedIn;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
    return new Intl.DateTimeFormat('ar-EG', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  formatShortDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
    return new Intl.DateTimeFormat('ar-EG', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }

  formatMoney(amount: number): string {
    return new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency: 'EGP',
      maximumFractionDigits: 2,
    }).format(amount);
  }

  private createEmployee(draft: EmployeeForm): Employee {
    const actor = this.actor();
    const created: Employee = {
      id: `emp-${Date.now().toString(36)}`,
      name: draft.name,
      nameAr: draft.name,
      username: draft.username,
      email: draft.email,
      phone: draft.phone,
      accountType: 'employee',
      status: draft.status,
      secret: draft.password,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: null,
      createdById: actor.id,
      createdByName: actor.name,
      createdByNameAr: actor.nameAr,
    };
    this.employees.update((list) => [created, ...list]);
    this.editId.set(created.id);
    this.dirty.set(false);
    this.errors.set({});
    return created;
  }

  private updateEmployee(id: string, draft: EmployeeForm): Employee {
    const previous = this.requireManaged(id);
    const updated: Employee = {
      ...previous,
      name: draft.name,
      nameAr: draft.name,
      username: draft.username,
      email: draft.email,
      phone: draft.phone,
      status: draft.status,
      updatedAt: new Date().toISOString(),
    };
    this.replace(updated);
    this.dirty.set(false);
    this.errors.set({});
    return updated;
  }

  private replace(updated: Employee): void {
    this.employees.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
  }

  private managed(): Employee[] {
    return this.employees().filter((item) => item.accountType !== 'owner');
  }

  private filtered(): Employee[] {
    const query = this.search().trim().toLowerCase();
    const status = this.statusFilter();
    return this.managed().filter((item) => {
      if (status !== 'all' && item.status !== status) return false;
      if (!query) return true;
      return this.matchesQuery(item, query);
    });
  }

  private matchesQuery(item: Employee, query: string): boolean {
    const haystack = [item.name, item.nameAr, item.username, item.phone, item.email]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  }

  private toRows(list: readonly Employee[]): EmployeeRow[] {
    return list.map((item) => ({
      id: item.id,
      name: item.name,
      nameAr: item.nameAr,
      username: item.username,
      phone: item.phone,
      status: item.status,
      createdAtLabel: this.formatShortDate(item.createdAt),
    }));
  }

  private toKpis(): EmployeeKpiCard[] {
    const all = this.managed();
    const active = all.filter((item) => item.status === 'active').length;
    const inactive = all.length - active;
    return [
      {
        id: 'total',
        label: employeesCopy.kpiTotal,
        value: String(all.length),
        icon: 'users',
        iconClass: 'bg-slate-100 text-slate-700',
        valueClass: 'text-slate-900',
        filter: 'all',
      },
      {
        id: 'active',
        label: employeesCopy.kpiActive,
        value: String(active),
        icon: 'userCheck',
        iconClass: 'bg-emerald-50 text-emerald-700',
        valueClass: 'text-emerald-700',
        filter: 'active',
      },
      {
        id: 'inactive',
        label: employeesCopy.kpiInactive,
        value: String(inactive),
        icon: 'userX',
        iconClass: inactive > 0 ? 'bg-slate-100 text-slate-600' : 'bg-slate-100 text-slate-500',
        valueClass: inactive > 0 ? 'text-slate-700' : 'text-slate-900',
        filter: 'inactive',
      },
    ];
  }

  private find(id: string): Employee | undefined {
    return this.employees().find((item) => item.id === id);
  }

  private requireOwner(): void {
    if (this.auth.isOwner()) return;
    throw new Error(employeesCopy.errOwnerOnly);
  }

  private requireManaged(id: string): Employee {
    const employee = this.find(id);
    if (!employee) throw new Error(employeesCopy.notFound);
    if (employee.accountType === 'owner') throw new Error(employeesCopy.errOwnerProtected);
    return employee;
  }

  private toForm(employee: Employee): EmployeeForm {
    return {
      name: employee.nameAr || employee.name,
      phone: employee.phone,
      email: employee.email,
      username: employee.username,
      status: employee.status,
      password: '',
      confirmPassword: '',
    };
  }

  private normalized(form: EmployeeForm): EmployeeForm {
    return {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim().toLowerCase(),
      username: form.username.trim().toLowerCase(),
      status: form.status === 'inactive' ? 'inactive' : 'active',
      password: form.password,
      confirmPassword: form.confirmPassword,
    };
  }

  private validate(form: EmployeeForm, editingId: string | null): EmployeeFormErrors {
    const errors: EmployeeFormErrors = {};
    if (!form.name) errors.name = employeesCopy.errNameRequired;
    if (!form.username) errors.username = employeesCopy.errUsernameRequired;
    else if (!USERNAME_PATTERN.test(form.username)) errors.username = employeesCopy.errUsernameFormat;
    else if (this.isDuplicateUsername(form.username, editingId)) {
      errors.username = employeesCopy.errDupUsername;
    }
    if (form.phone && !this.isValidPhone(form.phone)) errors.phone = employeesCopy.errPhoneInvalid;
    if (form.email && !this.isValidEmail(form.email)) errors.email = employeesCopy.errEmailInvalid;
    else if (form.email && this.isDuplicateEmail(form.email, editingId)) {
      errors.email = employeesCopy.errDupEmail;
    }
    if (!editingId) this.validateCreatePassword(form, errors);
    return errors;
  }

  private validateCreatePassword(form: EmployeeForm, errors: EmployeeFormErrors): void {
    if (!form.password) {
      errors.password = employeesCopy.errPasswordRequired;
      return;
    }
    if (!this.strengthOf(form.password).valid) {
      errors.password = employeesCopy.errWeakPassword;
    }
    if (!form.confirmPassword) {
      errors.confirmPassword = employeesCopy.errConfirmRequired;
      return;
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = employeesCopy.errPasswordMismatch;
    }
  }

  private validateReset(form: EmployeeResetPasswordForm): EmployeeResetPasswordErrors {
    const errors: EmployeeResetPasswordErrors = {};
    if (!form.newPassword) errors.newPassword = employeesCopy.errPasswordRequired;
    else if (!this.strengthOf(form.newPassword).valid) {
      errors.newPassword = employeesCopy.errWeakPassword;
    }
    if (!form.confirmPassword) errors.confirmPassword = employeesCopy.errConfirmRequired;
    else if (form.newPassword !== form.confirmPassword) {
      errors.confirmPassword = employeesCopy.errPasswordMismatch;
    }
    return errors;
  }

  private strengthOf(password: string): PasswordStrength {
    const checks = {
      minLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasLower: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
    };
    return {
      valid: checks.minLength && checks.hasUpper && checks.hasLower && checks.hasNumber,
      checks,
    };
  }

  private isDuplicateUsername(username: string, editingId: string | null): boolean {
    return this.employees().some(
      (item) => item.username.toLowerCase() === username && item.id !== editingId,
    );
  }

  private isDuplicateEmail(email: string, editingId: string | null): boolean {
    return this.employees().some(
      (item) => item.email.toLowerCase() === email && item.id !== editingId,
    );
  }

  private isValidPhone(value: string): boolean {
    const digits = value.replace(/\D/g, '');
    return /^[+\d\s\-()]{7,24}$/.test(value) && digits.length >= 7 && digits.length <= 20;
  }

  private isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  private actor(): { id: string | null; name: string; nameAr: string } {
    const person = this.auth.signedInPerson();
    if (!person) {
      return { id: 'emp-01', name: 'Dr. Omar Hassan', nameAr: 'د. عمر حسن' };
    }
    const match = this.employees().find((item) => item.username === person.username);
    return {
      id: match?.id ?? null,
      name: person.nameEn,
      nameAr: person.nameAr,
    };
  }

  private toPager(total: number, requestedPage: number): EmployeePager {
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
