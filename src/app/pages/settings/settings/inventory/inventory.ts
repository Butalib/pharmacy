import { Component, inject } from '@angular/core';
import { settingsCopy, settingsSections } from '../../../../core/models/settings/copy';
import { InventorySettings } from '../../../../core/models/settings/settings';
import { SettingsService } from '../../../../core/service/settings.service';

@Component({
  selector: 'app-settings-inventory',
  standalone: false,
  templateUrl: './inventory.html',
  styleUrl: './inventory.scss',
})
export class SettingsInventory {
  protected readonly settings = inject(SettingsService);
  protected readonly copy = settingsCopy;

  protected draft(): InventorySettings {
    return this.settings.sectionDraft() as InventorySettings;
  }

  protected errors(): Record<string, string> {
    return this.settings.sectionErrors();
  }

  protected sectionTitle(): string {
    return settingsSections.find((section) => section.id === 'inventory')?.title ?? '';
  }

  protected toggle(field: keyof InventorySettings, checked: boolean): void {
    this.settings.patchDraft({ [field]: checked });
  }

  protected setInteger(field: 'defaultReorderLevel' | 'd30' | 'd60' | 'd90', value: string): void {
    this.settings.patchDraft({ [field]: Number(value) });
  }
}