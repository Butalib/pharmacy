import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { productsCopy } from '../../../core/models/products/copy';
import {
  ProductFormField,
  ProductFormPatch,
  ProductValidationError,
  ProductWorkspaceMode,
} from '../../../core/models/products/form';
import { ProductsService } from '../../../core/service/products.service';

@Component({
  selector: 'app-product-workspace',
  standalone: false,
  templateUrl: './product-workspace.html',
  styleUrl: './product-workspace.scss',
})
export class ProductWorkspace implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly products = inject(ProductsService);
  protected readonly copy = productsCopy;

  protected mode: ProductWorkspaceMode = 'create';
  protected productId: string | null = null;
  protected missing = false;
  protected saving = false;
  protected confirmEditOpen = false;
  protected resetOpen = false;
  protected leaveOpen = false;
  protected pendingUrl: string | null = null;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const path = this.route.snapshot.routeConfig?.path ?? '';

    if (path === 'new') {
      this.mode = 'create';
      try {
        this.products.beginCreate();
      } catch {
        this.missing = true;
      }
      return;
    }

    if (!id) {
      this.missing = true;
      return;
    }

    this.productId = id;
    if (path === ':id/edit') {
      this.mode = 'edit';
      try {
        this.products.beginEdit(id);
      } catch {
        this.missing = true;
      }
      return;
    }

    this.mode = 'details';
    if (!this.products.detail(id)) this.missing = true;
  }

  protected title(): string {
    if (this.mode === 'create') return this.copy.formCreateTitle;
    if (this.mode === 'edit') return this.copy.formEditTitle;
    const detail = this.products.detail(this.productId ?? '');
    return detail?.nameAr || detail?.name || this.copy.title;
  }

  backToList(): void {
    this.requestLeave('/products');
  }

  openEdit(): void {
    if (!this.productId) return;
    void this.router.navigateByUrl(`/products/${this.productId}/edit`);
  }

  patch(patch: ProductFormPatch): void {
    this.products.patchForm(patch);
  }

  patchField(field: ProductFormField, value: string): void {
    this.products.patchForm({ [field]: value });
  }

  askReset(): void {
    if (this.products.isDirty()) {
      this.resetOpen = true;
      return;
    }
    this.products.resetForm();
  }

  cancelReset(): void {
    this.resetOpen = false;
  }

  confirmReset(): void {
    this.resetOpen = false;
    this.products.resetForm();
  }

  submit(addAnother = false): void {
    if (this.mode === 'edit') {
      this.confirmEditOpen = true;
      return;
    }
    this.persist(addAnother);
  }

  cancelConfirmEdit(): void {
    this.confirmEditOpen = false;
  }

  confirmEdit(): void {
    this.confirmEditOpen = false;
    this.persist(false);
  }

  requestLeave(url: string): void {
    if (this.mode !== 'details' && this.products.isDirty()) {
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
    const url = this.pendingUrl ?? '/products';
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

  private persist(addAnother: boolean): void {
    this.saving = true;
    try {
      const saved = this.products.save(addAnother);
      if (addAnother) return;
      void this.router.navigateByUrl(`/products/${saved.id}`);
    } catch (error) {
      if (!(error instanceof ProductValidationError)) throw error;
    } finally {
      this.saving = false;
    }
  }
}
