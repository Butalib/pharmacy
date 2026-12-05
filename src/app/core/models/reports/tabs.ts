import { ReportsIconName } from './icons';

export type ReportTabId =
  | 'overview'
  | 'sales'
  | 'profits'
  | 'purchases'
  | 'inventory'
  | 'suppliers'
  | 'alerts';

export interface ReportTab {
  id: ReportTabId;
  icon: ReportsIconName;
  label: string;
}

export const REPORT_TAB_IDS: readonly ReportTabId[] = [
  'overview',
  'sales',
  'profits',
  'purchases',
  'inventory',
  'suppliers',
  'alerts',
] as const;

export function isReportTabId(value: string): value is ReportTabId {
  return REPORT_TAB_IDS.includes(value as ReportTabId);
}

export const REPORT_TABS: readonly ReportTab[] = [
  { id: 'overview', icon: 'barChart3', label: 'نظرة عامة' },
  { id: 'sales', icon: 'shoppingBag', label: 'المبيعات' },
  { id: 'profits', icon: 'trendingUp', label: 'الأرباح' },
  { id: 'purchases', icon: 'truck', label: 'المشتريات' },
  { id: 'inventory', icon: 'boxes', label: 'المخزون' },
  { id: 'suppliers', icon: 'building2', label: 'الموردون' },
  { id: 'alerts', icon: 'alertTriangle', label: 'تنبيهات المخزون' },
];

export const REPORT_GROUPING_TABS: readonly ReportTabId[] = [
  'overview',
  'sales',
  'profits',
  'purchases',
  'inventory',
  'suppliers',
];
