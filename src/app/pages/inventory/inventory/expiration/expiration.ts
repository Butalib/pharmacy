import { Component, input, output } from '@angular/core';
import { expBucketChoices, inventoryCopy } from '../../../../core/models/inventory/copy';
import { ExpirationRow, ExpirationThresholds } from '../../../../core/models/inventory/expiration';
import { InventoryExpBucket } from '../../../../core/models/inventory/filters';

@Component({
  selector: 'app-inventory-expiration',
  standalone: false,
  templateUrl: './expiration.html',
  styleUrl: './expiration.scss',
})
export class InventoryExpiration {
  readonly bucket = input<InventoryExpBucket>('all');
  readonly sortAsc = input(true);
  readonly thresholds = input.required<ExpirationThresholds>();
  readonly rows = input.required<readonly ExpirationRow[]>();
  readonly bucketChange = output<InventoryExpBucket>();
  readonly sortToggle = output<void>();
  readonly exportCsv = output<void>();
  readonly thresholdsChange = output<Partial<ExpirationThresholds>>();
  readonly openBatches = output<string>();

  protected readonly copy = inventoryCopy;
  protected readonly buckets = expBucketChoices;

  protected chipClass(id: InventoryExpBucket): string {
    const base = 'cursor-pointer rounded-md px-2.5 py-1.5 text-xs transition-colors';
    if (this.bucket() === id) return `${base} bg-teal-700 font-semibold text-white shadow-xs`;
    return `${base} font-medium text-slate-600 hover:bg-white hover:text-slate-900`;
  }

  protected save(event: Event): void {
    event.preventDefault();
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const data = new FormData(form);
    this.thresholdsChange.emit({
      d30: Number(data.get('d30') || 30),
      d60: Number(data.get('d60') || 60),
      d90: Number(data.get('d90') || 90),
    });
  }
}
