import { Component, inject } from '@angular/core';
import { settingsCopy, settingsSections } from '../../../../core/models/settings/copy';
import { BarcodeSettings, ScannerTermination } from '../../../../core/models/settings/settings';
import { SettingsService } from '../../../../core/service/settings.service';

@Component({
  selector: 'app-settings-barcode',
  standalone: false,
  templateUrl: './barcode.html',
  styleUrl: './barcode.scss',
})
export class SettingsBarcode {
  protected readonly settings = inject(SettingsService);
  protected readonly copy = settingsCopy;

  protected draft(): BarcodeSettings {
    return this.settings.sectionDraft() as BarcodeSettings;
  }

  protected errors(): Record<string, string> {
    return this.settings.sectionErrors();
  }

  protected sectionTitle(): string {
    return settingsSections.find((section) => section.id === 'barcode')?.title ?? '';
  }

  protected toggle(field: keyof BarcodeSettings, checked: boolean): void {
    this.settings.patchDraft({ [field]: checked });
  }

  protected setTermination(value: string): void {
    this.settings.patchDraft({ scannerTermination: value as ScannerTermination });
  }

  protected setMinLength(value: string): void {
    this.settings.patchDraft({ minBarcodeLength: Number(value) });
  }
}