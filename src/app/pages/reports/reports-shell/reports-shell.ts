import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { reportsCopy } from '../../../core/models/reports/copy';
import { ReportDatePreset, ReportGrouping } from '../../../core/models/reports/range';
import { REPORT_GROUPING_TABS, REPORT_TABS, ReportTabId, isReportTabId } from '../../../core/models/reports/tabs';
import { AuthService } from '../../../core/service/auth.service';
import { ReportExportService } from '../../../core/service/report-export.service';
import { ReportService } from '../../../core/service/report.service';

@Component({
  selector: 'app-reports-shell',
  standalone: false,
  templateUrl: './reports-shell.html',
  styleUrl: './reports-shell.scss',
})
export class ReportsShell {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly reports = inject(ReportService);
  protected readonly exports = inject(ReportExportService);
  protected readonly copy = reportsCopy;
  protected readonly tabs = REPORT_TABS;
  protected readonly groupingTabs = REPORT_GROUPING_TABS;
  protected tab: ReportTabId = 'overview';

  protected readonly range = this.reports.range;
  protected readonly grouping = this.reports.grouping;
  protected readonly lastExport = this.exports.lastExport;
  protected readonly money = (value: number) => this.reports.money(value);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const tab = params.get('tab') ?? 'overview';
      if (!isReportTabId(tab)) {
        void this.router.navigateByUrl('/reports/overview', { replaceUrl: true });
        return;
      }
      this.tab = tab;
    });
  }

  protected isOwner(): boolean {
    return this.auth.isOwner();
  }

  protected showGrouping(): boolean {
    return this.groupingTabs.includes(this.tab);
  }

  openTab(tab: ReportTabId): void {
    void this.router.navigateByUrl(`/reports/${tab}`);
  }

  setPreset(value: string): void {
    this.reports.setPreset(value as ReportDatePreset);
  }

  setFrom(value: string): void {
    this.reports.setCustomFrom(value);
  }

  setTo(value: string): void {
    this.reports.setCustomTo(value);
  }

  setGrouping(value: string): void {
    this.reports.setGrouping(value as ReportGrouping);
  }

  openExport(): void {
    this.exports.openExport();
  }

  openPrint(): void {
    this.exports.openPrint();
  }
}
