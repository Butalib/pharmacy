import { Component, input } from '@angular/core';
import { purchasesCopy } from '../../../../core/models/purchases/copy';

@Component({
  selector: 'app-purchases-sub-nav',
  standalone: false,
  templateUrl: './sub-nav.html',
})
export class PurchasesSubNav {
  readonly active = input.required<'invoices' | 'returns'>();
  protected readonly copy = purchasesCopy;
}
