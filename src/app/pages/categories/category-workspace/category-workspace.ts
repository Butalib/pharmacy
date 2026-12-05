import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  CategoryValidationError,
  CategoryWorkspaceMode,
} from '../../../core/models/categories/category';
import { categoriesCopy } from '../../../core/models/categories/copy';
import { CategoryService } from '../../../core/service/category.service';

@Component({
  selector: 'app-category-workspace',
  standalone: false,
  templateUrl: './category-workspace.html',
  styleUrl: './category-workspace.scss',
})
export class CategoryWorkspace implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly categories = inject(CategoryService);
  protected readonly copy = categoriesCopy;

  protected mode: CategoryWorkspaceMode = 'create';
  protected categoryId: string | null = null;
  protected missing = false;
  protected saving = false;
  protected leaveOpen = false;
  protected pendingUrl: string | null = null;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const path = this.route.snapshot.routeConfig?.path ?? '';

    if (path === 'new') {
      this.mode = 'create';
      this.categories.beginCreate();
      return;
    }

    if (!id) {
      this.missing = true;
      return;
    }

    this.categoryId = id;
    if (path.endsWith('/edit') || path === ':id/edit') {
      this.mode = 'edit';
      try {
        this.categories.beginEdit(id);
      } catch {
        this.missing = true;
      }
      return;
    }

    this.mode = 'details';
    if (!this.categories.detail(id)) this.missing = true;
  }

  protected title(): string {
    if (this.mode === 'create') return this.copy.formCreateTitle;
    if (this.mode === 'edit') return this.copy.formEditTitle;
    return this.categories.detail(this.categoryId ?? '')?.labelAr || this.copy.detailsTitle;
  }

  backToList(): void {
    this.requestLeave('/categories');
  }

  openEdit(): void {
    if (!this.categoryId) return;
    void this.router.navigateByUrl(`/categories/${this.categoryId}/edit`);
  }

  patchValue(value: string): void {
    this.categories.patchForm({ value });
  }

  patchLabelAr(labelAr: string): void {
    this.categories.patchForm({ labelAr });
  }

  resetForm(): void {
    this.categories.resetForm();
  }

  save(): void {
    this.saving = true;
    try {
      const saved = this.categories.save();
      void this.router.navigateByUrl(`/categories/${saved.id}`);
    } catch (error) {
      if (!(error instanceof CategoryValidationError)) throw error;
    } finally {
      this.saving = false;
    }
  }

  requestLeave(url: string): void {
    if (this.mode !== 'details' && this.categories.isDirty()) {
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
    const url = this.pendingUrl ?? '/categories';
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
}
