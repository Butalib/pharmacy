import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { InventoryIconPipe } from '../../core/pipes/inventory-icon.pipe';
import { Inventory } from './inventory/inventory';
import { InventoryAdjustments } from './inventory/adjustments/adjustments';
import { InventoryBatches } from './inventory/batches/batches';
import { InventoryCountCreate } from './inventory/count-create/count-create';
import { InventoryCounts } from './inventory/counts/counts';
import { InventoryExpiration } from './inventory/expiration/expiration';
import { InventoryMovements } from './inventory/movements/movements';
import { InventoryProductDetailPopup } from './inventory/product-detail/product-detail';
import { InventoryProducts } from './inventory/products/products';

const routes: Routes = [{ path: '', component: Inventory }];

@NgModule({
  declarations: [
    Inventory,
    InventoryProducts,
    InventoryProductDetailPopup,
    InventoryBatches,
    InventoryExpiration,
    InventoryCounts,
    InventoryCountCreate,
    InventoryAdjustments,
    InventoryMovements,
    InventoryIconPipe,
  ],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class InventoryModule {}
