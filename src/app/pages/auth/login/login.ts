import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FailureKind, SessionKind } from '../../../core/models/auth/login-state';
import { LoginCopy, LoginLanguage, PHARMACY_VERSION, loginCopy } from '../../../core/models/auth/login-copy';
import { PreviewAccount, SignInRequest, SignedInPerson } from '../../../core/models/auth/sign-in';
import {
  AuthService,
  InactiveAccount,
  InvalidCredentials,
  MissingCredentials,
  OfflineSignIn,
} from '../../../core/service/auth.service';

const LANGUAGE_KEY = 'pharmacy.auth.language';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnInit {
  protected readonly version = PHARMACY_VERSION;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly previews = this.auth.previewAccounts();
  protected readonly identifier = signal('');
  protected readonly password = signal('');
  protected readonly rememberMe = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly demoOpen = signal(false);
  protected readonly language = signal<LoginLanguage>('en');
  protected readonly submitting = signal(false);
  protected readonly identifierMissing = signal(false);
  protected readonly passwordMissing = signal(false);
  private readonly failureKind = signal<FailureKind>('');
  protected readonly sessionKind = signal<SessionKind>('');
  private readonly person = signal<SignedInPerson | null>(null);
  protected readonly copy = computed(() => loginCopy(this.language()));
  protected readonly direction = computed(() => this.readingDirection(this.language()));
  protected readonly passwordInputType = computed(() => this.passwordType(this.passwordVisible()));
  protected readonly passwordToggleLabel = computed(() => this.passwordLabel(this.passwordVisible(), this.copy()));
  protected readonly oppositeLanguageLabel = computed(() => this.languageButton(this.language()));
  protected readonly identifierMessage = computed(() => this.missingIdentifier(this.identifierMissing(), this.copy()));
  protected readonly passwordMessage = computed(() => this.missingPassword(this.passwordMissing(), this.copy()));
  protected readonly identifierInvalid = computed(() => this.identifierMessage().length > 0);
  protected readonly passwordInvalid = computed(() => this.passwordMessage().length > 0);
  protected readonly failureMessage = computed(() => this.failureText(this.failureKind(), this.copy()));
  protected readonly failureOffersRetry = computed(() => this.failureKind() === 'offline');
  protected readonly sessionMessage = computed(() => this.sessionText(this.sessionKind(), this.copy()));
  protected readonly sessionTone = computed(() => this.toneFor(this.sessionKind()));
  protected readonly signedInMessage = computed(() => this.formatPerson(this.person(), this.copy()));

  ngOnInit(): void {
    this.language.set(this.readLanguage());
    this.identifier.set(this.auth.rememberedIdentifier());
    void this.restore();
  }

  updateIdentifier(value: string): void {
    this.identifier.set(value);
    this.identifierMissing.set(false);
    this.clearBanners();
  }

  updatePassword(value: string): void {
    this.password.set(value);
    this.passwordMissing.set(false);
    this.clearBanners();
  }

  updateRememberMe(remember: boolean): void {
    this.rememberMe.set(remember);
  }

  togglePassword(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  toggleLanguage(): void {
    const next = this.otherLanguage(this.language());
    this.language.set(next);
    this.saveLanguage(next);
  }

  toggleDemo(): void {
    this.demoOpen.update((open) => !open);
  }

  fill(account: PreviewAccount): void {
    this.identifier.set(account.username);
    this.password.set(account.secret);
    this.identifierMissing.set(false);
    this.passwordMissing.set(false);
    this.clearBanners();
  }

  roleLabel(account: PreviewAccount): string {
    if (account.owner) return this.copy().ownerRole;
    return this.employeeRole(account);
  }

  submitFromForm(event: Event): void {
    event.preventDefault();
    this.submit();
  }

  retry(): void {
    this.submit();
  }

  private submit(): void {
    if (this.submitting()) return;
    this.submitting.set(true);
    void this.send();
  }

  private async restore(): Promise<void> {
    try {
      await this.showStoredSession();
    } catch (error: unknown) {
      this.showRejection(error);
    }
  }

  private async showStoredSession(): Promise<void> {
    const banner = await this.auth.dropClosedSession();
    this.sessionKind.set(banner ?? '');
    this.person.set(this.auth.signedInPerson());
  }

  private async send(): Promise<void> {
    this.clearOutcome();
    try {
      await this.auth.signIn(this.credentials());
      this.accept();
    } catch (error: unknown) {
      this.showRejection(error);
    } finally {
      this.submitting.set(false);
    }
  }

  private accept(): void {
    this.password.set('');
    this.passwordVisible.set(false);
    this.person.set(this.auth.signedInPerson());
    void this.router.navigateByUrl('/pos');
  }

  private showRejection(error: unknown): void {
    if (error instanceof MissingCredentials) {
      this.identifierMissing.set(error.identifierMissing);
      this.passwordMissing.set(error.passwordMissing);
      return;
    }
    this.failureKind.set(this.kindFor(error));
  }

  private kindFor(error: unknown): FailureKind {
    if (error instanceof InvalidCredentials) return 'invalid';
    if (error instanceof InactiveAccount) return 'inactive';
    if (error instanceof OfflineSignIn) return 'offline';
    return 'unexpected';
  }

  private credentials(): SignInRequest {
    return {
      identifier: this.identifier(),
      password: this.password(),
      rememberMe: this.rememberMe(),
    };
  }

  private clearOutcome(): void {
    this.identifierMissing.set(false);
    this.passwordMissing.set(false);
    this.sessionKind.set('');
    this.clearBanners();
  }

  private clearBanners(): void {
    this.failureKind.set('');
    this.person.set(null);
  }

  private employeeRole(account: PreviewAccount): string {
    const status = account.active ? this.copy().activeStatus : this.copy().inactiveStatus;
    return `${this.copy().employeeRole} (${status})`;
  }

  private readingDirection(language: LoginLanguage): 'ltr' | 'rtl' {
    if (language === 'ar') return 'rtl';
    return 'ltr';
  }

  private passwordType(visible: boolean): 'text' | 'password' {
    if (visible) return 'text';
    return 'password';
  }

  private passwordLabel(visible: boolean, copy: LoginCopy): string {
    if (visible) return copy.hidePassword;
    return copy.showPassword;
  }

  private otherLanguage(language: LoginLanguage): LoginLanguage {
    if (language === 'ar') return 'en';
    return 'ar';
  }

  private languageButton(language: LoginLanguage): string {
    if (language === 'ar') return 'EN';
    return 'عربي';
  }

  private missingIdentifier(missing: boolean, copy: LoginCopy): string {
    if (!missing) return '';
    return copy.emptyIdentifier;
  }

  private missingPassword(missing: boolean, copy: LoginCopy): string {
    if (!missing) return '';
    return copy.emptyPassword;
  }

  private failureText(kind: FailureKind, copy: LoginCopy): string {
    if (kind === 'invalid') return copy.invalidCredentials;
    if (kind === 'inactive') return copy.inactiveAccount;
    if (kind === 'offline') return copy.network;
    if (kind === 'unexpected') return copy.unexpected;
    return '';
  }

  private sessionText(kind: SessionKind, copy: LoginCopy): string {
    if (kind === 'expired') return copy.sessionExpired;
    if (kind === 'deactivated') return copy.accountDeactivated;
    return '';
  }

  private toneFor(kind: SessionKind): 'warning' | 'danger' {
    if (kind === 'expired') return 'warning';
    return 'danger';
  }

  private formatPerson(person: SignedInPerson | null, copy: LoginCopy): string {
    if (!person) return '';
    return `${copy.signedInPrefix} ${this.personName(person, copy)}`;
  }

  private personName(person: SignedInPerson, copy: LoginCopy): string {
    if (copy.language === 'ar') return person.nameAr;
    return person.nameEn;
  }

  private readLanguage(): LoginLanguage {
    try {
      return this.knownLanguage(localStorage.getItem(LANGUAGE_KEY));
    } catch {
      return 'en';
    }
  }

  private saveLanguage(language: LoginLanguage): void {
    try {
      localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      return;
    }
  }

  private knownLanguage(value: string | null): LoginLanguage {
    if (value === 'ar') return 'ar';
    return 'en';
  }
}
