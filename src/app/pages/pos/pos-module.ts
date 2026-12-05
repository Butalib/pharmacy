import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { PosIconPipe } from '../../core/pipes/pos-icon.pipe';
import { Cart } from './pos/cart/cart';
import { Catalog } from './pos/catalog/catalog';
import { Pos } from './pos/pos';
import { SaleModals } from './pos/sale-modals/sale-modals';

const routes: Routes = [{ path: '', component: Pos }];

@NgModule({
  declarations: [Pos, Catalog, Cart, SaleModals, PosIconPipe],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class PosModule {}
