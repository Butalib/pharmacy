import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ownerGuard } from '../../core/gards/owner.guard';
import { LayoutIconPipe } from '../../core/pipes/layout-icon.pipe';
import { Header } from './layout/header/header';
import { Layout } from './layout/layout';
import { Sidebar } from './layout/sidebar/sidebar';

const routes: Routes = [
  {
    path: '',
    component: Layout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'pos' },
      {
        path: 'pos',
        data: { title: 'المبيعات / نقطة البيع' },
        loadChildren: () => import('../pos/pos-module').then((module) => module.PosModule),
      },
      {
        path: 'inventory',
        data: { title: 'إدارة المخزون' },
        loadChildren: () => import('../inventory/inventory-module').then((module) => module.InventoryModule),
      },
      {
        path: 'history',
        data: { title: 'سجل المبيعات والمرتجعات' },
        loadChildren: () => import('../history/history-module').then((module) => module.HistoryModule),
      },
      {
        path: 'products',
        data: { title: 'إدارة المنتجات والأصناف' },
        loadChildren: () => import('../products/products-module').then((module) => module.ProductsModule),
      },
      {
        path: 'categories',
        data: { title: 'التصنيفات' },
        loadChildren: () =>
          import('../categories/categories-module').then((module) => module.CategoriesModule),
      },
      {
        path: 'suppliers',
        data: { title: 'الموردون' },
        loadChildren: () =>
          import('../suppliers/suppliers-module').then((module) => module.SuppliersModule),
      },
      {
        path: 'purchases',
        data: { title: 'المشتريات' },
        loadChildren: () =>
          import('../purchases/purchases-module').then((module) => module.PurchasesModule),
      },
      {
        path: 'employees',
        data: { title: 'إدارة الموظفين' },
        canActivate: [ownerGuard],
        loadChildren: () =>
          import('../employees/employees-module').then((module) => module.EmployeesModule),
      },
      {
        path: 'reports',
        data: { title: 'التقارير والتحليلات' },
        canActivate: [ownerGuard],
        loadChildren: () =>
          import('../reports/reports-module').then((module) => module.ReportsModule),
      },
      {
        path: 'settings',
        data: { title: 'إدارة الإعدادات' },
        canActivate: [ownerGuard],
        loadChildren: () =>
          import('../settings/settings-module').then((module) => module.SettingsModule),
      },
      {
        path: 'access-denied',
        data: { title: 'صلاحية مطلوبة' },
        loadChildren: () =>
          import('../access-denied/access-denied-module').then((module) => module.AccessDeniedModule),
      },
    ],
  },
];


@NgModule({
  declarations: [Layout, Sidebar, Header, LayoutIconPipe],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class LayoutModule {}
