import { Component, input, output } from '@angular/core';
import { inventoryCopy } from '../../../../core/models/inventory/copy';
import { InventoryProductDetail } from '../../../../core/models/inventory/product-row';

@Component({
  selector: 'app-inventory-product-detail',
  standalone: false,
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class InventoryProductDetailPopup {
  readonly detail = input<InventoryProductDetail | null>(null);
  readonly closed = output<void>();
  readonly batches = output<string>();

  protected readonly copy = inventoryCopy;
}
