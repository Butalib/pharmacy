import { Component, computed, inject, input, output } from '@angular/core';
import { SidebarGroup, sidebarGroups } from '../../../../core/models/layout/sidebar';
import { AuthService } from '../../../../core/service/auth.service';

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  private readonly auth = inject(AuthService);
  readonly open = input(false);
  readonly closed = output<void>();

  protected readonly groups = computed(() => this.visibleGroups());

  protected glyph(file: string): string {
    return `url("${file}")`;
  }

  closeMenu(): void {
    this.closed.emit();
  }

  private visibleGroups(): readonly SidebarGroup[] {
    const owner = this.auth.isOwner();
    return sidebarGroups
      .map((group) => ({
        ...group,
        links: group.links.filter((link) => owner || !link.ownerOnly),
      }))
      .filter((group) => group.links.length > 0);
  }
}
