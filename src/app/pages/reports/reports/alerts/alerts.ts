import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { ReportService } from '../../../../core/service/report.service';

@Component({
  selector: 'app-reports-alerts',
  standalone: false,
  templateUrl: './alerts.html',
  styleUrl: './alerts.scss',
})
export class ReportsAlerts {
  private readonly reports = inject(ReportService);
  private readonly router = inject(Router);
  protected readonly copy = reportsCopy;
  protected readonly data = this.reports.alertsReport;

  viewProduct(productId: string): void {
    this.reports.focusInventoryProduct(productId);
    void this.router.navigateByUrl('/reports/inventory');
  }

  viewPurchases(productId: string): void {
    this.reports.focusProductPurchases(productId);
    void this.router.navigateByUrl('/reports/purchases');
  }

  viewMovements(productId: string): void {
    this.reports.focusProductMovements(productId);
    void this.router.navigateByUrl('/reports/inventory');
  }

  viewPurchaseInvoice(invoiceId: string): void {
    void this.router.navigateByUrl(`/purchases/${invoiceId}`);
  }
}
