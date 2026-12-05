import { Component, input, output } from '@angular/core';
import { CartLineView, CartSummary } from '../../../../core/models/pos/cart-line';
import { posCopy } from '../../../../core/models/pos/copy';

@Component({
  selector: 'app-cart',
  standalone: false,
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  readonly lines = input.required<readonly CartLineView[]>();
  readonly summary = input.required<CartSummary>();
  readonly clearRequested = output<void>();
  readonly removed = output<string>();
  readonly increased = output<string>();
  readonly decreased = output<string>();
  readonly quantityChange = output<{ id: string; value: string }>();
  readonly discountChange = output<{ id: string; value: string }>();
  readonly invoiceDiscountChange = output<string>();
  readonly checkout = output<void>();

  protected readonly copy = posCopy;

  protected typed(event: Event): string {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return '';
    return target.value;
  }

  protected discountClass(error: string): string {
    const base = 'h-7 w-14 rounded-md border bg-white px-1.5 text-end font-mono text-xs tabular-nums focus:outline-none';
    if (error) return `${base} border-red-500 text-red-700`;
    return `${base} border-slate-200 text-slate-900 focus:border-teal-700`;
  }

  protected invoiceClass(error: string): string {
    const base = 'h-7 w-16 rounded-md border bg-white px-2 text-end font-mono text-xs tabular-nums focus:outline-none disabled:bg-slate-100';
    if (error) return `${base} border-red-500 text-red-700`;
    return `${base} border-slate-300 text-slate-900 focus:border-teal-700`;
  }
}
