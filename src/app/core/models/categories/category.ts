import { CategoriesIconName } from './icons';

export interface Category {
  id: string;
  value: string;
  labelAr: string;
}

export interface CategoryForm {
  value: string;
  labelAr: string;
}

export type CategoryFormErrors = Partial<Record<keyof CategoryForm, string>>;

export interface CategoryFormPatch {
  value?: string;
  labelAr?: string;
}

export interface CategoryRow {
  id: string;
  value: string;
  labelAr: string;
  productCount: number;
  inUse: boolean;
}

export interface CategoryKpiCard {
  id: 'total' | 'used' | 'empty';
  label: string;
  value: string;
  icon: CategoriesIconName;
  iconClass: string;
  valueClass: string;
}

export interface CategoryDetail {
  id: string;
  value: string;
  labelAr: string;
  productCount: number;
}

export interface CategoryPager {
  page: number;
  totalPages: number;
  total: number;
  from: number;
  to: number;
  pages: readonly number[];
}

export type CategoryWorkspaceMode = 'create' | 'edit' | 'details';

export const emptyCategoryForm: CategoryForm = {
  value: '',
  labelAr: '',
};

export class CategoryValidationError extends Error {
  constructor(readonly errors: CategoryFormErrors) {
    super('Category validation failed');
    this.name = 'CategoryValidationError';
  }
}
