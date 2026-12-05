import { Component, input, output } from '@angular/core';
import { historyCopy } from '../../../../core/models/history/copy';
import { HistoryInvoiceRow } from '../../../../core/models/history/invoice';

@Component({
  selector: 'app-history-invoice-table',
  standalone: false,
  templateUrl: './invoice-table.html',
  styleUrl: './invoice-table.scss',
})
export class HistoryInvoiceTable {
  readonly rows = input.required<readonly HistoryInvoiceRow[]>();
  readonly details = output<string>();
  readonly returned = output<string>();
  readonly cleared = output<void>();

  protected readonly copy = historyCopy;
}
