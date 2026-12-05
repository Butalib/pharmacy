import { Component, computed, inject } from '@angular/core';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { PAGE_SIZE, ReportProfitSort } from '../../../../core/models/reports/report';
import { ReportService } from '../../../../core/service/report.service';

@Component({
  selector: 'app-reports-profits',
  standalone: false,
  templateUrl: './profits.html',
  styleUrl: './profits.scss',
})
export class ReportsProfits {
  private readonly reports = inject(ReportService);
  protected readonly copy = reportsCopy;
  protected readonly data = this.reports.profitReport;
  protected readonly sort = this.reports.profitSort;
  protected readonly page = this.reports.profitPage;
  protected readonly money = (value: number) => this.reports.money(value);
  protected readonly catBars = computed(() =>
    this.data().charts.byCategory.map((row) => ({
      label: row.labelAr || row.label,
      profit: Math.max(0, row.profit || 0),
    })),
  );
  protected readonly topBars = computed(() =>
    this.data().charts.topProfitable.map((row) => ({
      label: row.productNameAr || row.productName,
      value: Math.max(0, row.grossProfit),
    })),
  );
  protected readonly paged = computed(() => {
    const rows = this.data().products;
    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const safe = Math.min(Math.max(1, this.page()), totalPages);
    const start = (safe - 1) * PAGE_SIZE;
    return {
      items: rows.slice(start, start + PAGE_SIZE),
      page: safe,
      totalPages,
      total,
      startIdx: total === 0 ? 0 : start + 1,
      endIdx: Math.min(total, start + PAGE_SIZE),
    };
  });

  setSort(value: string): void {
    this.reports.setProfitSort(value as ReportProfitSort);
  }

  setPage(page: number): void {
    this.reports.setProfitPage(page);
  }
}
