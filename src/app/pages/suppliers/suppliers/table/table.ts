import { Component, input, output } from '@angular/core';
import { suppliersCopy } from '../../../../core/models/suppliers/copy';
import { SupplierPager, SupplierRow, SupplierStatus } from '../../../../core/models/suppliers/supplier';

@Component({
  selector: 'app-suppliers-table',
  standalone: false,
  templateUrl: './table.html',
  styleUrl: './table.scss',
})
export class SuppliersTable {
  readonly rows = input.required<readonly SupplierRow[]>();
  readonly pager = input.required<SupplierPager>();
  readonly hasSearch = input(false);
  readonly canCreate = input(false);
  readonly canEdit = input(false);
  readonly details = output<string>();
  readonly edited = output<string>();
  readonly deleted = output<string>();
  readonly create = output<void>();
  readonly cleared = output<void>();
  readonly pageChange = output<number>();
  readonly prev = output<void>();
  readonly next = output<void>();
  protected readonly copy = suppliersCopy;

  protected pageClass(page: number): string {
    const base = 'h-8 min-w-8 rounded-lg px-2 font-mono text-xs font-semibold tabular-nums transition-colors';
    if (page === this.pager().page) return `${base} bg-teal-700 text-white`;
    return `${base} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;
  }

  protected statusLabel(status: SupplierStatus): string {
    return status === 'active' ? this.copy.statusActive : this.copy.statusInactive;
  }

  protected statusClass(status: SupplierStatus): string {
    if (status === 'active') return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    return 'bg-slate-100 text-slate-600 ring-slate-200';
  }
}
