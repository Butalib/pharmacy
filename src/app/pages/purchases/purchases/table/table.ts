import { Component, input, output } from '@angular/core';
import { purchasesCopy } from '../../../../core/models/purchases/copy';
import { PurchaseSortKey } from '../../../../core/models/purchases/filters';
import {
  PurchaseInvoiceStatus,
  PurchasePager,
  PurchasePaymentStatus,
  PurchaseRow,
} from '../../../../core/models/purchases/invoice';

@Component({
  selector: 'app-purchases-table',
  standalone: false,
  templateUrl: './table.html',
  styleUrl: './table.scss',
})
export class PurchasesTable {
  readonly rows = input.required<readonly PurchaseRow[]>();
  readonly pager = input.required<PurchasePager>();
  readonly hasSearch = input(false);
  readonly sortKey = input<PurchaseSortKey>('purchaseDate');
  readonly sortAsc = input(false);
  readonly details = output<string>();
  readonly edited = output<string>();
  readonly deleted = output<string>();
  readonly create = output<void>();
  readonly cleared = output<void>();
  readonly pageChange = output<number>();
  readonly prev = output<void>();
  readonly next = output<void>();
  readonly sorted = output<PurchaseSortKey>();
  protected readonly copy = purchasesCopy;

  protected pageClass(page: number): string {
    const base = 'h-8 min-w-8 rounded-lg px-2 font-mono text-xs font-semibold tabular-nums transition-colors';
    if (page === this.pager().page) return `${base} bg-teal-700 text-white`;
    return `${base} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;
  }

  protected statusLabel(status: PurchaseInvoiceStatus): string {
    return status === 'draft' ? this.copy.statusDraft : this.copy.statusConfirmed;
  }

  protected statusClass(status: PurchaseInvoiceStatus): string {
    if (status === 'draft') return 'bg-amber-50 text-amber-700 ring-amber-200';
    return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  }

  protected paymentLabel(status: PurchasePaymentStatus): string {
    if (status === 'paid') return this.copy.paymentPaid;
    if (status === 'partially_paid') return this.copy.paymentPartial;
    return this.copy.paymentUnpaid;
  }

  protected paymentClass(status: PurchasePaymentStatus): string {
    if (status === 'paid') return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    if (status === 'partially_paid') return 'bg-amber-50 text-amber-700 ring-amber-200';
    return 'bg-rose-50 text-rose-700 ring-rose-200';
  }

  protected canMutate(status: PurchaseInvoiceStatus): boolean {
    return status === 'draft';
  }

  protected sortClass(key: PurchaseSortKey): string {
    return this.sortKey() === key ? 'text-teal-800' : 'text-slate-600';
  }
}
