import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { employeesCopy } from '../../../core/models/employees/copy';
import { EmployeeStatusFilter } from '../../../core/models/employees/employee';
import { EmployeeService } from '../../../core/service/employee.service';

@Component({
  selector: 'app-employees',
  standalone: false,
  templateUrl: './employees.html',
  styleUrl: './employees.scss',
})
export class Employees {
  private readonly router = inject(Router);
  protected readonly employees = inject(EmployeeService);
  protected readonly copy = employeesCopy;
  protected deleteError = '';
  protected deleteId: string | null = null;

  setSearch(value: string): void {
    this.employees.setSearch(value);
  }

  clearSearch(): void {
    this.employees.clearSearch();
  }

  clearFilters(): void {
    this.employees.clearSearch();
    this.employees.setStatusFilter('all');
  }

  setStatusFilter(filter: EmployeeStatusFilter): void {
    this.employees.setStatusFilter(filter);
  }

  setPage(page: number): void {
    this.employees.setPage(page);
  }

  prevPage(): void {
    this.employees.prevPage();
  }

  nextPage(): void {
    this.employees.nextPage();
  }

  openCreate(): void {
    void this.router.navigateByUrl('/employees/new');
  }

  openDetails(id: string): void {
    void this.router.navigateByUrl(`/employees/${id}`);
  }

  openEdit(id: string): void {
    void this.router.navigateByUrl(`/employees/${id}/edit`);
  }

  askDelete(id: string): void {
    this.deleteError = '';
    this.deleteId = id;
  }

  cancelDelete(): void {
    this.deleteId = null;
    this.deleteError = '';
  }

  confirmDelete(): void {
    if (!this.deleteId) return;
    try {
      this.employees.remove(this.deleteId);
      this.deleteId = null;
    } catch (error) {
      this.deleteError = error instanceof Error ? error.message : employeesCopy.notFound;
    }
  }

  protected deleteName(): string {
    if (!this.deleteId) return '';
    return this.employees.labelFor(this.deleteId);
  }

  protected filterChipClass(filter: EmployeeStatusFilter): string {
    const base = 'h-8 rounded-lg px-3 text-xs font-semibold transition-colors';
    if (this.employees.status() === filter) return `${base} bg-teal-700 text-white`;
    return `${base} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;
  }

  protected kpiSelected(filter: EmployeeStatusFilter): boolean {
    return this.employees.status() === filter;
  }
}
