import { Component, input, output } from '@angular/core';
import { inventoryCopy } from '../../../../core/models/inventory/copy';
import { StockCountItem, StockCountRow, StockCountSession } from '../../../../core/models/inventory/stock-count';

@Component({
  selector: 'app-inventory-counts',
  standalone: false,
  templateUrl: './counts.html',
  styleUrl: './counts.scss',
})
export class InventoryCounts {
  readonly rows = input.required<readonly StockCountRow[]>();
  readonly active = input<StockCountSession | null>(null);
  readonly create = output<void>();
  readonly open = output<string>();
  readonly closed = output<void>();

  protected readonly copy = inventoryCopy;

  protected items(session: StockCountSession): readonly StockCountItem[] {
    return session.items;
  }
}
