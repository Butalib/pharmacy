import { Component, inject } from '@angular/core';
import { settingsCopy, settingsSections } from '../../../../core/models/settings/copy';
import {
  InvoicePreviewType,
  InvoiceSettings,
  PurchaseInvoiceSettings,
  SalesReceiptSettings,
} from '../../../../core/models/settings/settings';
import { SettingsService } from '../../../../core/service/settings.service';

interface InvoiceToggleItem {
  key: keyof SalesReceiptSettings | keyof PurchaseInvoiceSettings;
  label: string;
}

interface InvoiceToggleGroup {
  title: string;
  items: InvoiceToggleItem[];
}

@Component({
  selector: 'app-settings-invoice',
  standalone: false,
  templateUrl: './invoice.html',
  styleUrl: './invoice.scss',
})
export class SettingsInvoice {
  protected readonly settings = inject(SettingsService);
  protected readonly copy = settingsCopy;

  protected readonly salesGroups: InvoiceToggleGroup[] = [
    {
      title: settingsCopy.invGroupHeader,
      items: [
        { key: 'showPharmacyName', label: settingsCopy.invShowPharmacyName },
        { key: 'showLogo', label: settingsCopy.invShowLogo },
        { key: 'showPhone', label: settingsCopy.invShowPhone },
        { key: 'showAddress', label: settingsCopy.invShowAddress },
        { key: 'showEmail', label: settingsCopy.invShowEmail },
      ],
    },
    {
      title: settingsCopy.invGroupMeta,
      items: [
        { key: 'showInvoiceNumber', label: settingsCopy.invShowNumber },
        { key: 'showDateTime', label: settingsCopy.invShowDateTime },
        { key: 'showCashier', label: settingsCopy.invShowCashier },
        { key: 'showCustomerIfAvailable', label: settingsCopy.invShowCustomer },
      ],
    },
    {
      title: settingsCopy.invGroupItemsTotals,
      items: [
        { key: 'showProductName', label: settingsCopy.invShowProdName },
        { key: 'showQuantity', label: settingsCopy.invShowQty },
        { key: 'showUnitPrice', label: settingsCopy.invShowUnitPrice },
        { key: 'showItemDiscount', label: settingsCopy.invShowItemDisc },
        { key: 'showSubtotal', label: settingsCopy.invShowSubtotal },
        { key: 'showInvoiceDiscount', label: settingsCopy.invShowInvDisc },
        { key: 'showFinalTotal', label: settingsCopy.invShowFinalTotal },
        { key: 'showCashReceived', label: settingsCopy.invShowCashReceived },
        { key: 'showChangeAmount', label: settingsCopy.invShowChangeAmount },
        { key: 'showContactInFooter', label: settingsCopy.invShowContactFooter },
      ],
    },
  ];

  protected readonly purchaseGroups: InvoiceToggleGroup[] = [
    {
      title: settingsCopy.invGroupHeader,
      items: [
        { key: 'showPharmacyName', label: settingsCopy.invShowPharmacyName },
        { key: 'showLogo', label: settingsCopy.invShowLogo },
        { key: 'showPhone', label: settingsCopy.invShowPhone },
        { key: 'showAddress', label: settingsCopy.invShowAddress },
        { key: 'showEmail', label: settingsCopy.invShowEmail },
      ],
    },
    {
      title: settingsCopy.invGroupMeta,
      items: [
        { key: 'showInvoiceNumber', label: settingsCopy.invShowPurInvNo },
        { key: 'showSupplierInvoiceNumber', label: settingsCopy.invShowSupInvNo },
        { key: 'showDate', label: settingsCopy.invShowPurDates },
        { key: 'showSupplier', label: settingsCopy.invShowSupplier },
        { key: 'showRecordedBy', label: settingsCopy.invShowRecordedBy },
      ],
    },
    {
      title: settingsCopy.invGroupItemsTotals,
      items: [
        { key: 'showProductName', label: settingsCopy.invShowProdName },
        { key: 'showBatchNumber', label: settingsCopy.invShowBatchNo },
        { key: 'showExpiryDate', label: settingsCopy.invShowExpiry },
        { key: 'showQuantity', label: settingsCopy.invShowQty },
        { key: 'showUnitCost', label: settingsCopy.invShowUnitCost },
        { key: 'showDiscount', label: settingsCopy.invShowDiscounts },
        { key: 'showTax', label: settingsCopy.invShowTax },
        { key: 'showShipping', label: settingsCopy.invShowShipping },
        { key: 'showSubtotal', label: settingsCopy.invShowSubtotal },
        { key: 'showGrandTotal', label: settingsCopy.invShowGrandTotal },
        { key: 'showSettlementSummary', label: settingsCopy.invShowSettlement },
        { key: 'showContactInFooter', label: settingsCopy.invShowContactFooter },
      ],
    },
  ];

  protected draft(): InvoiceSettings {
    return this.settings.sectionDraft() as InvoiceSettings;
  }

  protected errors(): Record<string, string> {
    return this.settings.sectionErrors();
  }

  protected sectionTitle(): string {
    return settingsSections.find((section) => section.id === 'invoice')?.title ?? '';
  }

  protected previewType(): InvoicePreviewType {
    return this.settings.invoicePreviewType();
  }

  protected isPurchasePreview(): boolean {
    return this.previewType() === 'purchase';
  }

  protected activeGroups(): InvoiceToggleGroup[] {
    return this.isPurchasePreview() ? this.purchaseGroups : this.salesGroups;
  }

  protected activeReceipt(): SalesReceiptSettings | PurchaseInvoiceSettings {
    const draft = this.draft();
    return this.isPurchasePreview() ? draft.purchaseInvoice : draft.salesReceipt;
  }

  protected nestedGroup(): 'salesReceipt' | 'purchaseInvoice' {
    return this.isPurchasePreview() ? 'purchaseInvoice' : 'salesReceipt';
  }

  protected setPreviewType(type: InvoicePreviewType): void {
    this.settings.setInvoicePreviewType(type);
  }

  protected receiptFlag(key: keyof SalesReceiptSettings | keyof PurchaseInvoiceSettings): boolean {
    const receipt = this.activeReceipt() as unknown as Record<string, boolean | string | undefined>;
    return Boolean(receipt[String(key)]);
  }

  protected toggleReceiptField(key: keyof SalesReceiptSettings | keyof PurchaseInvoiceSettings, checked: boolean): void {
    this.settings.patchNestedDraft(this.nestedGroup(), { [key]: checked });
  }

  protected patchFooter(field: 'customFooterMessage' | 'customFooterMessageAr', value: string): void {
    this.settings.patchNestedDraft(this.nestedGroup(), { [field]: value });
  }

  protected profileName(): string {
    const profile = this.settings.settings().profile;
    return profile.pharmacyNameAr || profile.pharmacyName || 'الصيدلية';
  }

  protected profileLogo(): string {
    return this.settings.settings().profile.logoDataUrl;
  }
}