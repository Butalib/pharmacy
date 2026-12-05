import { Component, input, output } from '@angular/core';
import { employeesCopy } from '../../../../core/models/employees/copy';
import { EmployeePager, EmployeeRow, EmployeeStatus } from '../../../../core/models/employees/employee';

@Component({
  selector: 'app-employees-table',
  standalone: false,
  templateUrl: './table.html',
  styleUrl: './table.scss',
})
export class EmployeesTable {
  readonly rows = input.required<readonly EmployeeRow[]>();
  readonly pager = input.required<EmployeePager>();
  readonly hasSearch = input(false);
  readonly details = output<string>();
  readonly edited = output<string>();
  readonly deleted = output<string>();
  readonly create = output<void>();
  readonly cleared = output<void>();
  readonly pageChange = output<number>();
  readonly prev = output<void>();
  readonly next = output<void>();
  protected readonly copy = employeesCopy;

  protected pageClass(page: number): string {
    const base = 'h-8 min-w-8 rounded-lg px-2 font-mono text-xs font-semibold tabular-nums transition-colors';
    if (page === this.pager().page) return `${base} bg-teal-700 text-white`;
    return `${base} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;
  }

  protected statusLabel(status: EmployeeStatus): string {
    return status === 'active' ? this.copy.statusActive : this.copy.statusInactive;
  }

  protected statusClass(status: EmployeeStatus): string {
    if (status === 'active') return 'text-emerald-700';
    return 'text-slate-500';
  }
}
