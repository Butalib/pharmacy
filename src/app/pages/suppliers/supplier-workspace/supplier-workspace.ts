import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  SupplierStatus,
  SupplierValidationError,
  SupplierWorkspaceMode,
  egyptGovernorates,
  supplierCountries,
} from '../../../core/models/suppliers/supplier';
import { suppliersCopy } from '../../../core/models/suppliers/copy';
import { SupplierService } from '../../../core/service/supplier.service';

@Component({
  selector: 'app-supplier-workspace',
  standalone: false,
  templateUrl: './supplier-workspace.html',
  styleUrl: './supplier-workspace.scss',
})
export class SupplierWorkspace implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly suppliers = inject(SupplierService);
  protected readonly copy = suppliersCopy;
  protected readonly countries = supplierCountries;
  protected readonly governorates = egyptGovernorates;

  protected mode: SupplierWorkspaceMode = 'create';
  protected supplierId: string | null = null;
  protected missing = false;
  protected saving = false;
  protected leaveOpen = false;
  protected pendingUrl: string | null = null;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const path = this.route.snapshot.routeConfig?.path ?? '';

    if (path === 'new') {
      this.mode = 'create';
      try {
        this.suppliers.beginCreate();
      } catch {
        this.missing = true;
      }
      return;
    }

    if (!id) {
      this.missing = true;
      return;
    }

    this.supplierId = id;
    if (path.endsWith('/edit') || path === ':id/edit') {
      this.mode = 'edit';
      try {
        this.suppliers.beginEdit(id);
      } catch {
        this.missing = true;
      }
      return;
    }

    this.mode = 'details';
    if (!this.suppliers.detail(id)) this.missing = true;
  }

  protected title(): string {
    if (this.mode === 'create') return this.copy.formCreateTitle;
    if (this.mode === 'edit') return this.copy.formEditTitle;
    const detail = this.suppliers.detail(this.supplierId ?? '');
    return detail?.nameAr || detail?.name || this.copy.detailsTitle;
  }

  backToList(): void {
    this.requestLeave('/suppliers');
  }

  openEdit(): void {
    if (!this.supplierId) return;
    void this.router.navigateByUrl(`/suppliers/${this.supplierId}/edit`);
  }

  patchName(name: string): void {
    this.suppliers.patchForm({ name });
  }

  patchNameAr(nameAr: string): void {
    this.suppliers.patchForm({ nameAr });
  }

  patchCode(code: string): void {
    this.suppliers.patchForm({ code });
  }

  patchContactPerson(contactPerson: string): void {
    this.suppliers.patchForm({ contactPerson });
  }

  patchContactPersonAr(contactPersonAr: string): void {
    this.suppliers.patchForm({ contactPersonAr });
  }

  patchPhone(phone: string): void {
    this.suppliers.patchForm({ phone });
  }

  patchAltPhone(altPhone: string): void {
    this.suppliers.patchForm({ altPhone });
  }

  patchEmail(email: string): void {
    this.suppliers.patchForm({ email });
  }

  patchTaxNumber(taxNumber: string): void {
    this.suppliers.patchForm({ taxNumber });
  }

  patchCountry(country: string): void {
    this.suppliers.patchForm({ country });
  }

  patchGovernorate(governorate: string): void {
    this.suppliers.patchForm({ governorate });
  }

  patchCity(city: string): void {
    this.suppliers.patchForm({ city });
  }

  patchStreetAddress(streetAddress: string): void {
    this.suppliers.patchForm({ streetAddress });
  }

  patchStatus(status: string): void {
    const next: SupplierStatus = status === 'inactive' ? 'inactive' : 'active';
    this.suppliers.patchForm({ status: next });
  }

  patchNotes(notes: string): void {
    this.suppliers.patchForm({ notes });
  }

  resetForm(): void {
    this.suppliers.resetForm();
  }

  save(): void {
    this.saving = true;
    try {
      const saved = this.suppliers.save();
      void this.router.navigateByUrl(`/suppliers/${saved.id}`);
    } catch (error) {
      if (!(error instanceof SupplierValidationError)) throw error;
    } finally {
      this.saving = false;
    }
  }

  requestLeave(url: string): void {
    if (this.mode !== 'details' && this.suppliers.isDirty()) {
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
    const url = this.pendingUrl ?? '/suppliers';
    this.leaveOpen = false;
    this.pendingUrl = null;
    void this.router.navigateByUrl(url);
  }

  protected fieldClass(hasError: boolean): string {
    const base = 'h-10 w-full rounded-lg border px-3 text-xs text-slate-900 focus:outline-none';
    return hasError
      ? `${base} border-red-500 bg-red-50/30 focus:border-red-600`
      : `${base} border-slate-300 bg-white focus:border-teal-700`;
  }

  protected statusLabel(status: SupplierStatus): string {
    return status === 'active' ? this.copy.statusActive : this.copy.statusInactive;
  }

  protected lookupLabel(value: string, list: readonly { value: string; labelAr: string }[]): string {
    return list.find((item) => item.value === value)?.labelAr ?? value;
  }
}
