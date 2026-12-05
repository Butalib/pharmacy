import { Component, input, output } from '@angular/core';
import { SidebarGroup, sidebarGroups } from '../../../../core/models/layout/sidebar';

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  readonly open = input(false);
  readonly closed = output<void>();
  protected readonly groups: readonly SidebarGroup[] = sidebarGroups;

  protected glyph(file: string): string {
    return `url("${file}")`;
  }

  closeMenu(): void {
    this.closed.emit();
  }
}
