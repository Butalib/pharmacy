import { Component, input, output } from '@angular/core';
import { settingsCopy, settingsSections } from '../../../../core/models/settings/copy';
import { SettingsSectionKey } from '../../../../core/models/settings/settings';

@Component({
  selector: 'app-settings-sidebar',
  standalone: false,
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class SettingsSidebar {
  protected readonly copy = settingsCopy;
  protected readonly sections = settingsSections;

  readonly activeSection = input.required<SettingsSectionKey>();
  readonly dirty = input(false);
  readonly lastSaved = input('');
  readonly sectionPicked = output<SettingsSectionKey>();

  protected pick(section: SettingsSectionKey): void {
    this.sectionPicked.emit(section);
  }
}
