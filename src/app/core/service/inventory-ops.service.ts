import { Service, computed, inject, signal } from '@angular/core';
import {
  AdjustmentForm,
  AdjustmentFormPatch,
  AdjustmentPreview,
  AdjustmentReason,
  AdjustmentRow,
  AdjustmentType,
  StockAdjustment,
} from '../models/inventory/adjustment';
import { createSeedAdjustments } from '../models/inventory/adjustment-seed';
import { inventoryCopy } from '../models/inventory/copy';
import { InventoryFilterOption } from '../models/inventory/filters';
import {
  MovementDetail,
  MovementFilterPatch,
  MovementFilters,
  MovementRow,
  MovementType,
  StockMovement,
  emptyMovementFilters,
} from '../models/inventory/movement';
import { createSeedMovements } from '../models/inventory/movement-seed';
import {
  StockCountCreateDraft,
  StockCountRow,
  StockCountScope,
  StockCountSession,
  emptyStockCountDraft,
} from '../models/inventory/stock-count';
import { createSeedStockCounts } from '../models/inventory/stock-count-seed';
import { PharmacyProduct, ProductBatch } from '../models/pos/product';
import { PermissionService } from './permission.service';
import { PosCalculations } from './pos-calculations.service';
import { PosService } from './pos.service';

@Service()
export class InventoryOpsService {
  private readonly pos = inject(PosService);
  private readonly calc = inject(PosCalculations);
  private readonly permissions = inject(PermissionService);
  private readonly movements = signal<StockMovement[]>(createSeedMovements());
  private readonly adjustments = signal<StockAdjustment[]>(createSeedAdjustments());
  private readonly counts = signal<StockCountSession[]>(createSeedStockCounts());
  private readonly movFilters = signal<MovementFilters>(emptyMovementFilters);
  private readonly movementId = signal<string | null>(null);
  private readonly createOpen = signal(false);
  private readonly createDraft = signal<StockCountCreateDraft>(emptyStockCountDraft());
  private readonly activeCountId = signal<string | null>(null);
  private readonly adjForm = signal<AdjustmentForm>(this.defaultForm());

  readonly movementFilters = computed(() => this.movFilters());
  readonly movementRows = computed(() => this.filteredMovements().map((row) => this.toMovementRow(row)));
  readonly recentMovements = computed(() => this.movementRows().slice(0, 6));
  readonly movementDetail = computed(() => this.toMovementDetail(this.movementId()));
  readonly movementProducts = computed(() => this.productOptions());
  readonly movementEmployees = computed(() => this.employeeOptions());
  readonly countRows = computed(() => this.counts().map((session) => this.toCountRow(session)));
  readonly activeCount = computed(() => this.counts().find((session) => session.countId === this.activeCountId()) ?? null);
  readonly countCreateOpen = computed(() => this.createOpen());
  readonly countDraft = computed(() => this.createDraft());
  readonly adjustmentForm = computed(() => this.adjForm());
  readonly adjustmentPreview = computed(() => this.preview());
  readonly adjustmentRows = computed(() => this.adjustments().map((row) => this.toAdjustmentRow(row)));
  readonly adjustmentProducts = computed(() => this.productOptions());
  readonly adjustmentBatches = computed(() => this.batchOptions(this.adjForm().productId));

  allMovements(): readonly StockMovement[] {
    return this.movements();
  }

  patchMovementFilter(patch: MovementFilterPatch): void {
    this.movFilters.update((current) => ({ ...current, ...patch }));
  }

  clearMovementFilters(): void {
    this.movFilters.set(emptyMovementFilters);
  }

  openMovement(id: string): void {
    this.movementId.set(id);
  }

  closeMovement(): void {
    this.movementId.set(null);
  }

  openCountCreate(): void {
    this.createDraft.set(emptyStockCountDraft());
    this.createOpen.set(true);
    this.activeCountId.set(null);
  }

  closeCountCreate(): void {
    this.createOpen.set(false);
  }

  patchCountDraft(patch: Partial<StockCountCreateDraft>): void {
    this.createDraft.update((current) => ({ ...current, ...patch }));
  }

  submitCountCreate(): void {
    const draft = this.createDraft();
    if (!draft.name.trim()) return;
    const session = this.buildCount(draft);
    this.counts.update((list) => [session, ...list]);
    this.createOpen.set(false);
    this.activeCountId.set(session.countId);
  }

  openCount(id: string): void {
    this.activeCountId.set(id);
  }

  closeCount(): void {
    this.activeCountId.set(null);
  }

  patchAdjustment(patch: AdjustmentFormPatch): void {
    this.adjForm.update((current) => {
      const next = { ...current, ...patch };
      if (patch.productId && patch.productId !== current.productId) {
        next.batchId = this.firstBatchId(patch.productId);
      }
      return next;
    });
  }

  submitAdjustment(): void {
    const preview = this.preview();
    if (!preview.valid || preview.negative) return;
    const form = this.adjForm();
    const product = this.product(form.productId);
    const batch = this.batch(product, form.batchId);
    if (!product || !batch) return;
    const row = this.buildAdjustment(product, batch, form, preview);
    this.adjustments.update((list) => [row, ...list]);
    this.applyBatchQty(product.id, batch.id, preview.newQty);
    this.adjForm.update((current) => ({ ...current, qty: '', notes: '' }));
  }

  approveAdjustment(id: string): void {
    if (!this.canApproveAdjustments()) return;
    this.adjustments.update((list) =>
      list.map((row) => (row.adjustmentId === id ? { ...row, status: 'approved', approvedByNameAr: 'د. عمر حسن' } : row)),
    );
  }

  canApproveAdjustments(): boolean {
    return this.permissions.can('canApproveAdjustment');
  }

  private filteredMovements(): StockMovement[] {
    const filters = this.movFilters();
    return this.movements().filter((row) => this.passesMovement(row, filters));
  }

  private passesMovement(row: StockMovement, filters: MovementFilters): boolean {
    if (filters.productId !== 'all' && row.productId !== filters.productId) return false;
    if (filters.type !== 'all' && row.movementType !== filters.type) return false;
    if (filters.employeeId !== 'all' && row.performedById !== filters.employeeId) return false;
    if (filters.barcode.trim() && !row.barcode.toLowerCase().includes(filters.barcode.trim().toLowerCase())) return false;
    if (filters.batch.trim() && !row.batchNumber.toLowerCase().includes(filters.batch.trim().toLowerCase())) return false;
    const day = row.createdAt.slice(0, 10);
    if (filters.dateFrom && day < filters.dateFrom) return false;
    if (filters.dateTo && day > filters.dateTo) return false;
    return true;
  }

  private toMovementRow(row: StockMovement): MovementRow {
    const type = this.movementTypeMeta(row.movementType);
    return {
      id: row.id,
      dateLabel: this.dateTime(row.createdAt),
      reference: row.referenceNumber,
      productName: row.productNameAr,
      barcode: row.barcode,
      batchNumber: row.batchNumber,
      typeLabel: type.label,
      typeTone: type.tone,
      qtyInLabel: row.qtyIn > 0 ? `+${row.qtyIn}` : '0',
      qtyInTone: row.qtyIn > 0 ? 'text-emerald-700' : 'text-slate-300',
      qtyOutLabel: row.qtyOut > 0 ? `-${row.qtyOut}` : '0',
      qtyOutTone: row.qtyOut > 0 ? 'text-red-700' : 'text-slate-300',
      balance: row.balanceAfter,
      performer: row.performedByNameAr,
    };
  }

  private toMovementDetail(id: string | null): MovementDetail | null {
    if (!id) return null;
    const row = this.movements().find((item) => item.id === id);
    if (!row) return null;
    return { ...this.toMovementRow(row), notes: row.notes };
  }

  private movementTypeMeta(type: MovementType): { label: string; tone: string } {
    if (type === 'opening_stock') return { label: inventoryCopy.movTypeOpening, tone: 'text-slate-700' };
    if (type === 'purchase_receipt') return { label: inventoryCopy.movTypePurchase, tone: 'text-emerald-700' };
    if (type === 'sales_deduction') return { label: inventoryCopy.movTypeSales, tone: 'text-slate-900' };
    if (type === 'sales_return') return { label: inventoryCopy.movTypeSalesReturn, tone: 'text-teal-700' };
    if (type === 'purchase_return') return { label: inventoryCopy.movTypePurchaseReturn, tone: 'text-amber-700' };
    if (type === 'stock_increase') return { label: inventoryCopy.movTypeIncrease, tone: 'text-emerald-700' };
    if (type === 'stock_decrease') return { label: inventoryCopy.movTypeDecrease, tone: 'text-red-700' };
    return { label: inventoryCopy.movTypeCount, tone: 'text-teal-800' };
  }

  private toCountRow(session: StockCountSession): StockCountRow {
    const counted = session.items.filter((item) => item.counted).length;
    return {
      id: session.countId,
      name: session.name,
      date: session.countDate,
      createdBy: session.createdByNameAr,
      scope: session.scopeLabel,
      total: session.items.length,
      countedLabel: `${counted} / ${session.items.length}`,
      statusLabel: this.countStatusLabel(session.status),
      statusTone: this.countStatusTone(session.status),
      completed: session.status === 'completed',
    };
  }

  private countStatusLabel(status: StockCountSession['status']): string {
    if (status === 'completed') return inventoryCopy.countsDone;
    if (status === 'in_progress') return inventoryCopy.countsProgress;
    return inventoryCopy.countsDraft;
  }

  private countStatusTone(status: StockCountSession['status']): string {
    if (status === 'completed') return 'text-emerald-700';
    if (status === 'in_progress') return 'text-amber-700';
    return 'text-slate-600';
  }

  private buildCount(draft: StockCountCreateDraft): StockCountSession {
    const items = this.countItems(draft.scope, draft.category);
    return {
      countId: `CNT-${Date.now()}`,
      name: draft.name.trim(),
      countDate: draft.date,
      createdAt: new Date().toISOString(),
      createdByNameAr: 'د. عمر حسن',
      scopeType: draft.scope,
      scopeLabel: this.scopeLabel(draft.scope, draft.category),
      notes: draft.notes.trim(),
      status: 'in_progress',
      items,
    };
  }

  private countItems(scope: StockCountScope, category: string): StockCountSession['items'] {
    return this.pos
      .catalog()
      .filter((product) => scope !== 'category' || (product.categoryAr || product.category) === category)
      .map((product) => ({
        productId: product.id,
        productName: product.name,
        productNameAr: product.nameAr,
        barcode: product.barcode,
        systemQty: this.calc.physicalStock(product),
        physicalQty: null,
        counted: false,
      }));
  }

  private scopeLabel(scope: StockCountScope, category: string): string {
    if (scope === 'category') return category === 'all' ? inventoryCopy.countsScopeCategory : category;
    return inventoryCopy.countsScopeAll;
  }

  private defaultForm(): AdjustmentForm {
    const product = this.pos.catalog()[0];
    return {
      productId: product?.id ?? '',
      batchId: product?.batches[0]?.id ?? '',
      type: 'decrease',
      qty: '',
      reason: 'damaged',
      notes: '',
    };
  }

  private preview(): AdjustmentPreview {
    const form = this.adjForm();
    const batch = this.batch(this.product(form.productId), form.batchId);
    const currentQty = batch?.availableQty ?? 0;
    const qty = Number(form.qty);
    const valid = Number.isFinite(qty) && qty > 0 && !!batch;
    const newQty = valid ? (form.type === 'increase' ? currentQty + qty : currentQty - qty) : currentQty;
    return { currentQty, newQty, valid, negative: newQty < 0 };
  }

  private toAdjustmentRow(row: StockAdjustment): AdjustmentRow {
    const decrease = row.adjustmentType === 'decrease';
    return {
      id: row.adjustmentId,
      dateLabel: this.dateTime(row.createdAt),
      productName: row.productNameAr,
      batchNumber: row.batchNumber,
      qtyLabel: decrease ? `-${row.adjustmentQty}` : `+${row.adjustmentQty}`,
      qtyTone: decrease ? 'text-red-700' : 'text-emerald-700',
      rangeLabel: `${row.previousQty} → ${row.newQty}`,
      reasonLabel: this.reasonLabel(row.reason),
      notes: row.notes,
      statusLabel: row.status === 'approved' ? inventoryCopy.adjApproved : inventoryCopy.adjPending,
      statusTone: row.status === 'approved' ? 'text-emerald-700' : 'text-amber-700',
      canApprove: row.status === 'pending' && this.canApproveAdjustments(),
    };
  }

  private reasonLabel(reason: AdjustmentReason): string {
    if (reason === 'damaged') return inventoryCopy.adjReasonDamaged;
    if (reason === 'missing') return inventoryCopy.adjReasonMissing;
    if (reason === 'expired') return inventoryCopy.adjReasonExpired;
    if (reason === 'count_correction') return inventoryCopy.adjReasonCount;
    if (reason === 'data_entry') return inventoryCopy.adjReasonEntry;
    return inventoryCopy.adjReasonOther;
  }

  private buildAdjustment(
    product: PharmacyProduct,
    batch: ProductBatch,
    form: AdjustmentForm,
    preview: AdjustmentPreview,
  ): StockAdjustment {
    const qty = Number(form.qty);
    return {
      adjustmentId: `ADJ-${Date.now()}`,
      createdAt: new Date().toISOString(),
      productId: product.id,
      productName: product.name,
      productNameAr: product.nameAr,
      batchId: batch.id,
      batchNumber: batch.batchNumber,
      adjustmentType: form.type as AdjustmentType,
      previousQty: preview.currentQty,
      adjustmentQty: qty,
      newQty: preview.newQty,
      reason: form.reason,
      notes: form.notes.trim(),
      status: 'pending',
      createdByNameAr: 'د. عمر حسن',
      approvedByNameAr: '',
    };
  }

  private applyBatchQty(productId: string, batchId: string, qty: number): void {
    this.pos.applyInventoryBatchQty(productId, batchId, qty);
  }

  private productOptions(): InventoryFilterOption[] {
    return this.pos.catalog().map((product) => ({
      value: product.id,
      label: `${product.nameAr} (${product.internalCode})`,
    }));
  }

  private employeeOptions(): InventoryFilterOption[] {
    const map = new Map<string, string>();
    for (const row of this.movements()) map.set(row.performedById, row.performedByNameAr);
    return [...map.entries()].map(([value, label]) => ({ value, label }));
  }

  private batchOptions(productId: string): InventoryFilterOption[] {
    const product = this.product(productId);
    if (!product) return [];
    return product.batches.map((batch) => ({
      value: batch.id,
      label: `${batch.batchNumber} · ${batch.availableQty}`,
    }));
  }

  private product(id: string): PharmacyProduct | undefined {
    return this.pos.catalog().find((product) => product.id === id);
  }

  private batch(product: PharmacyProduct | undefined, batchId: string): ProductBatch | undefined {
    return product?.batches.find((batch) => batch.id === batchId);
  }

  private firstBatchId(productId: string): string {
    return this.product(productId)?.batches[0]?.id ?? '';
  }

  private dateTime(value: string): string {
    return new Date(value).toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
