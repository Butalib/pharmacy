import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ReportChartRow, ReportChartSeries } from '../../../../core/models/reports/report';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { ChartSlice, HorizontalBarRow, ReportsCharts } from '../../../../core/service/reports-charts';

export type ReportsChartKind = 'line' | 'bar' | 'donut' | 'hbar';

@Component({
  selector: 'app-reports-chart',
  standalone: false,
  templateUrl: './chart.html',
  styleUrl: './chart.scss',
})
export class ReportsChart {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly charts = new ReportsCharts();
  readonly kind = input<ReportsChartKind>('line');
  readonly data = input<readonly ReportChartRow[]>([]);
  readonly series = input<readonly ReportChartSeries[]>([]);
  readonly slices = input<readonly ChartSlice[]>([]);
  readonly rows = input<readonly HorizontalBarRow[]>([]);
  readonly emptyLabel = input<string>(reportsCopy.noDataForPeriod);
  readonly centerLabel = input('');
  readonly centerValue = input('');
  readonly color = input('#0f766e');
  readonly formatValue = input<(value: number) => string>((value) => String(value));

  protected readonly markup = computed(() => this.sanitizer.bypassSecurityTrustHtml(this.html()));

  private html(): string {
    const kind = this.kind();
    if (kind === 'line') return this.charts.lineSvg(this.data(), this.series(), this.emptyLabel(), this.formatValue());
    if (kind === 'bar') return this.charts.barSvg(this.data(), this.series(), this.emptyLabel(), this.formatValue());
    if (kind === 'donut') {
      return this.charts.donutSvg(this.slices(), this.centerLabel(), this.centerValue(), this.emptyLabel(), this.formatValue());
    }
    return this.charts.horizontalHtml(this.rows(), this.emptyLabel(), this.formatValue(), this.color());
  }
}
