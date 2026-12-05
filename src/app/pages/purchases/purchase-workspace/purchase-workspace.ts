import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  PurchaseInvoiceStatus,
  PurchaseLineFieldErrors,
  PurchasePaymentStatus,
  PurchaseValidationError,
  PurchaseWorkspaceMode,
} from '../../../core/models/purchases/invoice';
import { purchasesCopy } from '../../../core/models/purchases/copy';
import { PurchaseService } from '../../../core/service/purchase.service';
import { PosCalculations } from '../../../core/service/pos-calculations.service';

@Component({
  selector: 'app-purchase-workspace',
  standalone: false,
  templateUrl: './purchase-workspace.html',
  styleUrl: './purchase-workspace.scss',
})
export class PurchaseWorkspace implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly calc = inject(PosCalculations);
  protected readonly purchases = inject(PurchaseService);
  protected readonly copy = purchasesCopy;

  protected mode: PurchaseWorkspaceMode = 'create';
  protected invoiceId: string | null = null;
  protected missing = false;
  protected saving = false;
  protected leaveOpen = false;
  protected pendingUrl: string | null = null;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const path = this.route.snapshot.routeConfig?.path ?? '';

    if (path === 'new') {
      this.mode = 'create';
      this.purchases.beginCreate();
      return;
    }

    if (!id) {
      this.missing = true;
      return;
    }

    this.invoiceId = id;
    if (path.endsWith('/edit') || path === ':id/edit') {
      this.mode = 'edit';
      try {
        this.purchases.beginEdit(id);
      } catch {
        this.missing = true;
      }
      return;
    }

    this.mode = 'details';
    if (!this.purchases.detail(id)) this.missing = true;
  }

  protected title(): string {
    if (this.mode === 'create') return this.copy.formCreateTitle;
    if (this.mode === 'edit') return this.copy.formEditTitle;
    const detail = this.purchases.detail(this.invoiceId ?? '');
    return detail?.invoiceNumber || this.copy.detailsTitle;
  }

  backToList(): void {
    this.requestLeave('/purchases');
  }

  openEdit(): void {
    if (!this.invoiceId) return;
    void this.router.navigateByUrl(`/purchases/${this.invoiceId}/edit`);
  }

  toggleSupplierMenu(): void {
    this.purchases.toggleSupplierMenu();
  }

  closeSupplierMenu(): void {
    this.purchases.closeSupplierMenu();
  }

  setSupplierSearch(value: string): void {
    this.purchases.setSupplierSearch(value);
  }

  selectSupplier(id: string): void {
    this.purchases.selectSupplier(id);
  }

  patchSupplierInvoiceNumber(supplierInvoiceNumber: string): void {
    this.purchases.patchForm({ supplierInvoiceNumber });
  }

  patchPurchaseDate(purchaseDate: string): void {
    this.purchases.patchForm({ purchaseDate });
  }

  patchReceivingDate(receivingDate: string): void {
    this.purchases.patchForm({ receivingDate });
  }

  patchInvoiceDiscount(invoiceDiscount: string): void {
    this.purchases.patchForm({ invoiceDiscount });
  }

  patchShippingCost(shippingCost: string): void {
    this.purchases.patchForm({ shippingCost });
  }

  patchInternalNotes(internalNotes: string): void {
    this.purchases.patchForm({ internalNotes });
  }

  patchSupplierNotes(supplierNotes: string): void {
    this.purchases.patchForm({ supplierNotes });
  }

  toggleTax(checked: boolean): void {
    this.purchases.patchForm({ taxEnabled: checked });
  }

  setProductSearch(value: string): void {
    this.purchases.setProductSearch(value);
  }

  clearProductSearch(): void {
    this.purchases.clearProductSearch();
  }

  addProduct(productId: string): void {
    this.purchases.addProductLine(productId);
  }

  duplicateLine(productId: string): void {
    this.purchases.duplicateProductLine(productId);
  }

  patchLine(lineId: string, field: string, value: string): void {
    this.purchases.patchLine(lineId, { [field]: value });
  }

  removeLine(lineId: string): void {
    this.purchases.removeLine(lineId);
  }

  onAttach(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    this.purchases.addAttachments(files);
    input.value = '';
  }

  removeAttachment(id: string): void {
    this.purchases.removeAttachment(id);
  }

  saveDraft(): void {
    this.persist('edit');
  }

  reviewInvoice(): void {
    this.persist('details');
  }

  requestLeave(url: string): void {
    if (this.mode !== 'details' && this.purchases.isDirty()) {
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
    const url = this.pendingUrl ?? '/purchases';
    this.leaveOpen = false;
    this.pendingUrl = null;
    void this.router.navigateByUrl(url);
  }

  protected fieldClass(hasError: boolean, nearExpiry = false, width = 'w-full'): string {
    const base = `h-9 ${width} rounded-md border bg-white px-2 font-mono text-xs focus:border-teal-600 focus:outline-none`;
    if (hasError) return `${base} border-red-500`;
    if (nearExpiry) return `${base} border-amber-400`;
    return `${base} border-slate-200`;
  }

  protected inputClass(hasError: boolean): string {
    const base = 'h-10 w-full rounded-lg border bg-white px-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none';
    return hasError ? `${base} border-red-500` : `${base} border-slate-200`;
  }

  protected money(amount: number): string {
    return this.calc.formatEgp(amount);
  }

  protected statusLabel(status: PurchaseInvoiceStatus): string {
    return status === 'draft' ? this.copy.statusDraft : this.copy.statusConfirmed;
  }

  protected paymentLabel(status: PurchasePaymentStatus): string {
    if (status === 'paid') return this.copy.paymentPaid;
    if (status === 'partially_paid') return this.copy.paymentPartial;
    return this.copy.paymentUnpaid;
  }

  protected canEditDetails(): boolean {
    const detail = this.purchases.detail(this.invoiceId ?? '');
    return detail?.status === 'draft';
  }

  protected lineError(lineId: string, field: keyof PurchaseLineFieldErrors): string {
    return this.purchases.formErrors().lines[lineId]?.[field] ?? '';
  }

  protected supplierLabel(): string {
    const supplier = this.purchases.selectedSupplier();
    if (!supplier) return this.copy.selectSupplier;
    return `${supplier.nameAr || supplier.name} (${supplier.code})`;
  }

  private persist(destination: 'edit' | 'details'): void {
    this.saving = true;
    try {
      const saved = this.purchases.save();
      this.invoiceId = saved.id;
      if (destination === 'edit') {
        this.mode = 'edit';
        this.purchases.beginEdit(saved.id);
        void this.router.navigateByUrl(`/purchases/${saved.id}/edit`, { replaceUrl: true });
        return;
      }
      void this.router.navigateByUrl(`/purchases/${saved.id}`);
    } catch (error) {
      if (!(error instanceof PurchaseValidationError)) throw error;
    } finally {
      this.saving = false;
    }
  }
}
