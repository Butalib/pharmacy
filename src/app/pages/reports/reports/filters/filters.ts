import { Component, computed, inject, input } from '@angular/core';
import { MovementType } from '../../../../core/models/inventory/movement';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { ReportProfitRangeFilter, ReportStockStatusFilter } from '../../../../core/models/reports/report';
import { ReportTabId } from '../../../../core/models/reports/tabs';
import { ReportService } from '../../../../core/service/report.service';

@Component({
  selector: 'app-reports-filters',
  standalone: false,
  templateUrl: './filters.html',
  styleUrl: './filters.scss',
})
export class ReportsFilters {
  private readonly reports = inject(ReportService);
  readonly tab = input.required<ReportTabId>();
  protected readonly copy = reportsCopy;
  protected readonly filters = this.reports.filters;
  protected readonly products = this.reports.productOptions;
  protected readonly categories = this.reports.categoryOptions;
  protected readonly suppliers = this.reports.supplierOptions;
  protected readonly employees = this.reports.employeeOptions;
  protected readonly activeCount = this.reports.activeFilterCount;
  protected readonly showSearch = computed(() => this.tab() !== 'overview');
  protected readonly showProduct = computed(() => ['sales', 'profits', 'purchases', 'inventory'].includes(this.tab()));
  protected readonly showCategory = computed(() =>
    ['sales', 'profits', 'purchases', 'inventory', 'alerts'].includes(this.tab()),
  );
  protected readonly showSupplier = computed(() => ['purchases', 'suppliers'].includes(this.tab()));
  protected readonly showEmployee = computed(() => ['sales', 'profits', 'purchases', 'inventory'].includes(this.tab()));
  protected readonly showProfitRange = computed(() => this.tab() === 'profits');
  protected readonly showStockStatus = computed(() => this.tab() === 'inventory');
  protected readonly showMovementType = computed(
    () => this.tab() === 'inventory' && this.reports.inventorySubTab() === 'movements',
  );
  protected readonly showExpBucket = computed(() => this.tab() === 'alerts');

  setSearch(value: string): void {
    this.reports.patchFilters({ search: value });
  }

  setProduct(value: string): void {
    this.reports.patchFilters({ productId: value });
  }

  setCategory(value: string): void {
    this.reports.patchFilters({ category: value });
  }

  setSupplier(value: string): void {
    this.reports.patchFilters({ supplierId: value });
  }

  setEmployee(value: string): void {
    this.reports.patchFilters({ employeeId: value });
  }

  setProfitRange(value: string): void {
    this.reports.patchFilters({ profitRange: value as ReportProfitRangeFilter });
  }

  setStockStatus(value: string): void {
    this.reports.patchFilters({ stockStatus: value as ReportStockStatusFilter });
  }

  setMovementType(value: string): void {
    this.reports.patchFilters({ movementType: value as MovementType | 'all' });
  }

  setExpBucket(value: string): void {
    this.reports.patchFilters({
      expirationBucket: value as 'all' | 'expired' | 'within_30' | 'within_60' | 'within_90',
    });
  }

  reset(): void {
    this.reports.resetFilters();
  }
}
