import { ExpirationBucket } from './expiration';

export type InventoryStockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

export type InventoryExpFilter = 'all' | 'valid' | 'expiring_soon' | 'expired';

export type InventoryExpBucket = ExpirationBucket;

export type InventoryCardId = 'products' | 'quantity' | 'low' | 'out' | 'soon' | 'expired';

export interface InventoryFilters {
  search: string;
  stock: InventoryStockFilter;
  exp: InventoryExpFilter;
  category: string;
  manufacturer: string;
  qtyMin: string;
  qtyMax: string;
  expFrom: string;
  expTo: string;
}

export const emptyInventoryFilters: InventoryFilters = {
  search: '',
  stock: 'all',
  exp: 'all',
  category: 'all',
  manufacturer: 'all',
  qtyMin: '',
  qtyMax: '',
  expFrom: '',
  expTo: '',
};

export interface InventoryFilterPatch {
  search?: string;
  stock?: InventoryStockFilter;
  exp?: InventoryExpFilter;
  category?: string;
  manufacturer?: string;
  qtyMin?: string;
  qtyMax?: string;
  expFrom?: string;
  expTo?: string;
}

export interface InventoryFilterOption {
  value: string;
  label: string;
}
