import { StockCountSession } from './stock-count';

function day(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

function at(daysAgo: number, hour: number, minute: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export function createSeedStockCounts(): StockCountSession[] {
  return [
    {
      countId: 'CNT-2026-0012',
      name: 'جرد أسبوعي للمضادات الحيوية',
      countDate: day(0),
      createdAt: at(0, 8, 15),
      createdByNameAr: 'د. سارة المصري',
      scopeType: 'category',
      scopeLabel: 'مضادات حيوية',
      notes: 'تحقق من رفوف المضادات قبل الوردية المسائية',
      status: 'in_progress',
      items: [
        {
          productId: 'med-01',
          productName: 'Augmentin 1g',
          productNameAr: 'أوجمنتين ١ جم',
          barcode: '6221007011201',
          systemQty: 50,
          physicalQty: 50,
          counted: true,
        },
        {
          productId: 'med-11',
          productName: 'Amoxil 500mg',
          productNameAr: 'أموكسيل ٥٠٠ مجم',
          barcode: '6221007011211',
          systemQty: 6,
          physicalQty: null,
          counted: false,
        },
        {
          productId: 'med-13',
          productName: 'Hibiotic 1g Syrup',
          productNameAr: 'هايبيوتك ١ جم شراب',
          barcode: '6221007011213',
          systemQty: 4,
          physicalQty: null,
          counted: false,
        },
      ],
    },
    {
      countId: 'CNT-2026-0011',
      name: 'جرد شهري لأمراض القلب',
      countDate: day(7),
      createdAt: at(7, 10, 0),
      createdByNameAr: 'د. عمر حسن',
      scopeType: 'category',
      scopeLabel: 'أمراض القلب والضغط',
      notes: 'دورة جرد شهرية روتينية',
      status: 'completed',
      items: [
        {
          productId: 'med-03',
          productName: 'Concor 5mg',
          productNameAr: 'كونكور ٥ مجم',
          barcode: '6221007011203',
          systemQty: 42,
          physicalQty: 42,
          counted: true,
        },
        {
          productId: 'med-04',
          productName: 'Lipitor 20mg',
          productNameAr: 'ليبيتور ٢٠ مجم',
          barcode: '6221007011204',
          systemQty: 9,
          physicalQty: 9,
          counted: true,
        },
      ],
    },
  ];
}
