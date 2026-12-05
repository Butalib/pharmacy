import { Component, input, output } from '@angular/core';
import {
  expFilterChoices,
  inventoryCopy,
  stockFilterChoices,
} from '../../../../core/models/inventory/copy';
import {
  InventoryExpFilter,
  InventoryFilterOption,
  InventoryFilterPatch,
  InventoryFilters,
  InventoryStockFilter,
} from '../../../../core/models/inventory/filters';
import { InventoryProductRow } from '../../../../core/models/inventory/product-row';

@Component({
  selector: 'app-inventory-products',
  standalone: false,
  templateUrl: './products.html',
  styleUrl: './products.scss',
})
export class InventoryProducts {
  readonly filters = input.required<InventoryFilters>();
  readonly rows = input.required<readonly InventoryProductRow[]>();
  readonly categories = input.required<readonly InventoryFilterOption[]>();
  readonly manufacturers = input.required<readonly InventoryFilterOption[]>();
  readonly activeCount = input(0);
  readonly filterChange = output<InventoryFilterPatch>();
  readonly cleared = output<void>();
  readonly details = output<string>();
  readonly batches = output<string>();

  protected readonly copy = inventoryCopy;
  protected readonly stockChoices = stockFilterChoices;
  protected readonly expChoices = expFilterChoices;

  protected typed(event: Event): string {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLSelectElement)) return '';
    return target.value;
  }

  protected search(event: Event): void {
    this.filterChange.emit({ search: this.typed(event) });
  }

  protected stock(event: Event): void {
    this.filterChange.emit({ stock: this.typed(event) as InventoryStockFilter });
  }

  protected exp(event: Event): void {
    this.filterChange.emit({ exp: this.typed(event) as InventoryExpFilter });
  }

  protected category(event: Event): void {
    this.filterChange.emit({ category: this.typed(event) });
  }

  protected manufacturer(event: Event): void {
    this.filterChange.emit({ manufacturer: this.typed(event) });
  }

  protected qtyMin(event: Event): void {
    this.filterChange.emit({ qtyMin: this.typed(event) });
  }

  protected qtyMax(event: Event): void {
    this.filterChange.emit({ qtyMax: this.typed(event) });
  }

  protected expFrom(event: Event): void {
    this.filterChange.emit({ expFrom: this.typed(event) });
  }

  protected expTo(event: Event): void {
    this.filterChange.emit({ expTo: this.typed(event) });
  }

  protected sellableHint(row: InventoryProductRow): boolean {
    return row.sellableQty !== row.totalQty;
  }

  protected clearVisible(): boolean {
    return this.activeCount() > 0;
  }
}
