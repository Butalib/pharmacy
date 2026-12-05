import { Component, inject } from '@angular/core';
import { settingsCopy, settingsSections } from '../../../../core/models/settings/copy';
import { DiscountType, TaxDiscountSettings, TaxMethod } from '../../../../core/models/settings/settings';
import { SettingsService } from '../../../../core/service/settings.service';

@Component({
  selector: 'app-settings-tax-discount',
  standalone: false,
  templateUrl: './tax-discount.html',
  styleUrl: './tax-discount.scss',
})
export class SettingsTaxDiscount {
  protected readonly settings = inject(SettingsService);
  protected readonly copy = settingsCopy;

  protected draft(): TaxDiscountSettings {
    return this.settings.sectionDraft() as TaxDiscountSettings;
  }

  protected errors(): Record<string, string> {
    return this.settings.sectionErrors();
  }

  protected sectionTitle(): string {
    return settingsSections.find((section) => section.id === 'taxDiscount')?.title ?? '';
  }

  protected toggle(field: keyof TaxDiscountSettings, checked: boolean): void {
    this.settings.patchDraft({ [field]: checked });
  }

  protected patchText(field: keyof TaxDiscountSettings, value: string): void {
    this.settings.patchDraft({ [field]: value });
  }

  protected setTaxRate(value: string): void {
    this.settings.patchDraft({ taxRate: Number(value) });
  }

  protected setTaxMethod(value: string): void {
    this.settings.patchDraft({ taxMethod: value as TaxMethod });
  }

  protected setDiscountType(value: string): void {
    this.settings.patchDraft({ discountType: value as DiscountType });
  }

  protected setMaxLimit(value: string): void {
    this.settings.patchDraft({ maxDiscountLimitValue: Number(value) });
  }

  protected discountsDisabled(): boolean {
    return this.draft().discountsEnabled === false;
  }
}