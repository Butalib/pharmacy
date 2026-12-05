import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ProductsIconPipe } from '../../core/pipes/products-icon.pipe';
import { ProductWorkspace } from './product-workspace/product-workspace';
import { Products } from './products/products';
import { ProductsKpi } from './products/kpi/kpi';
import { ProductsTable } from './products/table/table';
import { ProductsToolbar } from './products/toolbar/toolbar';

const routes: Routes = [
  { path: '', component: Products },
  { path: 'new', component: ProductWorkspace, data: { title: 'إضافة دواء' } },
  { path: ':id/edit', component: ProductWorkspace, data: { title: 'تعديل دواء' } },
  { path: ':id', component: ProductWorkspace, data: { title: 'تفاصيل المنتج' } },
];

@NgModule({
  declarations: [
    Products,
    ProductsKpi,
    ProductsToolbar,
    ProductsTable,
    ProductWorkspace,
    ProductsIconPipe,
  ],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class ProductsModule {}
