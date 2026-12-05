import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { SettingsIconPipe } from '../../core/pipes/settings-icon.pipe';
import { Settings } from './settings/settings';
import { SettingsBarcode } from './settings/barcode/barcode';
import { SettingsCurrency } from './settings/currency/currency';
import { SettingsFooter } from './settings/footer/footer';
import { SettingsInventory } from './settings/inventory/inventory';
import { SettingsInvoice } from './settings/invoice/invoice';
import { SettingsPrinting } from './settings/printing/printing';
import { SettingsProfile } from './settings/profile/profile';
import { SettingsSidebar } from './settings/sidebar/sidebar';
import { SettingsTaxDiscount } from './settings/tax-discount/tax-discount';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'profile' },
  {
    path: ':section',
    component: Settings,
    data: { title: 'إدارة الإعدادات' },
  },
];

@NgModule({
  declarations: [
    Settings,
    SettingsSidebar,
    SettingsFooter,
    SettingsProfile,
    SettingsInvoice,
    SettingsPrinting,
    SettingsBarcode,
    SettingsCurrency,
    SettingsTaxDiscount,
    SettingsInventory,
    SettingsIconPipe,
  ],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class SettingsModule {}
