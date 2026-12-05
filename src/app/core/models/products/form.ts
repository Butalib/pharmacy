export interface ProductForm {
  name: string;
  nameAr: string;
  activeIngredient: string;
  activeIngredientAr: string;
  internalCode: string;
  barcode: string;
  description: string;
  descriptionAr: string;
  dosageForm: string;
  strength: string;
  unitOfMeasurement: string;
  packSize: string;
  routeOfAdministration: string;
  purchasePrice: string;
  sellingPrice: string;
  category: string;
  manufacturer: string;
}

export type ProductFormField = keyof ProductForm;

export type ProductFormErrors = Partial<Record<ProductFormField, string>>;

export type ProductFormPatch = Partial<ProductForm>;

export type ProductWorkspaceMode = 'create' | 'edit' | 'details';

export interface LabeledOption {
  value: string;
  labelAr: string;
}

export const emptyProductForm: ProductForm = {
  name: '',
  nameAr: '',
  activeIngredient: '',
  activeIngredientAr: '',
  internalCode: '',
  barcode: '',
  description: '',
  descriptionAr: '',
  dosageForm: '',
  strength: '',
  unitOfMeasurement: 'Box',
  packSize: '',
  routeOfAdministration: 'Oral',
  purchasePrice: '',
  sellingPrice: '',
  category: '',
  manufacturer: '',
};

export const dosageFormOptions: readonly LabeledOption[] = [
  { value: 'Tablet', labelAr: 'أقراص' },
  { value: 'Film-Coated Tablet', labelAr: 'أقراص مغلفة' },
  { value: 'Sugar-Coated Tablet', labelAr: 'أقراص مغلفة بالسكر' },
  { value: 'Gastro-Resistant Tablet', labelAr: 'أقراص مقاومة للحموضة' },
  { value: 'Caplet', labelAr: 'كبسولات مضغوطة' },
  { value: 'Capsule', labelAr: 'كبسولات' },
  { value: 'Oral Suspension', labelAr: 'معلق للشرب' },
  { value: 'Syrup', labelAr: 'شراب' },
  { value: 'Oral Solution Drops', labelAr: 'نقط عن طريق الفم' },
  { value: 'Injection', labelAr: 'حقن' },
  { value: 'Pre-filled Pen', labelAr: 'قلم حقن مسبق التعبئة' },
  { value: 'Cream', labelAr: 'كريم' },
  { value: 'Topical Gel', labelAr: 'جل موضعي' },
  { value: 'Pressurized Inhaler', labelAr: 'بخاخ استنشاق' },
];

export const unitOptions: readonly LabeledOption[] = [
  { value: 'Box', labelAr: 'علبة' },
  { value: 'Bottle', labelAr: 'زجاجة' },
  { value: 'Tube', labelAr: 'أنبوبة' },
  { value: 'Inhaler', labelAr: 'بخاخ' },
  { value: 'Pen', labelAr: 'قلم حقن' },
  { value: 'Vial', labelAr: 'أمبول / فيال' },
  { value: 'Strip', labelAr: 'شريط' },
  { value: 'Sachet', labelAr: 'كيس' },
];

export const routeOptions: readonly LabeledOption[] = [
  { value: 'Oral', labelAr: 'عن طريق الفم' },
  { value: 'Topical', labelAr: 'موضعي' },
  { value: 'Inhalation', labelAr: 'استنشاق' },
  { value: 'Injectable', labelAr: 'حقن' },
  { value: 'Subcutaneous', labelAr: 'تحت الجلد' },
  { value: 'Ophthalmic', labelAr: 'للعين' },
  { value: 'Nasal', labelAr: 'للأنف' },
];

export const manufacturerOptions: readonly LabeledOption[] = [
  { value: 'GSK', labelAr: 'جي إس كي' },
  { value: 'Haleon', labelAr: 'هاليون' },
  { value: 'Merck', labelAr: 'ميرك' },
  { value: 'Pfizer', labelAr: 'فايزر' },
  { value: 'Novartis', labelAr: 'نوفارتس' },
  { value: 'AstraZeneca', labelAr: 'أسترازينيكا' },
  { value: 'Amoun', labelAr: 'آمون للأدوية' },
  { value: 'UCB', labelAr: 'يو سي بي' },
  { value: 'Sanofi', labelAr: 'سانوفي' },
  { value: 'Eva Pharma', labelAr: 'إيفا فارما' },
];

export class ProductValidationError extends Error {
  constructor(readonly errors: ProductFormErrors) {
    super('Product validation failed');
    this.name = 'ProductValidationError';
  }
}

export class ProductDeleteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProductDeleteError';
  }
}
