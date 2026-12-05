import { Component, input, output } from '@angular/core';
import { ReportComparisonDelta } from '../../../../core/models/reports/range';
import { ReportTabId } from '../../../../core/models/reports/tabs';
import { reportsCopy } from '../../../../core/models/reports/copy';

@Component({
  selector: 'app-reports-kpi',
  standalone: false,
  templateUrl: './kpi.html',
  styleUrl: './kpi.scss',
})
export class ReportsKpi {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly subtitle = input('');
  readonly delta = input<ReportComparisonDelta | null>(null);
  readonly valueTone = input('text-slate-900');
  readonly targetTab = input<ReportTabId | null>(null);
  readonly opened = output<ReportTabId>();
  protected readonly copy = reportsCopy;

  openTarget(): void {
    const tab = this.targetTab();
    if (tab) this.opened.emit(tab);
  }
}
