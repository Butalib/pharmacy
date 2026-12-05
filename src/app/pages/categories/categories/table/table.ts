import { Component, input, output } from '@angular/core';
import { categoriesCopy } from '../../../../core/models/categories/copy';
import { CategoryPager, CategoryRow } from '../../../../core/models/categories/category';

@Component({
  selector: 'app-categories-table',
  standalone: false,
  templateUrl: './table.html',
  styleUrl: './table.scss',
})
export class CategoriesTable {
  readonly rows = input.required<readonly CategoryRow[]>();
  readonly pager = input.required<CategoryPager>();
  readonly hasSearch = input(false);
  readonly details = output<string>();
  readonly edited = output<string>();
  readonly deleted = output<string>();
  readonly create = output<void>();
  readonly cleared = output<void>();
  readonly pageChange = output<number>();
  readonly prev = output<void>();
  readonly next = output<void>();
  protected readonly copy = categoriesCopy;

  protected pageClass(page: number): string {
    const base = 'h-8 min-w-8 rounded-lg px-2 font-mono text-xs font-semibold tabular-nums transition-colors';
    if (page === this.pager().page) return `${base} bg-teal-700 text-white`;
    return `${base} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;
  }
}
