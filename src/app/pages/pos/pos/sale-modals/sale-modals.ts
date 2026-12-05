import { Component, input, output } from '@angular/core';
import { posCopy } from '../../../../core/models/pos/copy';
import { BatchDialog, CheckoutQuote, CompletedSale, quickCashAmounts } from '../../../../core/models/pos/sale';

@Component({
  selector: 'app-sale-modals',
  standalone: false,
  templateUrl: './sale-modals.html',
  styleUrl: './sale-modals.scss',
})
export class SaleModals {
  readonly batch = input<BatchDialog | null>(null);
  readonly clearOpen = input(false);
  readonly quote = input<CheckoutQuote | null>(null);
  readonly sale = input<CompletedSale | null>(null);
  readonly showReceipt = input(true);
  readonly closed = output<void>();
  readonly batchChosen = output<{ productId: string; batchId: string }>();
  readonly clearConfirmed = output<void>();
  readonly cashChange = output<string>();
  readonly exactCash = output<void>();
  readonly quickCash = output<number>();
  readonly submitted = output<void>();
  readonly printed = output<void>();
  readonly restarted = output<void>();
  readonly receiptToggled = output<void>();

  protected readonly copy = posCopy;
  protected readonly amounts = quickCashAmounts;

  protected typed(event: Event): string {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return '';
    return target.value;
  }

  protected submitSale(event: Event): void {
    event.preventDefault();
    this.submitted.emit();
  }

  protected choiceClass(disabled: boolean): string {
    const base = 'whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors';
    if (disabled) return `${base} bg-slate-100 text-slate-400 cursor-not-allowed`;
    return `${base} bg-teal-700 text-white hover:bg-teal-800 cursor-pointer`;
  }

  protected changeClass(enough: boolean): string {
    const tone = enough ? 'border-emerald-200 bg-emerald-50/70' : 'border-red-200 bg-red-50/70';
    return `flex items-center justify-between rounded-lg border px-4 py-3 ${tone}`;
  }

  protected changeValueClass(enough: boolean): string {
    const tone = enough ? 'text-emerald-800' : 'text-red-700';
    return `font-mono text-xl font-bold tabular-nums ${tone}`;
  }

  protected receiptClass(open: boolean): string {
    if (open) return 'block';
    return 'hidden md:block';
  }
}
