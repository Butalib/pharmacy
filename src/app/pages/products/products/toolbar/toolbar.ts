import { Component, input, output } from '@angular/core';
import { Category } from '../../../../core/models/categories/category';
import { productsCopy } from '../../../../core/models/products/copy';
import { ProductFilterPatch, ProductFilters } from '../../../../core/models/products/filters';

@Component({
  selector: 'app-products-toolbar',
  standalone: false,
  templateUrl: './toolbar.html',
  styleUrl: './toolbar.scss',
})
export class ProductsToolbar {
  readonly filters = input.required<ProductFilters>();
  readonly activeCount = input(0);
  readonly categories = input.required<readonly Category[]>();
  readonly manufacturers = input.required<readonly string[]>();
  readonly dosageForms = input.required<readonly string[]>();
  readonly strengths = input.required<readonly string[]>();
  readonly filterChange = output<ProductFilterPatch>();
  readonly cleared = output<void>();
  protected readonly copy = productsCopy;

  patch(patch: ProductFilterPatch): void {
    this.filterChange.emit(patch);
  }
}
