import { Component, inject } from '@angular/core';
import { PurchaseReturnStatusFilter } from '../../../core/models/purchases/return';
import { purchasesCopy } from '../../../core/models/purchases/copy';
import { PurchaseReturnService } from '../../../core/service/purchase-return.service';

@Component({
  selector: 'app-purchase-returns',
  standalone: false,
  templateUrl: './purchase-returns.html',
  styleUrl: './purchase-returns.scss',
})
export class PurchaseReturns {
  protected readonly returns = inject(PurchaseReturnService);
  protected readonly copy = purchasesCopy;

  setSearch(value: string): void {
    this.returns.setSearch(value);
  }

  setSupplier(value: string): void {
    this.returns.setSupplier(value);
  }

  setStatus(value: string): void {
    const status: PurchaseReturnStatusFilter =
      value === 'draft' || value === 'completed' ? value : 'all';
    this.returns.setStatus(status);
  }

  setDateFrom(value: string): void {
    this.returns.setDateFrom(value);
  }

  setDateTo(value: string): void {
    this.returns.setDateTo(value);
  }

  clearFilters(): void {
    this.returns.clearFilters();
  }

  setPage(page: number): void {
    this.returns.setPage(page);
  }

  prevPage(): void {
    this.returns.prevPage();
  }

  nextPage(): void {
    this.returns.nextPage();
  }

  protected pageClass(page: number): string {
    const base = 'h-8 min-w-8 rounded-lg px-2 font-mono text-xs font-semibold tabular-nums transition-colors';
    if (page === this.returns.pager().page) return `${base} bg-teal-700 text-white`;
    return `${base} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;
  }

  protected statusLabel(status: 'draft' | 'completed'): string {
    return status === 'draft' ? this.copy.retStatusDraft : this.copy.retStatusCompleted;
  }

  protected statusClass(status: 'draft' | 'completed'): string {
    if (status === 'draft') return 'bg-slate-100 text-slate-600 ring-slate-200';
    return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  }
}
