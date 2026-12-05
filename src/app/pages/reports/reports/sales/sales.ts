import { Component, computed, inject } from '@angular/core';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { PAGE_SIZE, ReportBestProductSort, ReportSalesSort, ReportSalesSubTab } from '../../../../core/models/reports/report';
import { ReportService } from '../../../../core/service/report.service';

@Component({
  selector: 'app-reports-sales',
  standalone: false,
  templateUrl: './sales.html',
  styleUrl: './sales.scss',
})
export class ReportsSales {
  private readonly reports = inject(ReportService);
  protected readonly copy = reportsCopy;
  protected readonly data = this.reports.salesReport;
  protected readonly subTab = this.reports.salesSubTab;
  protected readonly sort = this.reports.salesSort;
  protected readonly bestSort = this.reports.bestProductSort;
  protected readonly page = this.reports.salesPage;
  protected readonly money = (value: number) => this.reports.money(value);
  protected readonly weekdayNames = [
    reportsCopy.weekdaySun,
    reportsCopy.weekdayMon,
    reportsCopy.weekdayTue,
    reportsCopy.weekdayWed,
    reportsCopy.weekdayThu,
    reportsCopy.weekdayFri,
    reportsCopy.weekdaySat,
  ];
  protected readonly weekdayChart = computed(() =>
    this.data().charts.salesByWeekday.map((row) => ({
      label: this.weekdayNames[row.dayIndex],
      total: row.total,
    })),
  );
  protected readonly topBars = computed(() =>
    this.data().charts.topProducts.map((row) => ({
      label: row.productNameAr || row.productName,
      value: row.netValue,
    })),
  );
  protected readonly catSlices = computed(() =>
    this.data().charts.byCategory.map((row) => ({
      label: row.labelAr || row.label,
      value: row.value,
    })),
  );
  protected readonly pagedTx = computed(() => this.slice(this.data().transactions, this.page()));
  protected readonly pagedBest = computed(() => this.slice(this.data().bestProducts, this.page()));
  protected readonly pagedReturns = computed(() => this.slice(this.data().returnsList, this.page()));

  setSub(value: ReportSalesSubTab): void {
    this.reports.setSalesSubTab(value);
  }

  setSort(value: string): void {
    this.reports.setSalesSort(value as ReportSalesSort);
  }

  setBestSort(value: string): void {
    this.reports.setBestProductSort(value as ReportBestProductSort);
  }

  setPage(page: number): void {
    this.reports.setSalesPage(page);
  }

  statusLabel(status: string): string {
    if (status === 'returned' || status === 'fully_returned') return this.copy.fullyReturned;
    if (status === 'partially_returned') return this.copy.partiallyReturned;
    return this.copy.completed;
  }

  statusTone(status: string): string {
    return status === 'completed' ? 'text-emerald-700' : 'text-amber-700';
  }

  when(iso: string): string {
    return this.reports.whenLabel(iso);
  }

  private slice<T>(rows: readonly T[], page: number): { items: readonly T[]; page: number; totalPages: number; total: number; startIdx: number; endIdx: number } {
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
