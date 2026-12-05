import { Component, inject } from '@angular/core';
import { settingsCopy, settingsSections } from '../../../../core/models/settings/copy';
import {
  PageOrientation,
  PaperSize,
  PrintBehavior,
  PrinterOption,
  PrintingSettings,
} from '../../../../core/models/settings/settings';
import { SettingsService } from '../../../../core/service/settings.service';

@Component({
  selector: 'app-settings-printing',
  standalone: false,
  templateUrl: './printing.html',
  styleUrl: './printing.scss',
})
export class SettingsPrinting {
  protected readonly settings = inject(SettingsService);
  protected readonly copy = settingsCopy;

  protected draft(): PrintingSettings {
    return this.settings.sectionDraft() as PrintingSettings;
  }

  protected errors(): Record<string, string> {
    return this.settings.sectionErrors();
  }

  protected sectionTitle(): string {
    return settingsSections.find((section) => section.id === 'printing')?.title ?? '';
  }

  protected selectedPrinter(): PrinterOption | undefined {
    return this.settings.printers.find((printer) => printer.id === this.draft().defaultPrinterId);
  }

  protected isA4Paper(): boolean {
    return this.draft().paperSize === 'a4';
  }

  protected setPrinter(id: string): void {
    this.settings.patchDraft({ defaultPrinterId: id });
  }

  protected setPaperSize(value: string): void {
    const paperSize = value as PaperSize;
    const patch: Partial<PrintingSettings> = { paperSize };
    if (paperSize !== 'a4' && this.draft().orientation === 'landscape') {
      patch.orientation = 'portrait';
    }
    this.settings.patchDraft(patch as Record<string, unknown>);
  }

  protected setOrientation(value: string): void {
    this.settings.patchDraft({ orientation: value as PageOrientation });
  }

  protected setBehavior(value: string): void {
    this.settings.patchDraft({ defaultBehavior: value as PrintBehavior });
  }

  protected toggle(field: keyof PrintingSettings, checked: boolean): void {
    this.settings.patchDraft({ [field]: checked });
  }

  protected openTestPrint(): void {
    this.settings.openTestPrint();
  }

  protected printerHint(): string {
    const printer = this.selectedPrinter();
    if (!printer) return '';
    if (printer.status === 'unavailable') return this.copy.printerUnavailableHint;
    return `${this.copy.printerConnectedHint} (${printer.supportedSizes.join(', ')})`;
  }
}