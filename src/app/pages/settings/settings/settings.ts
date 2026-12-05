import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { settingsCopy } from '../../../core/models/settings/copy';
import {
  SettingsSectionKey,
  isSettingsSectionKey,
} from '../../../core/models/settings/settings';
import { AuthService } from '../../../core/service/auth.service';
import { SettingsService } from '../../../core/service/settings.service';

@Component({
  selector: 'app-settings',
  standalone: false,
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly settings = inject(SettingsService);
  protected readonly copy = settingsCopy;

  protected leaveOpen = false;
  protected pendingSection: SettingsSectionKey | null = null;
  protected saveMessage = '';
  protected saveError = '';

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const section = params.get('section') ?? 'profile';
      if (!isSettingsSectionKey(section)) {
        void this.router.navigateByUrl('/settings/profile', { replaceUrl: true });
        return;
      }
      if (this.settings.activeSection() !== section || !this.settings.isDirty()) {
        this.settings.openSection(section);
        this.saveMessage = '';
        this.saveError = '';
      }
    });
  }

  protected isOwner(): boolean {
    return this.auth.signedInPerson()?.owner === true;
  }

  protected activeSection(): SettingsSectionKey {
    return this.settings.activeSection();
  }

  requestSection(section: SettingsSectionKey): void {
    if (section === this.activeSection()) return;
    if (this.settings.isDirty()) {
      this.pendingSection = section;
      this.leaveOpen = true;
      return;
    }
    void this.router.navigateByUrl(`/settings/${section}`);
  }

  confirmDiscard(): void {
    const next = this.pendingSection;
    this.leaveOpen = false;
    this.pendingSection = null;
    if (!next) return;
    this.settings.openSection(next);
    void this.router.navigateByUrl(`/settings/${next}`);
  }

  closeLeaveModal(): void {
    this.leaveOpen = false;
    this.pendingSection = null;
  }

  resetDefaults(): void {
    this.settings.resetSectionDefaults();
    this.saveMessage = this.copy.resetToast;
    this.saveError = '';
  }

  cancelDraft(): void {
    this.settings.cancelDraft();
    this.saveMessage = '';
    this.saveError = '';
  }

  saveSection(): void {
    const result = this.settings.saveSection();
    if (!result.ok) {
      this.saveError = result.message || this.copy.errValidationFailed;
      this.saveMessage = '';
      return;
    }
    this.saveError = '';
    this.saveMessage = this.copy.savedToast;
  }

  closeTestPrint(): void {
    this.settings.closeTestPrint();
  }
}
