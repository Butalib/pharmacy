import { Employee } from './employee';

function daysAgo(days: number, hour: number, minute: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export function createSeedEmployees(): Employee[] {
  return [
    {
      id: 'emp-01',
      name: 'Dr. Omar Hassan',
      nameAr: 'د. عمر حسن',
      username: 'omar.hassan',
      email: 'omar@alshifacare.eg',
      phone: '01001122334',
      accountType: 'owner',
      status: 'active',
      secret: 'Owner@2026',
      createdAt: daysAgo(180, 9, 0),
      updatedAt: daysAgo(15, 11, 20),
      lastLoginAt: daysAgo(1, 8, 45),
      createdById: null,
      createdByName: 'System Setup',
      createdByNameAr: 'تهيئة النظام',
    },
    {
      id: 'emp-02',
      name: 'Dr. Sara El-Masry',
      nameAr: 'د. سارة المصري',
      username: 'sara.elmasry',
      email: 'sara@alshifacare.eg',
      phone: '01092233445',
      accountType: 'employee',
      status: 'active',
      secret: 'Staff@2026',
      createdAt: daysAgo(120, 10, 15),
      updatedAt: daysAgo(10, 14, 5),
      lastLoginAt: daysAgo(0, 8, 30),
      createdById: 'emp-01',
      createdByName: 'Dr. Omar Hassan',
      createdByNameAr: 'د. عمر حسن',
    },
    {
      id: 'emp-03',
      name: 'Youssef Adel',
      nameAr: 'يوسف عادل',
      username: 'youssef.adel',
      email: 'youssef@alshifacare.eg',
      phone: '01145566778',
      accountType: 'employee',
      status: 'active',
      secret: 'Staff@2026',
      createdAt: daysAgo(75, 12, 0),
      updatedAt: daysAgo(20, 16, 10),
      lastLoginAt: daysAgo(2, 13, 15),
      createdById: 'emp-01',
      createdByName: 'Dr. Omar Hassan',
      createdByNameAr: 'د. عمر حسن',
    },
    {
      id: 'emp-04',
      name: 'Mona Tarek',
      nameAr: 'منى طارق',
      username: 'mona.tarek',
      email: 'mona@alshifacare.eg',
      phone: '01278899001',
      accountType: 'employee',
      status: 'inactive',
      secret: 'Staff@2026',
      createdAt: daysAgo(210, 11, 30),
      updatedAt: daysAgo(30, 17, 45),
      lastLoginAt: daysAgo(32, 15, 10),
      createdById: 'emp-01',
      createdByName: 'Dr. Omar Hassan',
      createdByNameAr: 'د. عمر حسن',
    },
  ];
}
