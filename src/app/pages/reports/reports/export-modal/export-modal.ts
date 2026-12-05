import { Component, inject, input } from '@angular/core';
import { ReportExportFormat } from '../../../../core/models/reports/export';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { ReportTabId } from '../../../../core/models/reports/tabs';
import { ReportExportService } from '../../../../core/service/report-export.service';
import { ReportService } from '../../../../core/service/report.service';

@Component({
  selector: 'app-reports-export-modal',
  standalone: false,
  templateUrl: './export-modal.html',
  styleUrl: './export-modal.scss',
})
export class ReportsExportModal {
  private readonly exports = inject(ReportExportService);
  private readonly reports = inject(ReportService);
  readonly tab = input.required<ReportTabId>();
  protected readonly copy = reportsCopy;
  protected readonly open = this.exports.exportOpen;
  protected readonly config = this.exports.config;
  protected readonly exporting = this.exports.exporting;
  protected readonly range = this.reports.range;
  protected readonly formats: readonly { id: ReportExportFormat; label: string; icon: 'fileText' | 'fileSpreadsheet' | 'download' }[] = [
    { id: 'pdf', label: reportsCopy.formatPdf, icon: 'fileText' },
    { id: 'xlsx', label: reportsCopy.formatXlsx, icon: 'fileSpreadsheet' },
    { id: 'csv', label: reportsCopy.formatCsv, icon: 'download' },
  ];

  setFormat(format: ReportExportFormat): void {
    this.exports.patchConfig({ format });
  }

  setSummary(checked: boolean): void {
    this.exports.patchConfig({ includeSummary: checked });
  }

  setCharts(checked: boolean): void {
    this.exports.patchConfig({ includeCharts: checked });
  }

  setDetails(checked: boolean): void {
    this.exports.patchConfig({ includeDetails: checked });
  }

  confirm(): void {
    this.exports.confirmExport(this.tab());
  }

  close(): void {
    this.exports.closeModals();
  }

  checked(event: Event): boolean {
    const target = event.target;
    return target instanceof HTMLInputElement ? target.checked : false;
  }
}
