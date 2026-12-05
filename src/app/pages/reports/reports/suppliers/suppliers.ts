import { Component, computed, inject } from '@angular/core';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { PAGE_SIZE } from '../../../../core/models/reports/report';
import { ReportService } from '../../../../core/service/report.service';

@Component({
  selector: 'app-reports-suppliers',
  standalone: false,
  templateUrl: './suppliers.html',
  styleUrl: './suppliers.scss',
})
export class ReportsSuppliers {
  private readonly reports = inject(ReportService);
  protected readonly copy = reportsCopy;
  protected readonly data = this.reports.supplierReport;
  protected readonly range = this.reports.range;
  protected readonly selectedId = this.reports.selectedSupplierId;
  protected readonly page = this.reports.supplierPage;
  protected readonly money = (value: number) => this.reports.money(value);
  protected readonly count = (value: number) => String(value);
  protected readonly selected = computed(() => this.data().rows.find((row) => row.supplierId === this.selectedId()) ?? null);
  protected readonly outBars = computed(() =>
    this.data().charts.outstandingBySupplier.map((row) => ({
      label: row.nameAr || row.name,
      value: row.currentOutstanding,
    })),
  );
  protected readonly spendSlices = computed(() =>
    this.data().charts.spendingBySupplier.map((row) => ({
      label: row.nameAr || row.name,
      value: row.periodPurchases,
    })),
  );
  protected readonly spendTotal = computed(() =>
    this.spendSlices().reduce((sum, row) => sum + row.value, 0),
  );
  protected readonly statusSlices = computed(() => {
    const dist = this.data().charts.statusDist;
    return [
      { label: reportsCopy.supAccountPaid, value: dist.paid || 0, color: '#059669' },
      { label: reportsCopy.supAccountPartiallyPaid, value: dist.partially_paid || 0, color: '#d97706' },
      { label: reportsCopy.supAccountOutstanding, value: dist.outstanding || 0, color: '#dc2626' },
      { label: reportsCopy.supplierCreditLabel, value: dist.credit || 0, color: '#0284c7' },
    ];
  });
  protected readonly paged = computed(() => this.slice(this.data().rows, this.page()));

  open(id: string): void {
    this.reports.openSupplier(id);
  }

  clear(): void {
    this.reports.clearSupplier();
  }

  setPage(page: number): void {
    this.reports.setSupplierPage(page);
  }

  typeLabel(type: string): string {
    if (type === 'purchase') return this.copy.supTypePurchase;
    if (type === 'return') return this.copy.supTypeReturn;
    return this.copy.supTypePayment;
  }

  when(iso: string): string {
    return this.reports.whenLabel(iso);
  }

  private slice<T>(rows: readonly T[], page: number) {
    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const safe = Math.min(Math.max(1, page), totalPages);
    const start = (safe - 1) * PAGE_SIZE;
    return {
      items: rows.slice(start, start + PAGE_SIZE),
      page: safe,
      totalPages,
      total,
      startIdx: total === 0 ? 0 : start + 1,
      endIdx: Math.min(total, start + PAGE_SIZE),
    };
  }
}
