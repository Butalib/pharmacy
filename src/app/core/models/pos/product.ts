export interface ProductBatch {
  id: string;
  batchNumber: string;
  expiryDate: string;
  availableQty: number;
  supplier?: string;
  supplierAr?: string;
  purchaseDate?: string;
  initialQty?: number;
  purchaseCost?: number;
}

export interface PharmacyProduct {
  id: string;
  internalCode: string;
  name: string;
  nameAr: string;
  activeIngredient: string;
  activeIngredientAr: string;
  strength: string;
  dosageForm: string;
  dosageFormAr: string;
  barcode: string;
  sellingPrice: number;
  lowStockThreshold: number;
  batches: ProductBatch[];
  unitOfMeasurement?: string;
  unitOfMeasurementAr?: string;
  packSize?: number | null;
  routeOfAdministration?: string;
  routeOfAdministrationAr?: string;
  description?: string;
  descriptionAr?: string;
  category?: string;
  categoryAr?: string;
  manufacturer?: string;
  manufacturerAr?: string;
  purchasePrice?: number;
}

export type StockState = 'available' | 'low_stock' | 'out_of_stock' | 'expired_only';

export type CatalogFilter = 'all' | 'in_stock' | 'low_stock' | 'expiring_soon' | 'out_of_stock';

export type StockTone = 'ok' | 'warn' | 'danger';

export interface TextPart {
  text: string;
  match: boolean;
}

export interface CatalogFilterChoice {
  id: CatalogFilter;
  label: string;
}

export interface CatalogRow {
  id: string;
  index: number;
  name: TextPart[];
  code: TextPart[];
  ingredient: TextPart[];
  strength: string;
  form: string;
  barcode: TextPart[];
  priceLabel: string;
  stockQty: number;
  stockLabel: string;
  stockTone: StockTone;
  expiringSoon: boolean;
  batchCount: number;
  disabled: boolean;
  highlighted: boolean;
}
