import { Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { purchasesCopy } from '../../../core/models/purchases/copy';

@Component({
  selector: 'app-purchases-shell',
  standalone: false,
  templateUrl: './purchases-shell.html',
  styleUrl: './purchases-shell.scss',
})
export class PurchasesShell {
  private readonly router = inject(Router);
  protected readonly copy = purchasesCopy;
  protected exportNotice = false;
  protected createNotice = false;

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.url),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly isReturns = computed(() => this.url().includes('/purchases/returns'));

  protected readonly tab = computed(() => (this.isReturns() ? 'returns' : 'invoices'));

  openCreateInvoice(): void {
    void this.router.navigateByUrl('/purchases/new');
  }

  openReturns(): void {
    void this.router.navigateByUrl('/purchases/returns');
  }

  showExportStub(): void {
    this.exportNotice = true;
    window.setTimeout(() => {
      this.exportNotice = false;
    }, 2500);
  }

  showCreateReturnStub(): void {
    this.createNotice = true;
    window.setTimeout(() => {
      this.createNotice = false;
    }, 2500);
  }
}
