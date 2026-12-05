import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { SuppliersIconPipe } from '../../core/pipes/suppliers-icon.pipe';
import { Suppliers } from './suppliers/suppliers';
import { SuppliersTable } from './suppliers/table/table';
import { SupplierWorkspace } from './supplier-workspace/supplier-workspace';

const routes: Routes = [
  { path: '', component: Suppliers },
  { path: 'new', component: SupplierWorkspace, data: { title: 'إضافة مورد' } },
  { path: ':id/edit', component: SupplierWorkspace, data: { title: 'تعديل مورد' } },
  { path: ':id', component: SupplierWorkspace, data: { title: 'تفاصيل المورد' } },
];

@NgModule({
  declarations: [Suppliers, SuppliersTable, SupplierWorkspace, SuppliersIconPipe],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class SuppliersModule {}
