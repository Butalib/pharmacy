import { Component, computed, inject } from '@angular/core';
import { MovementType } from '../../../../core/models/inventory/movement';
import { reportsCopy } from '../../../../core/models/reports/copy';
import { PAGE_SIZE, ReportInventorySubTab } from '../../../../core/models/reports/report';
import { ReportService } from '../../../../core/service/report.service';

@Component({
  selector: 'app-reports-inventory',
  standalone: false,
  templateUrl: './inventory.html',
  styleUrl: './inventory.scss',
})
export class ReportsInventory {
  private readonly reports = inject(ReportService);
  protected readonly copy = reportsCopy;
  protected readonly data = this.reports.inventoryReport;
  protected readonly range = this.reports.range;
  protected readonly subTab = this.reports.inventorySubTab;
  protected readonly page = this.reports.inventoryPage;
  protected readonly money = (value: number) => this.reports.money(value);
  protected readonly units = (value: number) => `${value} ${reportsCopy.unitsLabel}`;
  protected readonly str = (value: number) => String(value);
  protected readonly catUnits = computed(() =>
    this.data().charts.stockByCategory.map((row) => ({ label: row.labelAr || row.label, value: row.value })),
  );
  protected readonly catVals = computed(() =>
    this.data().charts.valueByCategory.map((row) => ({ label: row.labelAr || row.label, value: row.value })),
  );
  protected readonly statusSlices = computed(() => {
    const buckets = this.data().charts.statusBuckets;
    return [
      { label: reportsCopy.inStock, value: buckets.available || 0, color: '#059669' },
      { label: reportsCopy.lowStock, value: buckets.low_stock || 0, color: '#d97706' },
      { label: reportsCopy.outOfStock, value: buckets.out_of_stock || 0, color: '#dc2626' },
      { label: reportsCopy.expiredOnly, value: buckets.expired_only || 0, color: '#64748b' },
    ];
  });
  protected readonly pagedProducts = computed(() => this.slice(this.data().products, this.page()));
  protected readonly pagedMovements = computed(() => this.slice(this.data().movements, this.page()));
  protected readonly pagedBatches = computed(() => this.slice(this.data().valuation.batches, this.page()));

  setSub(value: ReportInventorySubTab): void {
    this.reports.setInventorySubTab(value);
  }

  setPage(page: number): void {
    this.reports.setInventoryPage(page);
  }

  statusLabel(status: string): string {
    if (status === 'available') return this.copy.inStock;
    if (status === 'low_stock') return this.copy.lowStock;
    if (status === 'expired_only') return this.copy.expiredOnly;
    return this.copy.outOfStock;
  }

  statusTone(status: string): string {
    if (status === 'available') return 'text-emerald-700';
    if (status === 'low_stock') return 'text-amber-700';
    return 'text-red-700';
  }

  movementLabel(type: MovementType): string {
    if (type === 'sales_deduction') return this.copy.movTypeSale;
    if (type === 'sales_return') return this.copy.movTypeReturn;
    if (type === 'purchase_receipt') return this.copy.movTypePurchase;
    if (type === 'purchase_return') return this.copy.movTypePurchaseReturn;
    if (type === 'stock_increase') return this.copy.movTypeIncrease;
    if (type === 'stock_decrease') return this.copy.movTypeDecrease;
    if (type === 'stock_count_correction') return this.copy.movTypeStockCount;
    return this.copy.movTypeOpening;
  }

  when(iso: string): string {
    return this.reports.whenLabel(iso);
  }

  private slice<T>(rows: readonly T[], page: number) {
    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const safe = Math.min(Math.max(1, page), totalPages);
    const start = (safe - 1) * PAGE_SIZE;
    return {
      items: rows.slice(start, start + PAGE_SIZE),
      page: safe,
      totalPages,
      total,
      startIdx: total === 0 ? 0 : start + 1,
      endIdx: Math.min(total, start + PAGE_SIZE),
    };
  }
}
