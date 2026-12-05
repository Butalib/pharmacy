import { Service } from '@angular/core';
import { PharmacyAccount, StoredSession } from '../models/auth/account';
import { PreviewAccount, SessionBanner, SignInRequest, SignedInPerson } from '../models/auth/sign-in';

const SESSION_KEY = 'pharmacy.auth.session';
const REMEMBER_KEY = 'pharmacy.auth.remembered-identifier';
const PEPPER = 'alshifa_care_v1';
const HOUR_MS = 3_600_000;
const TEMPORARY_MS = 8 * HOUR_MS;
const REMEMBERED_MS = 7 * 24 * HOUR_MS;

const ACCOUNTS: readonly PharmacyAccount[] = [
  {
    id: 'emp-01',
    username: 'omar.hassan',
    email: 'omar@alshifacare.eg',
    nameEn: 'Dr. Omar Hassan',
    nameAr: 'د. عمر حسن',
    secret: 'Owner@2026',
    salt: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
    owner: true,
    active: true,
  },
  {
    id: 'emp-02',
    username: 'sara.elmasry',
    email: 'sara@alshifacare.eg',
    nameEn: 'Dr. Sara El-Masry',
    nameAr: 'د. سارة المصري',
    secret: 'Staff@2026',
    salt: 'b2c3d4e5f60718293a4b5c6d7e8f9011',
    owner: false,
    active: true,
  },
  {
    id: 'emp-04',
    username: 'mona.tarek',
    email: 'mona@alshifacare.eg',
    nameEn: 'Mona Tarek',
    nameAr: 'منى طارق',
    secret: 'Staff@2026',
    salt: 'd4e5f60718293a4b5c6d7e8f90112233',
    owner: false,
    active: false,
  },
];

@Service()
export class AuthService {
  previewAccounts(): readonly PreviewAccount[] {
    return ACCOUNTS.map((account) => this.preview(account));
  }

  rememberedIdentifier(): string {
    return this.readKey(localStorage, REMEMBER_KEY);
  }

  signedInPerson(): SignedInPerson | null {
    const session = this.readSession();
    if (!this.isLive(session)) return null;
    return this.person(session);
  }

  isOwner(): boolean {
    return this.signedInPerson()?.owner === true;
  }

  async sessionIsOpen(): Promise<boolean> {
    const session = this.readSession();
    if (!this.isLive(session)) return false;
    return this.accountIsActive(session);
  }

  async signIn(request: SignInRequest): Promise<void> {
    this.rejectIncomplete(request);
    this.rejectOffline();
    const account = await this.matchedAccount(request);
    this.rejectInactive(account);
    this.openSession(account, request);
  }

  async dropClosedSession(): Promise<SessionBanner | null> {
    const session = this.readSession();
    if (!session) return null;
    if (!this.isLive(session)) return this.closeWith('expired');
    return this.bannerFor(this.findById(session.userId));
  }

  private preview(account: PharmacyAccount): PreviewAccount {
    return {
      id: account.id,
      username: account.username,
      nameEn: account.nameEn,
      secret: account.secret,
      owner: account.owner,
      active: account.active,
    };
  }

  private person(session: StoredSession): SignedInPerson {
    const account = this.findById(session.userId);
    return {
      nameEn: session.nameEn,
      nameAr: session.nameAr,
      username: account?.username ?? '',
      owner: account?.owner === true,
    };
  }

  private accountIsActive(session: StoredSession): boolean {
    return this.findById(session.userId)?.active === true;
  }

  private rejectIncomplete(request: SignInRequest): void {
    const identifierMissing = request.identifier.trim().length === 0;
    const passwordMissing = request.password.length === 0;
    if (!identifierMissing && !passwordMissing) return;
    throw new MissingCredentials(identifierMissing, passwordMissing);
  }

  private rejectOffline(): void {
    if (navigator.onLine) return;
    throw new OfflineSignIn();
  }

  private async matchedAccount(request: SignInRequest): Promise<PharmacyAccount> {
    const account = this.findByIdentifier(request.identifier);
    if (!account) throw new InvalidCredentials();
    if (!(await this.passwordMatches(account, request.password))) throw new InvalidCredentials();
    return account;
  }

  private rejectInactive(account: PharmacyAccount): void {
    if (account.active) return;
    throw new InactiveAccount();
  }

  private openSession(account: PharmacyAccount, request: SignInRequest): void {
    if (request.rememberMe) {
      this.remember(account);
      return;
    }
    this.keepForTab(account);
  }

  private findByIdentifier(identifier: string): PharmacyAccount | undefined {
    const cleaned = identifier.trim().toLowerCase();
    return ACCOUNTS.find((account) => this.sameIdentity(account, cleaned));
  }

  private sameIdentity(account: PharmacyAccount, identifier: string): boolean {
    return account.username === identifier || account.email === identifier;
  }

  private findById(accountId: string): PharmacyAccount | undefined {
    return ACCOUNTS.find((account) => account.id === accountId);
  }

  private async passwordMatches(account: PharmacyAccount, password: string): Promise<boolean> {
    const expected = await this.digest(account.salt, account.secret);
    const actual = await this.digest(account.salt, password);
    return this.sameHex(expected, actual);
  }

  private async digest(salt: string, secret: string): Promise<string> {
    try {
      return await this.encode(this.material(salt, secret));
    } catch (cause) {
      throw new SignInFailed(cause);
    }
  }

  private material(salt: string, secret: string): string {
    return `${salt}::${PEPPER}::${secret}`;
  }

  private async encode(text: string): Promise<string> {
    const bytes = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return this.hexBytes(new Uint8Array(digest));
  }

  private hexBytes(bytes: Uint8Array): string {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  private sameHex(expected: string, actual: string): boolean {
    if (expected.length !== actual.length) return false;
    return this.difference(expected, actual) === 0;
  }

  private difference(expected: string, actual: string): number {
    let difference = 0;
    for (let index = 0; index < expected.length; index += 1) {
      difference |= expected.charCodeAt(index) ^ actual.charCodeAt(index);
    }
    return difference;
  }

  private remember(account: PharmacyAccount): void {
    this.write(localStorage, this.rememberedRecord(account));
    this.remove(sessionStorage, SESSION_KEY);
    this.put(localStorage, REMEMBER_KEY, account.username);
  }

  private keepForTab(account: PharmacyAccount): void {
    this.write(sessionStorage, this.temporaryRecord(account));
    this.remove(localStorage, SESSION_KEY);
    this.remove(localStorage, REMEMBER_KEY);
  }

  private rememberedRecord(account: PharmacyAccount): StoredSession {
    return this.sessionRecord(account, Date.now() + REMEMBERED_MS, true);
  }

  private temporaryRecord(account: PharmacyAccount): StoredSession {
    return this.sessionRecord(account, Date.now() + TEMPORARY_MS, false);
  }

  private sessionRecord(account: PharmacyAccount, expiresAt: number, rememberMe: boolean): StoredSession {
    return {
      userId: account.id,
      nameEn: account.nameEn,
      nameAr: account.nameAr,
      rememberMe,
      expiresAt,
    };
  }

  private bannerFor(account: PharmacyAccount | undefined): SessionBanner | null {
    if (!account) return this.closeWith('expired');
    if (!account.active) return this.closeWith('deactivated');
    return null;
  }

  private closeWith(banner: SessionBanner): SessionBanner {
    this.closeSession();
    return banner;
  }

  private readSession(): StoredSession | null {
    const raw = this.readText();
    if (raw.length === 0) return null;
    const session = this.parse(raw);
    if (session) return session;
    this.closeSession();
    return null;
  }

  private isLive(session: StoredSession | null): session is StoredSession {
    if (!session) return false;
    return session.expiresAt > Date.now();
  }

  private readText(): string {
    const fromTab = this.readKey(sessionStorage, SESSION_KEY);
    if (fromTab.length > 0) return fromTab;
    return this.readKey(localStorage, SESSION_KEY);
  }

  private parse(raw: string): StoredSession | null {
    try {
      return this.asSession(JSON.parse(raw));
    } catch {
      return null;
    }
  }

  private asSession(value: unknown): StoredSession | null {
    if (!this.isSession(value)) return null;
    return value;
  }

  private isSession(value: unknown): value is StoredSession {
    if (typeof value !== 'object' || value === null) return false;
    const record = value as Record<string, unknown>;
    return (
      typeof record['userId'] === 'string' &&
      typeof record['nameEn'] === 'string' &&
      typeof record['nameAr'] === 'string' &&
      typeof record['rememberMe'] === 'boolean' &&
      typeof record['expiresAt'] === 'number'
    );
  }

  private write(storage: Storage, session: StoredSession): void {
    this.put(storage, SESSION_KEY, JSON.stringify(session));
  }

  private put(storage: Storage, key: string, value: string): void {
    try {
      storage.setItem(key, value);
    } catch (cause) {
      throw new SignInFailed(cause);
    }
  }

  private readKey(storage: Storage, key: string): string {
    try {
      return storage.getItem(key) ?? '';
    } catch {
      return '';
    }
  }

  private remove(storage: Storage, key: string): void {
    try {
      storage.removeItem(key);
    } catch {
      return;
    }
  }

  private closeSession(): void {
    this.remove(sessionStorage, SESSION_KEY);
    this.remove(localStorage, SESSION_KEY);
  }
}

export class MissingCredentials extends Error {
  constructor(
    readonly identifierMissing: boolean,
    readonly passwordMissing: boolean,
  ) {
    super('Sign-in rejected because required credentials were missing.');
    this.name = 'MissingCredentials';
  }
}

export class InvalidCredentials extends Error {
  constructor() {
    super('Sign-in rejected because the credentials did not match an account.');
    this.name = 'InvalidCredentials';
  }
}

export class InactiveAccount extends Error {
  constructor() {
    super('Sign-in rejected because the account is inactive.');
    this.name = 'InactiveAccount';
  }
}

export class OfflineSignIn extends Error {
  constructor() {
    super('Sign-in rejected because the browser is offline.');
    this.name = 'OfflineSignIn';
  }
}

export class SignInFailed extends Error {
  constructor(cause: unknown) {
    super('Sign-in rejected because credential verification failed.', { cause });
    this.name = 'SignInFailed';
  }
}
