import { Category } from './category';

export function createSeedCategories(): Category[] {
  return [
    { id: 'cat-01', value: 'Antibiotics', labelAr: 'مضادات حيوية' },
    { id: 'cat-02', value: 'Analgesics', labelAr: 'مسكنات الألم' },
    { id: 'cat-03', value: 'Cardiovascular', labelAr: 'أمراض القلب والضغط' },
    { id: 'cat-04', value: 'Gastrointestinal', labelAr: 'الجهاز الهضمي' },
    { id: 'cat-05', value: 'Respiratory', labelAr: 'الجهاز التنفسي' },
    { id: 'cat-06', value: 'Topical Care', labelAr: 'مستحضرات موضعية' },
    { id: 'cat-07', value: 'Allergy & ENT', labelAr: 'الحساسية والأنف والأذن' },
    { id: 'cat-08', value: 'Diabetes Care', labelAr: 'رعاية السكري' },
    { id: 'cat-09', value: 'Vitamins & Supplements', labelAr: 'فيتامينات ومكملات' },
  ];
}
