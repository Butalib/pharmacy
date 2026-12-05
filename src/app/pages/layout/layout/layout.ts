import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-layout',
  standalone: false,
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
})
export class Layout {
  private readonly route = inject(ActivatedRoute);
  private readonly menu = signal(false);

  protected pageTitle(): string {
    return this.route.firstChild?.snapshot.data['title'] ?? '';
  }

  protected menuOpen(): boolean {
    return this.menu();
  }

  toggleMenu(): void {
    this.menu.update((open) => !open);
  }

  closeMenu(): void {
    this.menu.set(false);
  }
}
