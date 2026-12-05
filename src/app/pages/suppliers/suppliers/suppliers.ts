import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SupplierStatusFilter } from '../../../core/models/suppliers/supplier';
import { suppliersCopy } from '../../../core/models/suppliers/copy';
import { SupplierService } from '../../../core/service/supplier.service';

@Component({
  selector: 'app-suppliers',
  standalone: false,
  templateUrl: './suppliers.html',
  styleUrl: './suppliers.scss',
})
export class Suppliers {
  private readonly router = inject(Router);
  protected readonly suppliers = inject(SupplierService);
  protected readonly copy = suppliersCopy;
  protected deleteError = '';
  protected deleteId: string | null = null;

  setSearch(value: string): void {
    this.suppliers.setSearch(value);
  }

  clearSearch(): void {
    this.suppliers.clearSearch();
  }

  clearFilters(): void {
    this.suppliers.clearSearch();
    this.suppliers.setStatusFilter('all');
  }

  setStatusFilter(filter: SupplierStatusFilter): void {
    this.suppliers.setStatusFilter(filter);
  }

  setPage(page: number): void {
    this.suppliers.setPage(page);
  }

  prevPage(): void {
    this.suppliers.prevPage();
  }

  nextPage(): void {
    this.suppliers.nextPage();
  }

  openCreate(): void {
    void this.router.navigateByUrl('/suppliers/new');
  }

  openDetails(id: string): void {
    void this.router.navigateByUrl(`/suppliers/${id}`);
  }

  openEdit(id: string): void {
    void this.router.navigateByUrl(`/suppliers/${id}/edit`);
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
      this.suppliers.remove(this.deleteId);
      this.deleteId = null;
    } catch (error) {
      this.deleteError = error instanceof Error ? error.message : suppliersCopy.notFound;
    }
  }

  protected deleteName(): string {
    if (!this.deleteId) return '';
    return this.suppliers.labelFor(this.deleteId);
  }

  protected filterChipClass(filter: SupplierStatusFilter): string {
    const base = 'h-8 rounded-lg px-3 text-xs font-semibold transition-colors';
    if (this.suppliers.status() === filter) return `${base} bg-teal-700 text-white`;
    return `${base} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;
  }

  protected kpiSelected(filter: SupplierStatusFilter): boolean {
    return this.suppliers.status() === filter;
  }
}
