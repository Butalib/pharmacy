import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { HistoryFilterPatch } from '../../../core/models/history/invoice';
import { HistoryService } from '../../../core/service/history.service';

@Component({
  selector: 'app-history',
  standalone: false,
  templateUrl: './history.html',
  styleUrl: './history.scss',
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class History {
  private readonly router = inject(Router);
  protected readonly history = inject(HistoryService);

  protected onEscape(): void {
    if (this.history.modalOpen()) this.history.closeModal();
  }

  backToPos(): void {
    void this.router.navigateByUrl('/pos');
  }

  patchFilter(patch: HistoryFilterPatch): void {
    this.history.patchFilter(patch);
  }

  setToday(): void {
    this.history.setToday();
  }

  setLast7(): void {
    this.history.setLast7();
  }

  setAllDates(): void {
    this.history.setAllDates();
  }

  clearFilters(): void {
    this.history.clearFilters();
  }

  openDetail(invoiceNumber: string): void {
    this.history.openDetail(invoiceNumber);
  }

  openReturn(invoiceNumber: string): void {
    this.history.openReturn(invoiceNumber);
  }

  closeModal(): void {
    this.history.closeModal();
  }

  printReceipt(): void {
    window.print();
  }

  setReturnQty(event: { key: string; value: string; max: number }): void {
    this.history.setReturnQty(event.key, event.value, event.max);
  }

  setReturnReason(value: string): void {
    this.history.setReturnReason(value);
  }

  confirmReturn(): void {
    this.history.confirmReturn();
  }
}
