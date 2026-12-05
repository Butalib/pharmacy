import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { productsCopy } from '../../../core/models/products/copy';
import { ProductFilterPatch, ProductSortKey } from '../../../core/models/products/filters';
import { ProductDeleteError } from '../../../core/models/products/form';
import { ProductsService } from '../../../core/service/products.service';

@Component({
  selector: 'app-products',
  standalone: false,
  templateUrl: './products.html',
  styleUrl: './products.scss',
})
export class Products {
  private readonly router = inject(Router);
  protected readonly products = inject(ProductsService);
  protected readonly copy = productsCopy;
  protected deleteError = '';

  patchFilter(patch: ProductFilterPatch): void {
    this.products.patchFilter(patch);
  }

  clearFilters(): void {
    this.products.clearFilters();
  }

  toggleSort(key: ProductSortKey): void {
    this.products.toggleSort(key);
  }

  setPage(page: number): void {
    this.products.setPage(page);
  }

  prevPage(): void {
    this.products.prevPage();
  }

  nextPage(): void {
    this.products.nextPage();
  }

  openCreate(): void {
    void this.router.navigateByUrl('/products/new');
  }

  openDetails(id: string): void {
    void this.router.navigateByUrl(`/products/${id}`);
  }

  openEdit(id: string): void {
    void this.router.navigateByUrl(`/products/${id}/edit`);
  }

  exportCsv(): void {
    this.products.exportCsv();
  }

  askDelete(id: string): void {
    this.deleteError = '';
    this.products.askDelete(id);
  }

  cancelDelete(): void {
    this.deleteError = '';
    this.products.cancelDelete();
  }

  confirmDelete(): void {
    try {
      this.products.confirmDelete();
    } catch (error) {
      this.deleteError = error instanceof ProductDeleteError || error instanceof Error ? error.message : productsCopy.errDeleteStock;
    }
  }

  protected deleteLabel(): string {
    const id = this.products.deleteTarget();
    if (!id) return '';
    const row = this.products.catalogRows().find((item) => item.id === id);
    return row ? `${row.nameAr || row.name} (${row.internalCode})` : '';
  }
}
