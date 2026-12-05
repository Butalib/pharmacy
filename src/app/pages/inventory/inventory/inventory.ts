import { Component, inject } from '@angular/core';
import {
  InventoryTab,
  inventoryCopy,
  inventoryTabs,
} from '../../../core/models/inventory/copy';
import { BatchStatusFilter } from '../../../core/models/inventory/batch-row';
import {
  AdjustmentFormPatch,
} from '../../../core/models/inventory/adjustment';
import { ExpirationThresholds } from '../../../core/models/inventory/expiration';
import { InventoryCardId, InventoryExpBucket, InventoryFilterPatch } from '../../../core/models/inventory/filters';
import { MovementFilterPatch } from '../../../core/models/inventory/movement';
import { StockCountCreateDraft } from '../../../core/models/inventory/stock-count';
import { InventoryService } from '../../../core/service/inventory.service';

@Component({
  selector: 'app-inventory',
  standalone: false,
  templateUrl: './inventory.html',
  styleUrl: './inventory.scss',
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class Inventory {
  protected readonly inventory = inject(InventoryService);
  protected readonly ops = this.inventory.ops;
  protected readonly copy = inventoryCopy;
  protected readonly tabs = inventoryTabs;

  protected onEscape(): void {
    if (this.inventory.detail()) this.inventory.closeDetail();
    else if (this.ops.movementDetail()) this.ops.closeMovement();
    else if (this.ops.countCreateOpen()) this.ops.closeCountCreate();
  }

  protected tabClass(tab: InventoryTab): string {
    const base = 'shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors';
    if (this.inventory.active(tab)) return `${base} bg-teal-700 text-white`;
    return `${base} text-slate-600 hover:bg-slate-100 hover:text-slate-900`;
  }

  protected cardClass(id: InventoryCardId): string {
    const base =
      'flex cursor-pointer flex-col justify-between rounded-xl border bg-white p-3.5 text-start transition-colors hover:border-teal-700/50 hover:bg-slate-50/70';
    if (this.inventory.cardActive(id)) return `${base} border-teal-700 ring-1 ring-teal-700/20`;
    return `${base} border-slate-200`;
  }

  select(tab: InventoryTab): void {
    this.inventory.select(tab);
  }

  applyCard(id: InventoryCardId): void {
    this.inventory.applyCard(id);
  }

  patchFilter(patch: InventoryFilterPatch): void {
    this.inventory.patchFilter(patch);
  }

  clearFilters(): void {
    this.inventory.clearFilters();
  }

  setBucket(bucket: InventoryExpBucket): void {
    this.inventory.setBucket(bucket);
  }

  openDetail(id: string): void {
    this.inventory.openDetail(id);
  }

  closeDetail(): void {
    this.inventory.closeDetail();
  }

  openBatches(id: string): void {
    this.inventory.openBatches(id);
  }

  selectBatchProduct(id: string): void {
    this.inventory.selectBatchProduct(id);
  }

  setBatchStatus(status: BatchStatusFilter): void {
    this.inventory.setBatchStatus(status);
  }

  toggleExpSort(): void {
    this.inventory.toggleExpSort();
  }

  patchThresholds(patch: Partial<ExpirationThresholds>): void {
    this.inventory.patchThresholds(patch);
  }

  exportExpirationCsv(): void {
    this.inventory.exportExpirationCsv();
  }

  openStockCount(): void {
    this.inventory.openStockCountHeader();
  }

  openAdjustment(): void {
    this.inventory.openAdjustmentHeader();
  }

  exportCsv(): void {
    this.inventory.exportProductsCsv();
  }

  patchCountDraft(patch: Partial<StockCountCreateDraft>): void {
    this.ops.patchCountDraft(patch);
  }

  patchAdjustment(patch: AdjustmentFormPatch): void {
    this.ops.patchAdjustment(patch);
  }

  patchMovementFilter(patch: MovementFilterPatch): void {
    this.ops.patchMovementFilter(patch);
  }

  protected figure(tone: string): string {
    return `mt-2 font-mono text-2xl font-bold tabular-nums ${tone}`;
  }

  protected level(tone: string): string {
    return `font-mono font-bold tabular-nums ${tone}`;
  }

  protected movementQty(inQty: string, outQty: string): string {
    return inQty.startsWith('+') ? inQty : outQty;
  }

  protected movementTone(inQty: string, outQty: string, inTone: string, outTone: string): string {
    return inQty.startsWith('+') ? inTone : outTone;
  }
}
