export interface ProductFilters {
  search: string;
  category: string;
  manufacturer: string;
  dosageForm: string;
  strength: string;
}

export type ProductSortKey =
  | 'name'
  | 'category'
  | 'manufacturer'
  | 'purchasePrice'
  | 'sellingPrice';

export interface ProductFilterPatch {
  search?: string;
  category?: string;
  manufacturer?: string;
  dosageForm?: string;
  strength?: string;
}

export const emptyProductFilters: ProductFilters = {
  search: '',
  category: 'all',
  manufacturer: 'all',
  dosageForm: 'all',
  strength: 'all',
};
