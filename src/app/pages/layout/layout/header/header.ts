import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { HeaderAlert, headerAlerts, headerEmptyAlerts } from '../../../../core/models/layout/header';
import { AuthService } from '../../../../core/service/auth.service';

@Component({
  selector: 'app-header',
  standalone: false,
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  private readonly auth = inject(AuthService);
  private readonly tray = signal('');
  private readonly dateText = signal(this.dateOf(new Date()));
  private readonly timeText = signal(this.timeOf(new Date()));
  readonly title = input('');
  readonly menuOpen = input(false);
  readonly menuToggled = output<void>();
  protected readonly alerts: readonly HeaderAlert[] = headerAlerts;
  protected readonly emptyAlerts = headerEmptyAlerts;

  constructor() {
    const timer = setInterval(() => this.tick(), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected dateLabel(): string {
    return this.dateText();
  }

  protected timeLabel(): string {
    return this.timeText();
  }

  protected alertsOpen(): boolean {
    return this.tray() === 'alerts';
  }

  protected accountOpen(): boolean {
    return this.tray() === 'account';
  }

  protected personName(): string {
    return this.auth.signedInPerson()?.nameAr ?? '';
  }

  protected initials(): string {
    return this.mark(this.personName());
  }

  protected owner(): boolean {
    return this.auth.signedInPerson()?.owner === true;
  }

  protected personRole(): string {
    if (this.owner()) return 'المالك';
    return 'موظف';
  }

  protected personHandle(): string {
    const username = this.auth.signedInPerson()?.username ?? '';
    if (username.length === 0) return '';
    return `@${username}`;
  }

  toggleAlerts(): void {
    this.tray.update((current) => this.otherTray(current, 'alerts'));
  }

  toggleAccount(): void {
    this.tray.update((current) => this.otherTray(current, 'account'));
  }

  private tick(): void {
    const now = new Date();
    this.dateText.set(this.dateOf(now));
    this.timeText.set(this.timeOf(now));
  }

  private dateOf(now: Date): string {
    return now.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: '2-digit' });
  }

  private timeOf(now: Date): string {
    return now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  }

  private mark(name: string): string {
    return name.replace(/^د\.\s*/, '').trim().slice(0, 2);
  }

  private otherTray(current: string, next: string): string {
    if (current === next) return '';
    return next;
  }
}
