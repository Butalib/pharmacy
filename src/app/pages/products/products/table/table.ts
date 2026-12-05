import { Component, input, output } from '@angular/core';
import { productsCopy } from '../../../../core/models/products/copy';
import { ProductSortKey } from '../../../../core/models/products/filters';
import { ProductCatalogRow, TablePager } from '../../../../core/models/products/row';

@Component({
  selector: 'app-products-table',
  standalone: false,
  templateUrl: './table.html',
  styleUrl: './table.scss',
})
export class ProductsTable {
  readonly rows = input.required<readonly ProductCatalogRow[]>();
  readonly pager = input.required<TablePager>();
  readonly sortKey = input.required<ProductSortKey>();
  readonly sortAsc = input(true);
  readonly hasFilters = input(false);
  readonly canCreate = input(false);
  readonly canEdit = input(false);
  readonly showPurchasePrice = input(false);
  readonly sorted = output<ProductSortKey>();
  readonly details = output<string>();
  readonly edited = output<string>();
  readonly deleted = output<string>();
  readonly create = output<void>();
  readonly cleared = output<void>();
  readonly pageChange = output<number>();
  readonly prev = output<void>();
  readonly next = output<void>();
  protected readonly copy = productsCopy;

  protected sortIcon(key: ProductSortKey): 'arrowUp' | 'arrowDown' | 'arrowUpDown' {
    if (this.sortKey() !== key) return 'arrowUpDown';
    return this.sortAsc() ? 'arrowUp' : 'arrowDown';
  }

  protected sortClass(key: ProductSortKey): string {
    return this.sortKey() === key ? 'text-teal-800' : 'text-slate-600';
  }

  protected pageClass(page: number): string {
    const base = 'h-8 min-w-8 rounded-lg px-2 font-mono text-xs font-semibold tabular-nums transition-colors';
    if (page === this.pager().page) return `${base} bg-teal-700 text-white`;
    return `${base} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;
  }
}
