import { Component, inject, output } from '@angular/core';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { ReportTabId } from '../../../../core/models/reports/tabs';
import { ReportService } from '../../../../core/service/report.service';

@Component({
  selector: 'app-reports-overview',
  standalone: false,
  templateUrl: './overview.html',
  styleUrl: './overview.scss',
})
export class ReportsOverview {
  private readonly reports = inject(ReportService);
  readonly opened = output<ReportTabId>();
  protected readonly copy = reportsCopy;
  protected readonly data = this.reports.overviewReport;
  protected readonly range = this.reports.range;
  protected readonly money = (value: number) => this.reports.money(value);
}
