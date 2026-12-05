import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { PurchasesIconPipe } from '../../core/pipes/purchases-icon.pipe';
import { PurchasesShell } from './purchases-shell/purchases-shell';
import { Purchases } from './purchases/purchases';
import { PurchasesTable } from './purchases/table/table';
import { PurchasesSubNav } from './purchases/sub-nav/sub-nav';
import { PurchaseWorkspace } from './purchase-workspace/purchase-workspace';
import { PurchaseReturns } from './purchase-returns/purchase-returns';

const routes: Routes = [
  {
    path: '',
    component: PurchasesShell,
    children: [
      { path: '', component: Purchases },
      { path: 'returns', component: PurchaseReturns, data: { title: 'إدارة المرتجعات' } },
    ],
  },
  { path: 'new', component: PurchaseWorkspace, data: { title: 'إنشاء فاتورة شراء' } },
  { path: ':id/edit', component: PurchaseWorkspace, data: { title: 'تعديل مسودة الشراء' } },
  { path: ':id', component: PurchaseWorkspace, data: { title: 'تفاصيل فاتورة الشراء' } },
];

@NgModule({
  declarations: [
    PurchasesShell,
    Purchases,
    PurchasesTable,
    PurchasesSubNav,
    PurchaseWorkspace,
    PurchaseReturns,
    PurchasesIconPipe,
  ],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class PurchasesModule {}
