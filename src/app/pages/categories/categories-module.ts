import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { CategoriesIconPipe } from '../../core/pipes/categories-icon.pipe';
import { Categories } from './categories/categories';
import { CategoriesTable } from './categories/table/table';
import { CategoryWorkspace } from './category-workspace/category-workspace';

const routes: Routes = [
  { path: '', component: Categories },
  { path: 'new', component: CategoryWorkspace, data: { title: 'إضافة تصنيف' } },
  { path: ':id/edit', component: CategoryWorkspace, data: { title: 'تعديل تصنيف' } },
  { path: ':id', component: CategoryWorkspace, data: { title: 'تفاصيل التصنيف' } },
];

@NgModule({
  declarations: [Categories, CategoriesTable, CategoryWorkspace, CategoriesIconPipe],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class CategoriesModule {}
