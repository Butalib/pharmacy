export type ReportExportFormat = 'pdf' | 'xlsx' | 'csv';

export interface ReportExportConfig {
  format: ReportExportFormat;
  includeSummary: boolean;
  includeCharts: boolean;
  includeDetails: boolean;
}

export interface ReportExportLog {
  format: ReportExportFormat;
  filename: string;
  at: string;
}

export interface ReportExportCard {
  label: string;
  value: string;
}

export interface ReportExportChartBlock {
  title: string;
  html: string;
}

export interface ReportExportPayload {
  title: string;
  slug: string;
  summaryCards: readonly ReportExportCard[];
  chartsHtml: readonly ReportExportChartBlock[];
  headers: readonly string[];
  rows: readonly (readonly (string | number)[])[];
}

export const defaultReportExportConfig: ReportExportConfig = {
  format: 'pdf',
  includeSummary: true,
  includeCharts: true,
  includeDetails: true,
};
