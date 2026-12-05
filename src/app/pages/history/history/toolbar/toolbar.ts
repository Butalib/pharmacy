import { Component, input, output } from '@angular/core';
import { historyCopy } from '../../../../core/models/history/copy';
import { HistoryDatePreset, HistoryFilterPatch, HistoryFilters } from '../../../../core/models/history/invoice';

@Component({
  selector: 'app-history-toolbar',
  standalone: false,
  templateUrl: './toolbar.html',
  styleUrl: './toolbar.scss',
})
export class HistoryToolbar {
  readonly filters = input.required<HistoryFilters>();
  readonly preset = input.required<HistoryDatePreset>();
  readonly back = output<void>();
  readonly filterChange = output<HistoryFilterPatch>();
  readonly today = output<void>();
  readonly last7 = output<void>();
  readonly allDates = output<void>();

  protected readonly copy = historyCopy;

  protected typed(event: Event): string {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return '';
    return target.value;
  }

  protected search(event: Event): void {
    this.filterChange.emit({ query: this.typed(event) });
  }

  protected from(event: Event): void {
    this.filterChange.emit({ dateFrom: this.typed(event) });
  }

  protected to(event: Event): void {
    this.filterChange.emit({ dateTo: this.typed(event) });
  }

  protected presetClass(active: boolean): string {
    const base = 'cursor-pointer rounded-md px-2.5 py-1 text-xs transition-colors';
    if (active) return `${base} bg-teal-700 font-semibold text-white shadow-xs`;
    return `${base} font-medium text-slate-600 hover:bg-white hover:text-slate-900`;
  }
}
