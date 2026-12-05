import { Component, input, output } from '@angular/core';
import { batchStatusChoices, inventoryCopy } from '../../../../core/models/inventory/copy';
import {
  BatchStatusFilter,
  InventoryBatchProductOption,
  InventoryBatchRow,
  InventoryBatchSummary,
} from '../../../../core/models/inventory/batch-row';

@Component({
  selector: 'app-inventory-batches',
  standalone: false,
  templateUrl: './batches.html',
  styleUrl: './batches.scss',
})
export class InventoryBatches {
  readonly products = input.required<readonly InventoryBatchProductOption[]>();
  readonly summary = input<InventoryBatchSummary | null>(null);
  readonly rows = input.required<readonly InventoryBatchRow[]>();
  readonly status = input<BatchStatusFilter>('all');
  readonly showCosts = input(true);
  readonly productChange = output<string>();
  readonly statusChange = output<BatchStatusFilter>();

  protected readonly copy = inventoryCopy;
  protected readonly statuses = batchStatusChoices;

  protected typed(event: Event): string {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return '';
    return target.value;
  }

  protected chipClass(id: BatchStatusFilter): string {
    const base = 'cursor-pointer rounded-md px-2.5 py-1 text-xs transition-colors';
    if (this.status() === id) return `${base} bg-teal-700 font-semibold text-white shadow-xs`;
    return `${base} font-medium text-slate-600 hover:bg-white hover:text-slate-900`;
  }
}
