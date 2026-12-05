import { Component, input, output } from '@angular/core';
import { settingsCopy } from '../../../../core/models/settings/copy';

@Component({
  selector: 'app-settings-footer',
  standalone: false,
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
})
export class SettingsFooter {
  protected readonly copy = settingsCopy;

  readonly dirty = input(false);
  readonly saving = input(false);
  readonly resetRequested = output<void>();
  readonly cancelRequested = output<void>();
  readonly saveRequested = output<void>();
}
