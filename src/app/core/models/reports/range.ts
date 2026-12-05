export type ReportDatePreset =
  | 'today'
  | 'yesterday'
  | 'last_7'
  | 'last_30'
  | 'this_month'
  | 'prev_month'
  | 'custom';

export type ReportGrouping = 'daily' | 'weekly' | 'monthly';

export interface ReportDateRange {
  valid: boolean;
  preset: ReportDatePreset;
  from: string;
  to: string;
  errorKey?: 'repErrInvalidDateRange';
}

export interface ReportPeriodBounds {
  from: string;
  to: string;
}

export interface ReportComparisonDelta {
  available: boolean;
  pct: number;
  direction: 'up' | 'down' | 'flat';
}

export const REPORT_DATE_PRESETS: readonly ReportDatePreset[] = [
  'today',
  'yesterday',
  'last_7',
  'last_30',
  'this_month',
  'prev_month',
  'custom',
];
