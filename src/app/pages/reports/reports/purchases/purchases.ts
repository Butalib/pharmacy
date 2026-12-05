import { Component, computed, inject } from '@angular/core';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { PAGE_SIZE, ReportPurchaseSubTab } from '../../../../core/models/reports/report';
import { ReportService } from '../../../../core/service/report.service';

@Component({
  selector: 'app-reports-purchases',
  standalone: false,
  templateUrl: './purchases.html',
  styleUrl: './purchases.scss',
})
export class ReportsPurchases {
  private readonly reports = inject(ReportService);
  protected readonly copy = reportsCopy;
  protected readonly data = this.reports.purchaseReport;
  protected readonly subTab = this.reports.purchaseSubTab;
  protected readonly page = this.reports.purchasePage;
  protected readonly money = (value: number) => this.reports.money(value);
  protected readonly supplierBars = computed(() =>
    this.data().charts.bySupplier.map((row) => ({
      label: row.supplierNameAr || row.supplierName,
      value: row.totalPurchases,
    })),
  );
  protected readonly catSlices = computed(() =>
    this.data().charts.byCategory.map((row) => ({
      label: row.labelAr || row.label,
      value: row.value,
    })),
  );
  protected readonly pagedInvoices = computed(() => this.slice(this.data().invoices, this.page()));
  protected readonly pagedSuppliers = computed(() => this.slice(this.data().supplierAnalysis, this.page()));

  setSub(value: ReportPurchaseSubTab): void {
    this.reports.setPurchaseSubTab(value);
  }

  setPage(page: number): void {
    this.reports.setPurchasePage(page);
  }

  payLabel(status: string): string {
    if (status === 'paid') return this.copy.paymentPaid;
    if (status === 'partially_paid') return this.copy.paymentPartial;
    return this.copy.paymentUnpaid;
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
