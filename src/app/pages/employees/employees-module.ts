import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { EmployeesIconPipe } from '../../core/pipes/employees-icon.pipe';
import { Employees } from './employees/employees';
import { EmployeesTable } from './employees/table/table';
import { EmployeeWorkspace } from './employee-workspace/employee-workspace';

const routes: Routes = [
  { path: '', component: Employees },
  { path: 'new', component: EmployeeWorkspace, data: { title: 'إضافة موظف' } },
  { path: ':id/edit', component: EmployeeWorkspace, data: { title: 'تعديل موظف' } },
  { path: ':id', component: EmployeeWorkspace, data: { title: 'تفاصيل الموظف' } },
];

@NgModule({
  declarations: [Employees, EmployeesTable, EmployeeWorkspace, EmployeesIconPipe],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class EmployeesModule {}
