import { Component, input, output } from '@angular/core';
import { countScopeChoices, inventoryCopy } from '../../../../core/models/inventory/copy';
import { InventoryFilterOption } from '../../../../core/models/inventory/filters';
import { StockCountCreateDraft, StockCountScope } from '../../../../core/models/inventory/stock-count';

@Component({
  selector: 'app-inventory-count-create',
  standalone: false,
  templateUrl: './count-create.html',
  styleUrl: './count-create.scss',
})
export class InventoryCountCreate {
  readonly open = input(false);
  readonly draft = input.required<StockCountCreateDraft>();
  readonly categories = input.required<readonly InventoryFilterOption[]>();
  readonly closed = output<void>();
  readonly draftChange = output<Partial<StockCountCreateDraft>>();
  readonly submitted = output<void>();

  protected readonly copy = inventoryCopy;
  protected readonly scopes = countScopeChoices;

  protected typed(event: Event): string {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLSelectElement) && !(target instanceof HTMLTextAreaElement)) {
      return '';
    }
    return target.value;
  }

  protected setScope(event: Event): void {
    this.draftChange.emit({ scope: this.typed(event) as StockCountScope });
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.submitted.emit();
  }
}
