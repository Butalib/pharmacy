import { Component, input, output } from '@angular/core';
import { historyCopy } from '../../../../core/models/history/copy';
import { HistoryInvoiceDetail, HistoryReturnDialog } from '../../../../core/models/history/invoice';

@Component({
  selector: 'app-history-modals',
  standalone: false,
  templateUrl: './history-modals.html',
  styleUrl: './history-modals.scss',
})
export class HistoryModals {
  readonly detail = input<HistoryInvoiceDetail | null>(null);
  readonly returnDialog = input<HistoryReturnDialog | null>(null);
  readonly closed = output<void>();
  readonly printed = output<void>();
  readonly qtyChange = output<{ key: string; value: string; max: number }>();
  readonly reasonChange = output<string>();
  readonly confirmed = output<void>();

  protected readonly copy = historyCopy;

  protected typed(event: Event): string {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return '';
    return target.value;
  }

  protected qty(event: Event, key: string, max: number): void {
    this.qtyChange.emit({ key, value: this.typed(event), max });
  }

  protected reason(event: Event): void {
    this.reasonChange.emit(this.typed(event));
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.confirmed.emit();
  }
}
