import { Component, input, output } from '@angular/core';
import { adjustmentReasonChoices, inventoryCopy } from '../../../../core/models/inventory/copy';
import {
  AdjustmentForm,
  AdjustmentFormPatch,
  AdjustmentPreview,
  AdjustmentReason,
  AdjustmentRow,
  AdjustmentType,
} from '../../../../core/models/inventory/adjustment';
import { InventoryFilterOption } from '../../../../core/models/inventory/filters';

@Component({
  selector: 'app-inventory-adjustments',
  standalone: false,
  templateUrl: './adjustments.html',
  styleUrl: './adjustments.scss',
})
export class InventoryAdjustments {
  readonly form = input.required<AdjustmentForm>();
  readonly preview = input.required<AdjustmentPreview>();
  readonly products = input.required<readonly InventoryFilterOption[]>();
  readonly batches = input.required<readonly InventoryFilterOption[]>();
  readonly rows = input.required<readonly AdjustmentRow[]>();
  readonly formChange = output<AdjustmentFormPatch>();
  readonly submitted = output<void>();
  readonly approved = output<string>();

  protected readonly copy = inventoryCopy;
  protected readonly reasons = adjustmentReasonChoices;

  protected typed(event: Event): string {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLSelectElement) && !(target instanceof HTMLTextAreaElement)) {
      return '';
    }
    return target.value;
  }

  protected setType(event: Event): void {
    this.formChange.emit({ type: this.typed(event) as AdjustmentType });
  }

  protected setReason(event: Event): void {
    this.formChange.emit({ reason: this.typed(event) as AdjustmentReason });
  }

  protected canSubmit(): boolean {
    return this.preview().valid && !this.preview().negative;
  }
}
