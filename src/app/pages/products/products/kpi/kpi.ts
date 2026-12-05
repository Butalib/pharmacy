import { Component, input } from '@angular/core';
import { ProductKpiCard } from '../../../../core/models/products/row';

@Component({
  selector: 'app-products-kpi',
  standalone: false,
  templateUrl: './kpi.html',
  styleUrl: './kpi.scss',
})
export class ProductsKpi {
  readonly cards = input.required<readonly ProductKpiCard[]>();
}
