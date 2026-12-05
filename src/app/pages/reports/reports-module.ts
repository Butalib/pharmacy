import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ReportsIconPipe } from '../../core/pipes/reports-icon.pipe';
import { ReportsShell } from './reports-shell/reports-shell';
import { ReportsAlerts } from './reports/alerts/alerts';
import { ReportsChart } from './reports/chart/chart';
import { ReportsExportModal } from './reports/export-modal/export-modal';
import { ReportsFilters } from './reports/filters/filters';
import { ReportsInventory } from './reports/inventory/inventory';
import { ReportsKpi } from './reports/kpi/kpi';
import { ReportsOverview } from './reports/overview/overview';
import { ReportsPrintModal } from './reports/print-modal/print-modal';
import { ReportsProfits } from './reports/profits/profits';
import { ReportsPurchases } from './reports/purchases/purchases';
import { ReportsSales } from './reports/sales/sales';
import { ReportsSuppliers } from './reports/suppliers/suppliers';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'overview' },
  {
    path: ':tab',
    component: ReportsShell,
    data: { title: 'التقارير والتحليلات' },
  },
];

@NgModule({
  declarations: [
    ReportsShell,
    ReportsFilters,
    ReportsOverview,
    ReportsSales,
    ReportsProfits,
    ReportsPurchases,
    ReportsInventory,
    ReportsSuppliers,
    ReportsAlerts,
    ReportsExportModal,
    ReportsPrintModal,
    ReportsChart,
    ReportsKpi,
    ReportsIconPipe,
  ],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class ReportsModule {}
