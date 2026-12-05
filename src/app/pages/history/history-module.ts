import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { HistoryIconPipe } from '../../core/pipes/history-icon.pipe';
import { History } from './history/history';
import { HistoryInvoiceTable } from './history/invoice-table/invoice-table';
import { HistoryModals } from './history/history-modals/history-modals';
import { HistoryToolbar } from './history/toolbar/toolbar';

const routes: Routes = [{ path: '', component: History }];

@NgModule({
  declarations: [History, HistoryToolbar, HistoryInvoiceTable, HistoryModals, HistoryIconPipe],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class HistoryModule {}
