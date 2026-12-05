import { ProductsIconName } from './icons';

export interface ProductKpiCard {
  id: 'total' | 'active' | 'low' | 'out';
  label: string;
  value: string;
  icon: ProductsIconName;
  iconClass: string;
  valueClass: string;
}

export interface ProductCatalogRow {
  id: string;
  name: string;
  nameAr: string;
  internalCode: string;
  barcode: string;
  category: string;
  categoryAr: string;
  manufacturer: string;
  manufacturerAr: string;
  purchasePriceLabel: string;
  sellingPriceLabel: string;
  purchasePrice: number;
  sellingPrice: number;
}

export interface TablePager {
  page: number;
  totalPages: number;
  total: number;
  from: number;
  to: number;
  pages: readonly number[];
}

export interface ProductDetailView {
  id: string;
  name: string;
  nameAr: string;
  activeIngredient: string;
  activeIngredientAr: string;
  internalCode: string;
  barcode: string;
  description: string;
  descriptionAr: string;
  dosageForm: string;
  dosageFormAr: string;
  strength: string;
  unitOfMeasurement: string;
  unitOfMeasurementAr: string;
  packSize: string;
  routeOfAdministration: string;
  routeOfAdministrationAr: string;
  category: string;
  categoryAr: string;
  manufacturer: string;
  manufacturerAr: string;
  purchasePriceLabel: string;
  sellingPriceLabel: string;
}
