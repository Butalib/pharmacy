import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { settingsCopy, settingsSections } from '../../../../core/models/settings/copy';
import { PharmacyProfileSettings } from '../../../../core/models/settings/settings';
import { SettingsService } from '../../../../core/service/settings.service';

@Component({
  selector: 'app-settings-profile',
  standalone: false,
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class SettingsProfile {
  protected readonly settings = inject(SettingsService);
  protected readonly copy = settingsCopy;
  protected logoUploadError = '';

  private readonly logoFileInput = viewChild<ElementRef<HTMLInputElement>>('logoFile');

  protected draft(): PharmacyProfileSettings {
    return this.settings.sectionDraft() as PharmacyProfileSettings;
  }

  protected errors(): Record<string, string> {
    return this.settings.sectionErrors();
  }

  protected sectionTitle(): string {
    return settingsSections.find((section) => section.id === 'profile')?.title ?? '';
  }

  protected patch(field: keyof PharmacyProfileSettings, value: string): void {
    this.settings.patchDraft({ [field]: value });
  }

  protected triggerLogoUpload(): void {
    this.logoFileInput()?.nativeElement.click();
  }

  protected async onLogoSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.logoUploadError = '';
    const result = await this.settings.readLogoFile(file);
    if (!result.ok) {
      this.logoUploadError = result.message;
      return;
    }
    this.settings.patchDraft({ logoDataUrl: result.dataUrl });
  }

  protected removeLogo(): void {
    this.logoUploadError = '';
    this.settings.patchDraft({ logoDataUrl: '' });
  }
}