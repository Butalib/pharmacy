import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { ReportTabId } from '../../../../core/models/reports/tabs';
import { ReportExportService } from '../../../../core/service/report-export.service';

@Component({
  selector: 'app-reports-print-modal',
  standalone: false,
  templateUrl: './print-modal.html',
  styleUrl: './print-modal.scss',
})
export class ReportsPrintModal {
  private readonly exports = inject(ReportExportService);
  private readonly sanitizer = inject(DomSanitizer);
  readonly tab = input.required<ReportTabId>();
  protected readonly copy = reportsCopy;
  protected readonly open = this.exports.printOpen;
  protected readonly preview = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(this.open() ? this.exports.printableHtml(this.tab()) : ''),
  );

  print(): void {
    this.exports.printPage();
  }

  close(): void {
    this.exports.closeModals();
  }
}
