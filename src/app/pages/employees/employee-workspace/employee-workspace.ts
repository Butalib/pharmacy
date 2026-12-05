import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { employeesCopy } from '../../../core/models/employees/copy';
import {
  EmployeeResetValidationError,
  EmployeeStatus,
  EmployeeValidationError,
  EmployeeWorkspaceMode,
  PasswordStrengthChecks,
} from '../../../core/models/employees/employee';
import { EmployeeService } from '../../../core/service/employee.service';

@Component({
  selector: 'app-employee-workspace',
  standalone: false,
  templateUrl: './employee-workspace.html',
  styleUrl: './employee-workspace.scss',
})
export class EmployeeWorkspace implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly employees = inject(EmployeeService);
  protected readonly copy = employeesCopy;

  protected mode: EmployeeWorkspaceMode = 'create';
  protected employeeId: string | null = null;
  protected missing = false;
  protected saving = false;
  protected leaveOpen = false;
  protected resetFormOpen = false;
  protected pendingUrl: string | null = null;
  protected resetTargetId: string | null = null;
  protected statusTargetId: string | null = null;
  protected actionError = '';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const path = this.route.snapshot.routeConfig?.path ?? '';

    if (path === 'new') {
      this.mode = 'create';
      this.employees.beginCreate();
      return;
    }

    if (!id) {
      this.missing = true;
      return;
    }

    this.employeeId = id;
    if (path.endsWith('/edit') || path === ':id/edit') {
      this.mode = 'edit';
      try {
        this.employees.beginEdit(id);
      } catch {
        this.missing = true;
      }
      return;
    }

    this.mode = 'details';
    if (!this.employees.detail(id)) this.missing = true;
  }

  protected title(): string {
    if (this.mode === 'create') return this.copy.formCreateTitle;
    if (this.mode === 'edit') return this.copy.formEditTitle;
    return this.employeeLabel() || this.copy.detailsTitle;
  }

  protected employeeLabel(): string {
    const detail = this.employees.detail(this.employeeId ?? '');
    return detail?.nameAr || detail?.name || '';
  }

  backToList(): void {
    this.requestLeave('/employees');
  }

  openEdit(): void {
    if (!this.employeeId) return;
    void this.router.navigateByUrl(`/employees/${this.employeeId}/edit`);
  }

  patchName(name: string): void {
    this.employees.patchForm({ name });
  }

  patchPhone(phone: string): void {
    this.employees.patchForm({ phone });
  }

  patchEmail(email: string): void {
    this.employees.patchForm({ email });
  }

  patchUsername(username: string): void {
    this.employees.patchForm({ username });
  }

  patchStatus(status: string): void {
    const next: EmployeeStatus = status === 'inactive' ? 'inactive' : 'active';
    this.employees.patchForm({ status: next });
  }

  patchPassword(password: string): void {
    this.employees.patchForm({ password });
  }

  patchConfirmPassword(confirmPassword: string): void {
    this.employees.patchForm({ confirmPassword });
  }

  askResetDraft(): void {
    this.resetFormOpen = true;
  }

  cancelResetDraft(): void {
    this.resetFormOpen = false;
  }

  confirmResetDraft(): void {
    this.resetFormOpen = false;
    this.employees.resetDraft();
  }

  save(): void {
    this.saving = true;
    this.actionError = '';
    try {
      const saved = this.employees.save();
      void this.router.navigateByUrl(`/employees/${saved.id}`);
    } catch (error) {
      if (!(error instanceof EmployeeValidationError)) throw error;
    } finally {
      this.saving = false;
    }
  }

  requestLeave(url: string): void {
    if (this.mode !== 'details' && this.employees.isDirty()) {
      this.pendingUrl = url;
      this.leaveOpen = true;
      return;
    }
    void this.router.navigateByUrl(url);
  }

  cancelLeave(): void {
    this.leaveOpen = false;
    this.pendingUrl = null;
  }

  confirmLeave(): void {
    const url = this.pendingUrl ?? '/employees';
    this.leaveOpen = false;
    this.pendingUrl = null;
    void this.router.navigateByUrl(url);
  }

  openResetPassword(id: string): void {
    this.actionError = '';
    this.resetTargetId = id;
    this.employees.beginResetPassword(id);
  }

  closeResetPassword(): void {
    this.resetTargetId = null;
    this.actionError = '';
  }

  applyResetPassword(): void {
    if (!this.resetTargetId) return;
    try {
      this.employees.applyResetPassword(this.resetTargetId);
      this.resetTargetId = null;
    } catch (error) {
      if (!(error instanceof EmployeeResetValidationError)) {
        this.actionError = error instanceof Error ? error.message : employeesCopy.notFound;
      }
    }
  }

  askToggleStatus(id: string): void {
    this.statusTargetId = id;
    this.actionError = '';
  }

  cancelToggleStatus(): void {
    this.statusTargetId = null;
  }

  confirmToggleStatus(): void {
    if (!this.statusTargetId) return;
    const detail = this.employees.detail(this.statusTargetId);
    if (!detail) return;
    const next: EmployeeStatus = detail.status === 'active' ? 'inactive' : 'active';
    this.employees.setStatus(this.statusTargetId, next);
    this.statusTargetId = null;
  }

  protected fieldClass(hasError: boolean): string {
    const base = 'h-10 w-full rounded-lg border px-3 text-xs text-slate-900 focus:outline-none';
    return hasError
      ? `${base} border-red-500 bg-red-50/30 focus:border-red-600`
      : `${base} border-slate-300 bg-white focus:border-teal-700`;
  }

  protected statusLabel(status: EmployeeStatus): string {
    return status === 'active' ? this.copy.statusActive : this.copy.statusInactive;
  }

  protected statusTone(status: EmployeeStatus): string {
    return status === 'active' ? 'text-emerald-700' : 'text-slate-500';
  }

  protected strengthChecks(): PasswordStrengthChecks {
    return this.employees.passwordStrength().checks;
  }

  protected resetStrengthChecks(): PasswordStrengthChecks {
    return this.employees.resetPasswordStrength().checks;
  }

  protected strengthItemClass(ok: boolean): string {
    return ok ? 'font-medium text-emerald-700' : 'text-slate-500';
  }

  protected statusTargetIsActive(): boolean {
    if (!this.statusTargetId) return false;
    return this.employees.detail(this.statusTargetId)?.status === 'active';
  }

  protected resetTargetLabel(): string {
    if (!this.resetTargetId) return '';
    return this.employees.labelFor(this.resetTargetId);
  }

  protected resetTargetUsername(): string {
    if (!this.resetTargetId) return '';
    return this.employees.detail(this.resetTargetId)?.username ?? '';
  }
}
