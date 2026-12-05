import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { categoriesCopy } from '../../../core/models/categories/copy';
import { CategoryService } from '../../../core/service/category.service';

@Component({
  selector: 'app-categories',
  standalone: false,
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
})
export class Categories {
  private readonly router = inject(Router);
  protected readonly categories = inject(CategoryService);
  protected readonly copy = categoriesCopy;
  protected deleteError = '';
  protected deleteId: string | null = null;

  setSearch(value: string): void {
    this.categories.setSearch(value);
  }

  clearSearch(): void {
    this.categories.clearSearch();
  }

  setPage(page: number): void {
    this.categories.setPage(page);
  }

  prevPage(): void {
    this.categories.prevPage();
  }

  nextPage(): void {
    this.categories.nextPage();
  }

  openCreate(): void {
    void this.router.navigateByUrl('/categories/new');
  }

  openDetails(id: string): void {
    void this.router.navigateByUrl(`/categories/${id}`);
  }

  openEdit(id: string): void {
    void this.router.navigateByUrl(`/categories/${id}/edit`);
  }

  askDelete(id: string): void {
    this.deleteError = '';
    this.deleteId = id;
  }

  cancelDelete(): void {
    this.deleteId = null;
    this.deleteError = '';
  }

  confirmDelete(): void {
    if (!this.deleteId) return;
    try {
      this.categories.remove(this.deleteId);
      this.deleteId = null;
    } catch (error) {
      this.deleteError = error instanceof Error ? error.message : categoriesCopy.errDeleteInUse;
    }
  }

  protected deleteName(): string {
    if (!this.deleteId) return '';
    const row = this.categories.catalogRows().find((item) => item.id === this.deleteId);
    return row?.labelAr || row?.value || '';
  }
}
