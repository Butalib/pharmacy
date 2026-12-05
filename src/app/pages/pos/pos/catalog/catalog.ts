import { Component, effect, input, output } from '@angular/core';
import { catalogFilters, posCopy } from '../../../../core/models/pos/copy';
import { CatalogFilter, CatalogRow } from '../../../../core/models/pos/product';

@Component({
  selector: 'app-catalog',
  standalone: false,
  templateUrl: './catalog.html',
  styleUrl: './catalog.scss',
})
export class Catalog {
  readonly rows = input.required<readonly CatalogRow[]>();
  readonly query = input('');
  readonly searching = input(false);
  readonly filter = input<CatalogFilter>('all');
  readonly count = input(0);
  readonly highlighted = input(0);
  readonly queryChange = output<string>();
  readonly cleared = output<void>();
  readonly filterChange = output<CatalogFilter>();
  readonly reset = output<void>();
  readonly picked = output<string>();
  readonly submitted = output<void>();

  protected readonly copy = posCopy;
  protected readonly filters = catalogFilters;

  constructor() {
    effect(() => {
      const index = this.highlighted();
      queueMicrotask(() => this.scrollTo(index));
    });
  }

  protected typed(event: Event): string {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return '';
    return target.value;
  }

  protected keepButton(event: Event): void {
    event.stopPropagation();
  }

  protected submit(event: Event): void {
    if (!(event instanceof KeyboardEvent) || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    this.submitted.emit();
  }

  protected filterClass(id: CatalogFilter): string {
    const base = 'shrink-0 cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs transition-colors';
    if (this.filter() === id) return `${base} bg-teal-700 font-semibold text-white shadow-xs`;
    return `${base} font-medium text-slate-600 hover:bg-white hover:text-slate-900`;
  }

  protected rowClass(row: CatalogRow): string {
    if (row.disabled) return 'transition-colors bg-slate-50/70 text-slate-400 cursor-not-allowed';
    if (row.highlighted) return 'transition-colors bg-teal-50/70 hover:bg-teal-50 cursor-pointer';
    return 'transition-colors hover:bg-slate-50 cursor-pointer';
  }

  protected addClass(disabled: boolean): string {
    const base = 'inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors';
    if (disabled) return `${base} bg-slate-100 text-slate-400 cursor-not-allowed`;
    return `${base} bg-teal-700 text-white hover:bg-teal-800 cursor-pointer`;
  }

  protected stockClass(tone: CatalogRow['stockTone']): string {
    if (tone === 'warn') return 'font-mono font-semibold tabular-nums text-amber-700';
    if (tone === 'ok') return 'font-mono font-semibold tabular-nums text-emerald-700';
    return 'font-mono font-semibold tabular-nums text-red-700';
  }

  private scrollTo(index: number): void {
    document.querySelector(`[data-catalog-row="${index}"]`)?.scrollIntoView({ block: 'nearest' });
  }
}
