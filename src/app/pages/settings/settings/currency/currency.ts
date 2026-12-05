import { Component, inject } from '@angular/core';
import { settingsCopy, settingsSections } from '../../../../core/models/settings/copy';
import { CurrencySettings, SymbolPosition } from '../../../../core/models/settings/settings';
import { SettingsService } from '../../../../core/service/settings.service';

@Component({
  selector: 'app-settings-currency',
  standalone: false,
  templateUrl: './currency.html',
  styleUrl: './currency.scss',
})
export class SettingsCurrency {
  protected readonly settings = inject(SettingsService);
  protected readonly copy = settingsCopy;

  protected draft(): CurrencySettings {
    return this.settings.sectionDraft() as CurrencySettings;
  }

  protected errors(): Record<string, string> {
    return this.settings.sectionErrors();
  }

  protected sectionTitle(): string {
    return settingsSections.find((section) => section.id === 'currency')?.title ?? '';
  }

  protected patch<K extends keyof CurrencySettings>(field: K, value: CurrencySettings[K]): void {
    this.settings.patchDraft({ [field]: value } as Record<string, unknown>);
  }

  protected toggleThousands(checked: boolean): void {
    this.settings.patchDraft({ useThousandsSeparator: checked });
  }

  protected setPrecision(value: string): void {
    const precision = Number(value) as 0 | 2 | 3;
    this.settings.patchDraft({ decimalPrecision: precision });
  }

  protected setSymbolPosition(field: 'symbolPositionEn' | 'symbolPositionAr', value: string): void {
    this.settings.patchDraft({ [field]: value as SymbolPosition });
  }

  protected formatSample(amount: number): string {
    return this.settings.formatCurrencySample(amount);
  }
}