export interface SidebarLink {
  id: string;
  label: string;
  path: string;
  icon: string;
  ownerOnly?: boolean;
}

export interface SidebarGroup {
  label: string;
  links: readonly SidebarLink[];
}

export const sidebarGroups: readonly SidebarGroup[] = [
  {
    label: 'العمليات اليومية',
    links: [
      { id: 'pos', label: 'نقطة البيع', path: '/pos', icon: 'icons/shopping-bag.svg' },
      { id: 'inventory', label: 'المخزون', path: '/inventory', icon: 'icons/boxes.svg' },
      { id: 'history', label: 'سجل المبيعات', path: '/history', icon: 'icons/history.svg' },
    ],
  },
  {
    label: 'الأصناف والموردين',
    links: [
      { id: 'products', label: 'المنتجات', path: '/products', icon: 'icons/pill.svg' },
      { id: 'categories', label: 'التصنيفات', path: '/categories', icon: 'icons/tags.svg' },
      { id: 'suppliers', label: 'الموردون', path: '/suppliers', icon: 'icons/building.svg' },
      { id: 'purchases', label: 'المشتريات', path: '/purchases', icon: 'icons/truck.svg' },
    ],
  },
  {
    label: 'الإدارة والتقارير',
    links: [
      {
        id: 'employees',
        label: 'الموظفون',
        path: '/employees',
        icon: 'icons/users.svg',
        ownerOnly: true,
      },
      { id: 'reports', label: 'التقارير', path: '/reports', icon: 'icons/chart.svg', ownerOnly: true },
      {
        id: 'settings',
        label: 'الإعدادات',
        path: '/settings',
        icon: 'icons/settings.svg',
        ownerOnly: true,
      },
    ],
  },
];
