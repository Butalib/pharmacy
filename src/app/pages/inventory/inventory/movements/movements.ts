import { Component, input, output } from '@angular/core';
import { inventoryCopy, movementTypeChoices } from '../../../../core/models/inventory/copy';
import { InventoryFilterOption } from '../../../../core/models/inventory/filters';
import {
  MovementDetail,
  MovementFilterPatch,
  MovementFilters,
  MovementRow,
} from '../../../../core/models/inventory/movement';

@Component({
  selector: 'app-inventory-movements',
  standalone: false,
  templateUrl: './movements.html',
  styleUrl: './movements.scss',
})
export class InventoryMovements {
  readonly filters = input.required<MovementFilters>();
  readonly rows = input.required<readonly MovementRow[]>();
  readonly products = input.required<readonly InventoryFilterOption[]>();
  readonly employees = input.required<readonly InventoryFilterOption[]>();
  readonly detail = input<MovementDetail | null>(null);
  readonly filterChange = output<MovementFilterPatch>();
  readonly cleared = output<void>();
  readonly opened = output<string>();
  readonly closed = output<void>();

  protected readonly copy = inventoryCopy;
  protected readonly types = movementTypeChoices;

  protected typed(event: Event): string {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLSelectElement)) return '';
    return target.value;
  }
}
