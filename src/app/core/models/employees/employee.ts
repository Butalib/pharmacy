import { EmployeesIconName } from './icons';

export type EmployeeStatus = 'active' | 'inactive';

export type EmployeeStatusFilter = 'all' | EmployeeStatus;

export type EmployeeAccountType = 'owner' | 'employee';

export type EmployeeWorkspaceMode = 'create' | 'edit' | 'details';

export interface Employee {
  id: string;
  name: string;
  nameAr: string;
  username: string;
  email: string;
  phone: string;
  accountType: EmployeeAccountType;
  status: EmployeeStatus;
  secret: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  createdById: string | null;
  createdByName: string;
  createdByNameAr: string;
}

export interface EmployeeForm {
  name: string;
  phone: string;
  email: string;
  username: string;
  status: EmployeeStatus;
  password: string;
  confirmPassword: string;
}

export type EmployeeFormErrors = Partial<Record<keyof EmployeeForm, string>>;

export type EmployeeFormPatch = Partial<EmployeeForm>;

export interface EmployeeRow {
  id: string;
  name: string;
  nameAr: string;
  username: string;
  phone: string;
  status: EmployeeStatus;
  createdAtLabel: string;
}

export interface EmployeeKpiCard {
  id: 'total' | 'active' | 'inactive';
  label: string;
  value: string;
  icon: EmployeesIconName;
  iconClass: string;
  valueClass: string;
  filter: EmployeeStatusFilter;
}

export interface EmployeeDetail extends Employee {}

export interface EmployeePager {
  page: number;
  totalPages: number;
  total: number;
  from: number;
  to: number;
  pages: readonly number[];
}

export interface PasswordStrengthChecks {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
}

export interface PasswordStrength {
  valid: boolean;
  checks: PasswordStrengthChecks;
}

export interface EmployeeResetPasswordForm {
  newPassword: string;
  confirmPassword: string;
  confirmed: boolean;
  showNew: boolean;
  showConfirm: boolean;
}

export type EmployeeResetPasswordErrors = Partial<
  Record<'newPassword' | 'confirmPassword', string>
>;

export interface EmployeeActivityRecord {
  ref: string;
  date: string;
  amount: number;
}

export interface EmployeeActivitySummary {
  salesCount: number;
  purchasesCount: number;
  adjustmentsCount: number;
  paymentsCount: number;
  recentRecords: readonly EmployeeActivityRecord[];
}

export const emptyEmployeeForm: EmployeeForm = {
  name: '',
  phone: '',
  email: '',
  username: '',
  status: 'active',
  password: '',
  confirmPassword: '',
};

export const emptyResetPasswordForm: EmployeeResetPasswordForm = {
  newPassword: '',
  confirmPassword: '',
  confirmed: false,
  showNew: false,
  showConfirm: false,
};

export class EmployeeValidationError extends Error {
  constructor(readonly fieldErrors: EmployeeFormErrors) {
    super('Employee form validation failed.');
    this.name = 'EmployeeValidationError';
  }
}

export class EmployeeResetValidationError extends Error {
  constructor(readonly fieldErrors: EmployeeResetPasswordErrors) {
    super('Employee password reset validation failed.');
    this.name = 'EmployeeResetValidationError';
  }
}
