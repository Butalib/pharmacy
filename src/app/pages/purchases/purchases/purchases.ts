import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PurchaseListKpiFilter, PurchaseSortKey } from '../../../core/models/purchases/filters';
import { purchasesCopy } from '../../../core/models/purchases/copy';
import { PurchaseService } from '../../../core/service/purchase.service';

@Component({
  selector: 'app-purchases',
  standalone: false,
  templateUrl: './purchases.html',
  styleUrl: './purchases.scss',
})
export class Purchases {
  private readonly router = inject(Router);
  protected readonly purchases = inject(PurchaseService);
  protected readonly copy = purchasesCopy;
  protected deleteError = '';
  protected deleteId: string | null = null;

  setSearch(value: string): void {
    this.purchases.setSearch(value);
  }

  clearSearch(): void {
    this.purchases.clearSearch();
  }

  clearFilters(): void {
    this.purchases.clearListFilters();
  }

  setKpiFilter(filter: PurchaseListKpiFilter): void {
    this.purchases.setKpiFilter(filter);
  }

  setSupplier(value: string): void {
    this.purchases.patchListFilters({ supplierId: value });
  }

  setStatus(value: string): void {
    const status = value === 'draft' || value === 'confirmed' ? value : 'all';
    this.purchases.patchListFilters({ status });
  }

  setPayment(value: string): void {
    const paymentStatus =
      value === 'unpaid' || value === 'partially_paid' || value === 'paid' ? value : 'all';
    this.purchases.patchListFilters({ paymentStatus });
  }

  setReturnStatus(value: string): void {
    const returnStatus =
      value === 'none' || value === 'partial' || value === 'full' ? value : 'all';
    this.purchases.patchListFilters({ returnStatus });
  }

  setEmployee(value: string): void {
    this.purchases.patchListFilters({ employeeId: value });
  }

  setDateFrom(value: string): void {
    this.purchases.patchListFilters({ dateFrom: value });
  }

  setDateTo(value: string): void {
    this.purchases.patchListFilters({ dateTo: value });
  }

  setOverviewFrom(value: string): void {
    this.purchases.setOverviewFrom(value);
  }

  setOverviewTo(value: string): void {
    this.purchases.setOverviewTo(value);
  }

  resetOverview(): void {
    this.purchases.resetOverviewPeriod();
  }

  setSort(key: PurchaseSortKey): void {
    this.purchases.setSort(key);
  }

  setPage(page: number): void {
    this.purchases.setPage(page);
  }

  prevPage(): void {
    this.purchases.prevPage();
  }

  nextPage(): void {
    this.purchases.nextPage();
  }

  openCreate(): void {
    void this.router.navigateByUrl('/purchases/new');
  }

  openDetails(id: string): void {
    void this.router.navigateByUrl(`/purchases/${id}`);
  }

  openEdit(id: string): void {
    void this.router.navigateByUrl(`/purchases/${id}/edit`);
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
      this.purchases.remove(this.deleteId);
      this.deleteId = null;
    } catch (error) {
      this.deleteError = error instanceof Error ? error.message : purchasesCopy.notFound;
    }
  }

  protected deleteName(): string {
    if (!this.deleteId) return '';
    return this.purchases.labelFor(this.deleteId);
  }
}
