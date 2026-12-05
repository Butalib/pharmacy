import { SuppliersIconName } from './icons';

export type SupplierStatus = 'active' | 'inactive';

export type SupplierStatusFilter = 'all' | SupplierStatus;

export interface SupplierLookup {
  value: string;
  labelAr: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  contactPerson: string;
  contactPersonAr: string;
  phone: string;
  altPhone: string;
  email: string;
  taxNumber: string;
  country: string;
  governorate: string;
  city: string;
  streetAddress: string;
  status: SupplierStatus;
  openingBalance: number;
  notes: string;
  createdAt: string;
}

export interface SupplierForm {
  name: string;
  nameAr: string;
  code: string;
  contactPerson: string;
  contactPersonAr: string;
  phone: string;
  altPhone: string;
  email: string;
  taxNumber: string;
  country: string;
  governorate: string;
  city: string;
  streetAddress: string;
  status: SupplierStatus;
  notes: string;
}

export type SupplierFormErrors = Partial<Record<keyof SupplierForm, string>>;

export type SupplierFormPatch = Partial<SupplierForm>;

export interface SupplierRow {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  phone: string;
  contactPerson: string;
  taxNumber: string;
  status: SupplierStatus;
}

export interface SupplierKpiCard {
  id: 'total' | 'active' | 'inactive';
  label: string;
  value: string;
  icon: SuppliersIconName;
  iconClass: string;
  valueClass: string;
  filter: SupplierStatusFilter;
}

export interface SupplierDetail extends Supplier {}

export interface SupplierPager {
  page: number;
  totalPages: number;
  total: number;
  from: number;
  to: number;
  pages: readonly number[];
}

export type SupplierWorkspaceMode = 'create' | 'edit' | 'details';

export const emptySupplierForm: SupplierForm = {
  name: '',
  nameAr: '',
  code: '',
  contactPerson: '',
  contactPersonAr: '',
  phone: '',
  altPhone: '',
  email: '',
  taxNumber: '',
  country: 'Egypt',
  governorate: 'Cairo',
  city: '',
  streetAddress: '',
  status: 'active',
  notes: '',
};

export const supplierCountries: readonly SupplierLookup[] = [
  { value: 'Egypt', labelAr: 'مصر' },
  { value: 'Saudi Arabia', labelAr: 'المملكة العربية السعودية' },
  { value: 'UAE', labelAr: 'الإمارات العربية المتحدة' },
  { value: 'Jordan', labelAr: 'الأردن' },
];

export const egyptGovernorates: readonly SupplierLookup[] = [
  { value: 'Cairo', labelAr: 'القاهرة' },
  { value: 'Giza', labelAr: 'الجيزة' },
  { value: 'Alexandria', labelAr: 'الإسكندرية' },
  { value: 'Qalyubia', labelAr: 'القليوبية' },
  { value: 'Dakahlia', labelAr: 'الدقهلية' },
  { value: 'Sharqia', labelAr: 'الشرقية' },
  { value: 'Gharbia', labelAr: 'الغربية' },
  { value: 'Menoufia', labelAr: 'المنوفية' },
  { value: 'Asyut', labelAr: 'أسيوط' },
  { value: 'Red Sea', labelAr: 'البحر الأحمر' },
];

export class SupplierValidationError extends Error {
  constructor(readonly errors: SupplierFormErrors) {
    super('Supplier validation failed');
    this.name = 'SupplierValidationError';
  }
}
