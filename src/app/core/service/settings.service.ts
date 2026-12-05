import { Service, computed, inject, signal } from '@angular/core';
import { settingsCopy } from '../models/settings/copy';
import {
  BarcodeSettings,
  CurrencySettings,
  InventorySettings,
  InvoicePreviewType,
  InvoiceSettings,
  PharmacyProfileSettings,
  PharmacySettings,
  PrintingSettings,
  SectionDraft,
  SectionErrors,
  SettingsSaveResult,
  SettingsSectionKey,
  TaxDiscountSettings,
} from '../models/settings/settings';
import { AVAILABLE_PRINTERS, createDefaultSettings } from '../models/settings/settings-seed';
import { AuthService } from './auth.service';

const STORAGE_KEY = 'pharmacy.settings.v1';
const LOGO_MAX_BYTES = 500 * 1024;

@Service()
export class SettingsService {
  private readonly auth = inject(AuthService);
  private readonly stored = signal<PharmacySettings>(this.readStored());
  private readonly section = signal<SettingsSectionKey>('profile');
  private readonly draft = signal<SectionDraft>(this.cloneSection('profile'));
  private readonly errors = signal<SectionErrors>({});
  private readonly dirty = signal(false);
  private readonly saving = signal(false);
  private readonly invoicePreview = signal<InvoicePreviewType>('sales');
  private readonly testPrintOpen = signal(false);

  readonly settings = computed(() => this.stored());
  readonly activeSection = computed(() => this.section());
  readonly sectionDraft = computed(() => this.draft());
  readonly sectionErrors = computed(() => this.errors());
  readonly isDirty = computed(() => this.dirty());
  readonly isSaving = computed(() => this.saving());
  readonly invoicePreviewType = computed(() => this.invoicePreview());
  readonly isTestPrintOpen = computed(() => this.testPrintOpen());
  readonly printers = AVAILABLE_PRINTERS;
  readonly copy = settingsCopy;

  openSection(section: SettingsSectionKey): void {
    this.section.set(section);
    this.draft.set(this.cloneSection(section));
    this.errors.set({});
    this.dirty.set(false);
    if (section === 'invoice') this.invoicePreview.set('sales');
  }

  patchDraft(patch: Record<string, unknown>): void {
    this.draft.update((current) => ({ ...current, ...patch }) as SectionDraft);
    this.dirty.set(true);
  }

  patchNestedDraft(group: 'salesReceipt' | 'purchaseInvoice', patch: Record<string, unknown>): void {
    const current = this.draft() as InvoiceSettings;
    this.draft.set({
      ...current,
      [group]: { ...current[group], ...patch },
    });
    this.dirty.set(true);
  }

  setInvoicePreviewType(type: InvoicePreviewType): void {
    this.invoicePreview.set(type);
  }

  openTestPrint(): void {
    this.testPrintOpen.set(true);
  }

  closeTestPrint(): void {
    this.testPrintOpen.set(false);
  }

  cancelDraft(): void {
    this.draft.set(this.cloneSection(this.section()));
    this.errors.set({});
    this.dirty.set(false);
  }

  resetSectionDefaults(): void {
    const defaults = createDefaultSettings();
    const key = this.section();
    this.draft.set(this.cloneFrom(defaults, key));
    this.errors.set({});
    this.dirty.set(true);
  }

  saveSection(): SettingsSaveResult {
    const person = this.auth.signedInPerson();
    if (!person?.owner) {
      return { ok: false, message: settingsCopy.unauthorized };
    }

    this.saving.set(true);
    const key = this.section();
    const payload = this.draft();
    const validation = this.validateSection(key, payload);
    if (!validation.valid) {
      this.errors.set(validation.errors);
      this.saving.set(false);
      return {
        ok: false,
        errors: validation.errors,
        message: settingsCopy.errValidationFailed,
      };
    }

    const next = this.mergeSection(this.stored(), key, payload, person.nameAr || person.nameEn);
    const persisted = this.persist(next);
    this.saving.set(false);
    if (!persisted.ok) return persisted;

    this.stored.set(persisted.settings!);
    this.draft.set(this.cloneSection(key));
    this.errors.set({});
    this.dirty.set(false);
    return persisted;
  }

  async readLogoFile(file: File): Promise<{ ok: true; dataUrl: string } | { ok: false; message: string }> {
    if (file.size > LOGO_MAX_BYTES) {
      return { ok: false, message: settingsCopy.logoTooLarge };
    }
    const dataUrl = await this.fileToDataUrl(file);
    if (!this.sanitizeImageDataUrl(dataUrl)) {
      return { ok: false, message: settingsCopy.errInvalidLogo };
    }
    return { ok: true, dataUrl };
  }

  formatCurrencySample(amount = 1250): string {
    const currency = this.draft() as CurrencySettings;
    const precision = currency.decimalPrecision ?? 2;
    const raw = amount.toFixed(precision);
    const formatted = currency.useThousandsSeparator
      ? raw.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      : raw;
    const symbol = currency.currencySymbolAr || 'ج.م';
    return currency.symbolPositionAr === 'before' ? `${symbol} ${formatted}` : `${formatted} ${symbol}`;
  }

  lastSavedLabel(): string {
    const settings = this.stored();
    if (!settings.updatedAt) return settingsCopy.neverUpdated;
    const when = this.formatStamp(settings.updatedAt);
    return settings.updatedByName ? `${when} · ${settings.updatedByName}` : when;
  }

  private cloneSection(section: SettingsSectionKey): SectionDraft {
    return this.cloneFrom(this.stored(), section);
  }

  private cloneFrom(settings: PharmacySettings, section: SettingsSectionKey): SectionDraft {
    const safe = this.mergeDeep(createDefaultSettings(), settings);
    if (section === 'invoice') {
      return {
        salesReceipt: { ...safe.invoice.salesReceipt },
        purchaseInvoice: { ...safe.invoice.purchaseInvoice },
      };
    }
    return { ...(safe[section] as object) } as SectionDraft;
  }

  private validateSection(
    section: SettingsSectionKey,
    payload: SectionDraft,
  ): { valid: boolean; errors: SectionErrors } {
    const errors: SectionErrors = {};
    if (section === 'profile') this.validateProfile(payload as PharmacyProfileSettings, errors);
    if (section === 'printing') this.validatePrinting(payload as PrintingSettings, errors);
    if (section === 'barcode') this.validateBarcode(payload as BarcodeSettings, errors);
    if (section === 'currency') this.validateCurrency(payload as CurrencySettings, errors);
    if (section === 'taxDiscount') this.validateTaxDiscount(payload as TaxDiscountSettings, errors);
    if (section === 'inventory') this.validateInventory(payload as InventorySettings, errors);
    return { valid: Object.keys(errors).length === 0, errors };
  }

  private validateProfile(payload: PharmacyProfileSettings, errors: SectionErrors): void {
    const name = String(payload.pharmacyName || '').trim();
    const phone = String(payload.phone || '').trim();
    const email = String(payload.email || '').trim();
    if (!name) errors['pharmacyName'] = settingsCopy.errPharmacyNameReq;
    if (phone) {
      const digits = phone.replace(/\D/g, '');
      if (!/^[+\d\s\-()]{7,24}$/.test(phone) || digits.length < 7 || digits.length > 20) {
        errors['phone'] = settingsCopy.errInvalidPhone;
      }
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors['email'] = settingsCopy.errInvalidEmail;
    }
    if (payload.logoDataUrl && !this.sanitizeImageDataUrl(payload.logoDataUrl)) {
      errors['logoDataUrl'] = settingsCopy.errInvalidLogo;
    }
  }

  private validatePrinting(payload: PrintingSettings, errors: SectionErrors): void {
    const printer = AVAILABLE_PRINTERS.find((item) => item.id === payload.defaultPrinterId);
    if (!printer) {
      errors['defaultPrinterId'] = settingsCopy.errPrinterInvalid;
      return;
    }
    if (printer.status === 'unavailable') {
      errors['defaultPrinterId'] = settingsCopy.errPrinterUnavailable;
    } else if (!printer.supportedSizes.includes(payload.paperSize)) {
      errors['paperSize'] = settingsCopy.errPaperUnsupported;
    }
    if (payload.paperSize !== 'a4' && payload.orientation === 'landscape') {
      errors['orientation'] = settingsCopy.errLandscapeUnsupported;
    }
  }

  private validateBarcode(payload: BarcodeSettings, errors: SectionErrors): void {
    const minLen = Number(payload.minBarcodeLength);
    if (!Number.isInteger(minLen) || minLen < 3 || minLen > 32) {
      errors['minBarcodeLength'] = settingsCopy.errBarcodeLen;
    }
    if (!['enter', 'tab', 'immediate_lookup'].includes(payload.scannerTermination)) {
      errors['scannerTermination'] = settingsCopy.errInvalidOption;
    }
  }

  private validateCurrency(payload: CurrencySettings, errors: SectionErrors): void {
    if (!String(payload.currencySymbolEn || '').trim()) {
      errors['currencySymbolEn'] = settingsCopy.errSymbolReq;
    }
    if (!String(payload.currencySymbolAr || '').trim()) {
      errors['currencySymbolAr'] = settingsCopy.errSymbolReq;
    }
    if (![0, 2, 3].includes(Number(payload.decimalPrecision))) {
      errors['decimalPrecision'] = settingsCopy.errPrecision;
    }
  }

  private validateTaxDiscount(payload: TaxDiscountSettings, errors: SectionErrors): void {
    if (payload.taxEnabled) {
      if (!String(payload.taxName || '').trim()) errors['taxName'] = settingsCopy.errTaxNameReq;
      const rate = Number(payload.taxRate);
      if (!Number.isFinite(rate) || rate < 0 || rate > 100) errors['taxRate'] = settingsCopy.errTaxRate;
    }
    if (payload.discountsEnabled && payload.maxDiscountLimitEnabled) {
      const limit = Number(payload.maxDiscountLimitValue);
      if (payload.discountType === 'percentage') {
        if (!Number.isFinite(limit) || limit < 0 || limit > 100) {
          errors['maxDiscountLimitValue'] = settingsCopy.errDiscLimitPct;
        }
      } else if (!Number.isFinite(limit) || limit < 0) {
        errors['maxDiscountLimitValue'] = settingsCopy.errDiscLimitAmt;
      }
    }
  }

  private validateInventory(payload: InventorySettings, errors: SectionErrors): void {
    const reorder = Number(payload.defaultReorderLevel);
    if (!Number.isInteger(reorder) || reorder < 0) {
      errors['defaultReorderLevel'] = settingsCopy.errReorderNeg;
    }
    const d30 = Number(payload.d30);
    const d60 = Number(payload.d60);
    const d90 = Number(payload.d90);
    if (!Number.isInteger(d30) || d30 <= 0) errors['d30'] = settingsCopy.errExpPositive;
    if (!Number.isInteger(d60) || d60 <= d30) errors['d60'] = settingsCopy.errExpOrder60;
    if (!Number.isInteger(d90) || d90 <= d60) errors['d90'] = settingsCopy.errExpOrder90;
  }

  private mergeSection(
    current: PharmacySettings,
    section: SettingsSectionKey,
    payload: SectionDraft,
    updatedByName: string,
  ): PharmacySettings {
    const normalized = this.normalizePayload(section, payload);
    return {
      ...current,
      [section]: normalized,
      updatedAt: new Date().toISOString(),
      updatedByName,
    };
  }

  private normalizePayload(section: SettingsSectionKey, payload: SectionDraft): SectionDraft {
    if (section === 'profile') {
      const profile = payload as PharmacyProfileSettings;
      return {
        ...profile,
        pharmacyName: String(profile.pharmacyName || '').trim(),
        pharmacyNameAr:
          String(profile.pharmacyNameAr || '').trim() || String(profile.pharmacyName || '').trim(),
        phone: String(profile.phone || '').trim(),
        email: String(profile.email || '').trim(),
        address: String(profile.address || '').trim(),
        addressAr: String(profile.addressAr || '').trim() || String(profile.address || '').trim(),
        ownerName: String(profile.ownerName || '').trim(),
        ownerNameAr: String(profile.ownerNameAr || '').trim() || String(profile.ownerName || '').trim(),
        logoDataUrl: this.sanitizeImageDataUrl(profile.logoDataUrl || ''),
      };
    }
    if (section === 'invoice') {
      const invoice = payload as InvoiceSettings;
      return {
        salesReceipt: { ...invoice.salesReceipt },
        purchaseInvoice: { ...invoice.purchaseInvoice },
      };
    }
    if (section === 'barcode') {
      const barcode = payload as BarcodeSettings;
      return { ...barcode, minBarcodeLength: parseInt(String(barcode.minBarcodeLength), 10) };
    }
    if (section === 'currency') {
      const currency = payload as CurrencySettings;
      return {
        ...currency,
        currencyCode: 'EGP',
        decimalPrecision: Number(currency.decimalPrecision) as 0 | 2 | 3,
      };
    }
    if (section === 'taxDiscount') {
      const tax = payload as TaxDiscountSettings;
      return {
        ...tax,
        taxRate: Number(tax.taxRate || 0),
        maxDiscountLimitValue: Number(tax.maxDiscountLimitValue || 0),
      };
    }
    if (section === 'inventory') {
      const inventory = payload as InventorySettings;
      return {
        ...inventory,
        defaultReorderLevel: parseInt(String(inventory.defaultReorderLevel), 10),
        d30: parseInt(String(inventory.d30), 10),
        d60: parseInt(String(inventory.d60), 10),
        d90: parseInt(String(inventory.d90), 10),
      };
    }
    return { ...(payload as object) } as SectionDraft;
  }

  private persist(settings: PharmacySettings): SettingsSaveResult {
    const normalized = this.mergeDeep(createDefaultSettings(), settings);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      return { ok: true, settings: normalized };
    } catch {
      return { ok: false, message: settingsCopy.persistFailed };
    }
  }

  private readStored(): PharmacySettings {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSettings();
      return this.mergeDeep(createDefaultSettings(), JSON.parse(raw) as PharmacySettings);
    } catch {
      return createDefaultSettings();
    }
  }

  private mergeDeep(base: PharmacySettings, override: PharmacySettings): PharmacySettings {
    return {
      ...base,
      profile: {
        ...base.profile,
        ...(override.profile || {}),
        logoDataUrl: this.sanitizeImageDataUrl(override.profile?.logoDataUrl || ''),
      },
      invoice: {
        salesReceipt: {
          ...base.invoice.salesReceipt,
          ...(override.invoice?.salesReceipt || {}),
        },
        purchaseInvoice: {
          ...base.invoice.purchaseInvoice,
          ...(override.invoice?.purchaseInvoice || {}),
        },
      },
      printing: { ...base.printing, ...(override.printing || {}) },
      barcode: { ...base.barcode, ...(override.barcode || {}) },
      currency: {
        ...base.currency,
        ...(override.currency || {}),
        currencyCode: 'EGP',
      },
      taxDiscount: { ...base.taxDiscount, ...(override.taxDiscount || {}) },
      inventory: { ...base.inventory, ...(override.inventory || {}) },
      updatedAt: override.updatedAt ?? base.updatedAt,
      updatedByName: override.updatedByName ?? base.updatedByName,
    };
  }

  private sanitizeImageDataUrl(value: string): string {
    const str = String(value || '').trim();
    if (!str) return '';
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(str)) return str;
    return '';
  }

  private fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  private formatStamp(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }
}
