import { Service, inject, signal } from '@angular/core';
import { reportsCopy } from '../models/reports/copy';
import {
  ReportExportConfig,
  ReportExportLog,
  ReportExportPayload,
  defaultReportExportConfig,
} from '../models/reports/export';
import { ReportTabId } from '../models/reports/tabs';
import { AuthService } from './auth.service';
import { ReportService } from './report.service';
import { ReportsCharts } from './reports-charts';
import { SettingsService } from './settings.service';

@Service()
export class ReportExportService {
  private readonly reports = inject(ReportService);
  private readonly settings = inject(SettingsService);
  private readonly auth = inject(AuthService);
  private readonly charts = new ReportsCharts();
  private readonly log = signal<ReportExportLog | null>(null);
  private readonly configState = signal<ReportExportConfig>({ ...defaultReportExportConfig });
  private readonly exportOpenState = signal(false);
  private readonly printOpenState = signal(false);
  private readonly exportingState = signal(false);

  readonly lastExport = this.log.asReadonly();
  readonly config = this.configState.asReadonly();
  readonly exportOpen = this.exportOpenState.asReadonly();
  readonly printOpen = this.printOpenState.asReadonly();
  readonly exporting = this.exportingState.asReadonly();

  openExport(): void {
    this.exportOpenState.set(true);
    this.printOpenState.set(false);
  }

  openPrint(): void {
    this.printOpenState.set(true);
    this.exportOpenState.set(false);
  }

  closeModals(): void {
    this.exportOpenState.set(false);
    this.printOpenState.set(false);
  }

  patchConfig(patch: Partial<ReportExportConfig>): void {
    this.configState.update((current) => ({ ...current, ...patch }));
  }

  confirmExport(tab: ReportTabId): void {
    const range = this.reports.range();
    if (!range.valid) return;
    const config = this.configState();
    this.exportingState.set(true);
    try {
      if (config.format === 'csv') this.exportCsv(tab, config);
      else if (config.format === 'xlsx') this.exportXlsx(tab, config);
      else {
        this.printOpenState.set(true);
        this.exportOpenState.set(false);
      }
    } finally {
      this.exportingState.set(false);
    }
  }

  printPage(): void {
    document.body.classList.add('print-a4-mode');
    const cleanup = () => {
      document.body.classList.remove('print-a4-mode');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  }

  printableHtml(tab: ReportTabId): string {
    return this.renderPrintHtml(tab, this.configState());
  }

  payloadFor(tab: ReportTabId): ReportExportPayload {
    return this.extract(tab);
  }

  private exportCsv(tab: ReportTabId, config: ReportExportConfig): void {
    const payload = this.extract(tab);
    const range = this.reports.range();
    const profile = this.settings.settings().profile;
    const lines = [
      [this.cell(profile.pharmacyNameAr || profile.pharmacyName), this.cell(payload.title)].join(','),
      [this.cell(reportsCopy.activePeriodLabel), this.cell(`${range.from} to ${range.to}`)].join(','),
      [this.cell(reportsCopy.generatedDate), this.cell(this.reports.whenLabel(new Date().toISOString()))].join(','),
      '',
    ];
    if (config.includeSummary && payload.summaryCards.length > 0) {
      lines.push([this.cell(reportsCopy.summarySectionTitle), ''].join(','));
      for (const card of payload.summaryCards) {
        lines.push([this.cell(card.label), this.cell(card.value)].join(','));
      }
      lines.push('');
    }
    if (config.includeDetails && payload.rows.length > 0) {
      lines.push(payload.headers.map((header) => this.cell(header)).join(','));
      for (const row of payload.rows) {
        lines.push(row.map((cell) => this.cell(cell)).join(','));
      }
    }
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const filename = `${payload.slug}-${range.from}-to-${range.to}.csv`;
    this.download(blob, filename);
    this.log.set({ format: 'csv', filename, at: new Date().toISOString() });
    this.closeModals();
  }

  private exportXlsx(tab: ReportTabId, config: ReportExportConfig): void {
    const payload = this.extract(tab);
    const range = this.reports.range();
    const profile = this.settings.settings().profile;
    const sheets: { name: string; rows: (string | number)[][] }[] = [];
    if (config.includeSummary) {
      sheets.push({
        name: 'Summary',
        rows: [
          [profile.pharmacyNameAr || profile.pharmacyName, payload.title],
          [reportsCopy.activePeriodLabel, `${range.from} — ${range.to}`],
          [reportsCopy.generatedDate, this.reports.whenLabel(new Date().toISOString())],
          [reportsCopy.generatedByLabel, this.auth.signedInPerson()?.nameAr || 'Owner'],
          [],
          [reportsCopy.metricCol, reportsCopy.valueCol],
          ...payload.summaryCards.map((card) => [card.label, card.value]),
        ],
      });
    }
    if (config.includeDetails) {
      sheets.push({
        name: 'Detailed Data',
        rows: [ [...payload.headers], ...(payload.rows.length > 0 ? payload.rows.map((row) => [...row]) : [[reportsCopy.noDataForPeriod]]) ],
      });
    }
    if (sheets.length === 0) {
      sheets.push({ name: 'Report', rows: [[profile.pharmacyNameAr || profile.pharmacyName, payload.title]] });
    }
    const filename = `${payload.slug}-${range.from}-to-${range.to}.xlsx`;
    this.download(this.xlsxBlob(sheets), filename);
    this.log.set({ format: 'xlsx', filename, at: new Date().toISOString() });
    this.closeModals();
  }

  private extract(tab: ReportTabId): ReportExportPayload {
    const money = (value: number) => this.reports.money(value);
    if (tab === 'sales') return this.salesPayload(money);
    if (tab === 'profits') return this.profitsPayload(money);
    if (tab === 'purchases') return this.purchasesPayload(money);
    if (tab === 'inventory') return this.inventoryPayload(money);
    if (tab === 'suppliers') return this.suppliersPayload(money);
    if (tab === 'alerts') return this.alertsPayload();
    return this.overviewPayload(money);
  }

  private salesPayload(money: (value: number) => string): ReportExportPayload {
    const data = this.reports.salesReport();
    const k = data.kpis;
    return {
      title: reportsCopy.tabSales,
      slug: 'sales-report',
      summaryCards: [
        { label: reportsCopy.totalSalesGross, value: money(k.grossSales) },
        { label: reportsCopy.netSales, value: money(k.netSales) },
        { label: reportsCopy.totalTransactions, value: String(k.txCount) },
        { label: reportsCopy.avgTransaction, value: money(k.avgTxValue) },
        { label: reportsCopy.itemsSold, value: String(k.totalItemsSold) },
        { label: reportsCopy.salesReturns, value: money(k.totalReturnsAmount) },
      ],
      chartsHtml: [
        {
          title: reportsCopy.chartSalesOverTime,
          html: this.charts.lineSvg(
            data.charts.salesOverTime,
            [
              { key: 'gross', label: reportsCopy.totalSalesGross, color: '#64748b' },
              { key: 'net', label: reportsCopy.netSales, color: '#0f766e' },
            ],
            reportsCopy.noDataForPeriod,
            money,
          ),
        },
      ],
      headers: [
        reportsCopy.invoiceNumber,
        reportsCopy.dateTime,
        reportsCopy.cashierName,
        reportsCopy.qtyLabel,
        reportsCopy.totalDiscount,
        reportsCopy.finalTotal,
        reportsCopy.status,
      ],
      rows: data.transactions.map((invoice) => [
        invoice.invoiceNumber,
        this.reports.whenLabel(invoice.createdAt),
        invoice.employeeNameAr || invoice.employeeName,
        invoice.filteredUnits,
        money(invoice.totalDiscount || 0),
        money(invoice.displayTotal),
        invoice.status,
      ]),
    };
  }

  private profitsPayload(money: (value: number) => string): ReportExportPayload {
    const data = this.reports.profitReport();
    const k = data.kpis;
    return {
      title: reportsCopy.tabProfits,
      slug: 'profit-report',
      summaryCards: [
        { label: reportsCopy.grossRevenue, value: money(k.grossRevenue) },
        { label: reportsCopy.netRevenue, value: money(k.netRevenue) },
        { label: reportsCopy.cogsLabel, value: money(k.cogs) },
        { label: reportsCopy.grossProfit, value: money(k.grossProfit) },
        { label: reportsCopy.profitMarginPct, value: `${k.marginPct}%` },
        { label: reportsCopy.totalDiscount, value: money(k.totalDiscounts) },
      ],
      chartsHtml: [
        {
          title: reportsCopy.chartRevVsCogsVsProfit,
          html: this.charts.barSvg(
            data.charts.series,
            [
              { key: 'revenue', label: reportsCopy.netRevenue, color: '#0284c7' },
              { key: 'cogs', label: reportsCopy.cogsLabel, color: '#d97706' },
              { key: 'profit', label: reportsCopy.grossProfit, color: '#059669' },
            ],
            reportsCopy.noDataForPeriod,
            money,
          ),
        },
      ],
      headers: [
        reportsCopy.colProductName,
        reportsCopy.prodFieldCategory,
        reportsCopy.netUnitsSold,
        reportsCopy.netRevenue,
        reportsCopy.cogsLabel,
        reportsCopy.grossProfit,
        reportsCopy.profitMarginPct,
      ],
      rows: data.products.map((row) => [
        row.productNameAr || row.productName,
        row.categoryAr || row.category,
        row.unitsSold,
        money(row.revenue),
        money(row.cogs),
        money(row.grossProfit),
        `${row.marginPct}%`,
      ]),
    };
  }

  private purchasesPayload(money: (value: number) => string): ReportExportPayload {
    const data = this.reports.purchaseReport();
    const k = data.kpis;
    return {
      title: reportsCopy.tabPurchases,
      slug: 'purchase-report',
      summaryCards: [
        { label: reportsCopy.totalPurchaseVal, value: money(k.totalPurchaseValue) },
        { label: reportsCopy.netPurchaseValue, value: money(k.netPurchaseValue) },
        { label: reportsCopy.purCardTotalInvoices, value: String(k.invoicesCount) },
        { label: reportsCopy.unitsPurchased, value: String(k.totalUnitsPurchased) },
        { label: reportsCopy.supplierPayments, value: money(k.totalPayments) },
        { label: reportsCopy.outstandingPayables, value: money(k.outstandingPayables) },
      ],
      chartsHtml: [
        {
          title: reportsCopy.chartPurchaseTrends,
          html: this.charts.lineSvg(
            data.charts.series,
            [
              { key: 'gross', label: reportsCopy.totalPurchaseVal, color: '#64748b' },
              { key: 'net', label: reportsCopy.netPurchaseValue, color: '#0f766e' },
            ],
            reportsCopy.noDataForPeriod,
            money,
          ),
        },
      ],
      headers: [
        reportsCopy.purColInvoiceNo,
        reportsCopy.purColPurchaseDate,
        reportsCopy.purColSupplier,
        reportsCopy.qtyLabel,
        reportsCopy.purColInvoiceTotal,
        reportsCopy.purColPaidAmount,
        reportsCopy.purColOutstanding,
      ],
      rows: data.invoices.map((invoice) => [
        invoice.invoiceNumber,
        invoice.purchaseDate,
        invoice.supplierNameAr || invoice.supplierName,
        invoice.displayUnits,
        money(invoice.displayTotal),
        money(invoice.paidAmount),
        money(invoice.outstandingAmount),
      ]),
    };
  }

  private inventoryPayload(money: (value: number) => string): ReportExportPayload {
    const data = this.reports.inventoryReport();
    const k = data.kpis;
    return {
      title: reportsCopy.tabInventory,
      slug: 'inventory-report',
      summaryCards: [
        { label: reportsCopy.cardStockProducts, value: String(k.totalProducts) },
        { label: reportsCopy.totalStockQty, value: String(k.totalPhysicalQty) },
        { label: reportsCopy.totalInvValue, value: money(k.totalInventoryValue) },
        { label: reportsCopy.cardLowStock, value: String(k.lowStockProducts) },
        { label: reportsCopy.outOfStockProducts, value: String(k.outOfStockProducts) },
        { label: reportsCopy.cardExpiredBatches, value: String(k.expiredBatchesCount) },
      ],
      chartsHtml: [
        {
          title: reportsCopy.chartStockByCategory,
          html: this.charts.donutSvg(
            data.charts.stockByCategory.map((row) => ({ label: row.labelAr || row.label, value: row.value })),
            reportsCopy.qtyLabel,
            String(k.totalPhysicalQty),
            reportsCopy.noDataForPeriod,
            (value) => String(value),
          ),
        },
      ],
      headers: [
        reportsCopy.colProductName,
        reportsCopy.prodFieldCategory,
        reportsCopy.invTotalPhysical,
        reportsCopy.invSellableStock,
        reportsCopy.invMinLevel,
        reportsCopy.wacUnitCost,
        reportsCopy.totalInvValue,
        reportsCopy.status,
      ],
      rows: data.products.map((row) => [
        row.nameAr || row.name,
        row.categoryAr || row.category,
        row.physicalQty,
        row.sellableQty,
        row.reorderLevel,
        money(row.wacCost),
        money(row.totalValue),
        row.status,
      ]),
    };
  }

  private suppliersPayload(money: (value: number) => string): ReportExportPayload {
    const data = this.reports.supplierReport();
    const k = data.kpis;
    return {
      title: reportsCopy.tabSuppliers,
      slug: 'suppliers-report',
      summaryCards: [
        { label: reportsCopy.supCardTotalSuppliers, value: String(k.totalSuppliers) },
        { label: reportsCopy.outstandingPayables, value: money(k.totalOutstandingPayables) },
        { label: reportsCopy.supplierPayments, value: money(k.totalPeriodPayments) },
        { label: reportsCopy.purCardReturns, value: money(k.totalPeriodReturns) },
        { label: reportsCopy.supCardWithOutstanding, value: String(k.withOutstandingCount) },
      ],
      chartsHtml: [
        {
          title: reportsCopy.chartOutstandingBySup,
          html: this.charts.horizontalHtml(
            data.charts.outstandingBySupplier.map((row) => ({
              label: row.nameAr || row.name,
              value: row.currentOutstanding,
            })),
            reportsCopy.allSuppliersSettled,
            money,
            '#d97706',
          ),
        },
      ],
      headers: [
        reportsCopy.supColName,
        reportsCopy.supColCode,
        reportsCopy.supOpeningBalance,
        reportsCopy.supPeriodPurchases,
        reportsCopy.supPeriodReturns,
        reportsCopy.supPeriodPayments,
        reportsCopy.supColOutstanding,
      ],
      rows: data.rows.map((row) => [
        row.nameAr || row.name,
        row.code,
        money(row.openingBalance),
        money(row.periodPurchases),
        money(row.periodReturns),
        money(row.periodPayments),
        money(row.currentOutstanding),
      ]),
    };
  }

  private alertsPayload(): ReportExportPayload {
    const data = this.reports.alertsReport();
    const k = data.kpis;
    return {
      title: reportsCopy.tabAlerts,
      slug: 'stock-alerts-report',
      summaryCards: [
        { label: reportsCopy.cardLowStock, value: String(k.lowStockCount) },
        { label: reportsCopy.outOfStockProducts, value: String(k.outOfStockCount) },
        { label: reportsCopy.cardExpiredBatches, value: String(k.expiredBatchesCount) },
        { label: `${reportsCopy.expiringWithin} ${data.thresholds.d30}d`, value: String(k.exp30Count) },
        { label: `${reportsCopy.expiringWithin} ${data.thresholds.d60}d`, value: String(k.exp60Count) },
        { label: `${reportsCopy.expiringWithin} ${data.thresholds.d90}d`, value: String(k.exp90Count) },
      ],
      chartsHtml: [],
      headers: [
        reportsCopy.colProductName,
        reportsCopy.batchNumber,
        reportsCopy.expiryDate,
        reportsCopy.daysRemaining,
        reportsCopy.qtyLabel,
        reportsCopy.purColSupplier,
      ],
      rows: data.expirationRows.map((row) => [
        row.productNameAr || row.productName,
        row.batchNumber,
        row.expiryDate,
        row.daysRemaining < 0 ? reportsCopy.expired : `${row.daysRemaining}d`,
        row.availableQty,
        row.supplierNameAr || row.supplierName,
      ]),
    };
  }

  private overviewPayload(money: (value: number) => string): ReportExportPayload {
    const data = this.reports.overviewReport();
    return {
      title: reportsCopy.tabOverview,
      slug: 'executive-overview-report',
      summaryCards: [
        { label: reportsCopy.cardTotalSales, value: money(data.financial.totalSales) },
        { label: reportsCopy.cardTotalProfit, value: money(data.financial.totalProfit) },
        { label: reportsCopy.cardTotalPurchases, value: money(data.financial.totalPurchases) },
        { label: reportsCopy.cardSupplierOutstanding, value: money(data.financial.supplierOutstanding) },
        { label: reportsCopy.cardStockProducts, value: String(data.inventorySnapshot.totalProducts) },
        { label: reportsCopy.cardLowStock, value: String(data.inventorySnapshot.lowStockProducts) },
      ],
      chartsHtml: [
        {
          title: reportsCopy.chartSalesVsProfit,
          html: this.charts.lineSvg(
            data.charts.salesVsProfitTrend,
            [
              { key: 'revenue', label: reportsCopy.netRevenue, color: '#0f766e' },
              { key: 'profit', label: reportsCopy.grossProfit, color: '#0284c7' },
            ],
            reportsCopy.noDataForPeriod,
            money,
          ),
        },
      ],
      headers: [reportsCopy.activePeriodLabel, reportsCopy.netRevenue, reportsCopy.cogsLabel, reportsCopy.grossProfit],
      rows: data.charts.salesVsProfitTrend.map((row) => [
        row.label,
        money(Number(row['revenue'] || 0)),
        money(Number(row['cogs'] || 0)),
        money(Number(row['profit'] || 0)),
      ]),
    };
  }

  private renderPrintHtml(tab: ReportTabId, config: ReportExportConfig): string {
    const payload = this.extract(tab);
    const range = this.reports.range();
    const profile = this.settings.settings().profile;
    const pharmacyName = profile.pharmacyNameAr || profile.pharmacyName;
    const logo = profile.logoDataUrl.startsWith('data:image/') ? profile.logoDataUrl : '';
    const generatedBy = this.auth.signedInPerson()?.nameAr || this.auth.signedInPerson()?.nameEn || 'Owner';
    const summary =
      config.includeSummary && payload.summaryCards.length > 0
        ? `<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">${payload.summaryCards
            .map(
              (card) =>
                `<div class="rounded-lg border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">${this.esc(card.label)}</div><div class="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">${this.esc(card.value)}</div></div>`,
            )
            .join('')}</div>`
        : '';
    const charts =
      config.includeCharts && payload.chartsHtml.length > 0
        ? `<div class="grid grid-cols-1 gap-4">${payload.chartsHtml
            .map(
              (block) =>
                `<div class="rounded-lg border border-slate-200 p-3.5 space-y-2"><div class="text-xs font-bold text-slate-800">${this.esc(block.title)}</div>${block.html}</div>`,
            )
            .join('')}</div>`
        : '';
    const details = config.includeDetails
      ? payload.rows.length === 0
        ? `<div class="rounded-lg border border-slate-200 p-6 text-center text-slate-500">${this.esc(reportsCopy.noDataForPeriod)}</div>`
        : `<div class="overflow-x-auto"><table class="w-full border-collapse text-start text-xs"><thead class="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600"><tr>${payload.headers
            .map((header) => `<th class="px-3 py-2 text-start">${this.esc(header)}</th>`)
            .join('')}</tr></thead><tbody class="divide-y divide-slate-100">${payload.rows
            .map(
              (row) =>
                `<tr>${row.map((cell) => `<td class="px-3 py-2 font-mono text-[11px] text-slate-800 tabular-nums">${this.esc(String(cell))}</td>`).join('')}</tr>`,
            )
            .join('')}</tbody></table></div>`
      : '';
    return `<div id="a4-document-print-area" class="rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-900 space-y-5"><div class="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between"><div class="flex items-start gap-3">${
      logo
        ? `<img src="${logo}" alt="${this.esc(pharmacyName)}" class="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-contain p-1" />`
        : ''
    }<div><h3 class="text-base font-bold text-slate-900">${this.esc(pharmacyName)}</h3>${profile.addressAr ? `<p class="mt-0.5 text-slate-600">${this.esc(profile.addressAr)}</p>` : ''}${profile.phone ? `<p class="mt-0.5 font-mono text-[11px] text-slate-500">${this.esc(profile.phone)}</p>` : ''}</div></div><div class="text-start sm:text-end"><div class="text-sm font-bold text-teal-800">${this.esc(payload.title)}</div><div class="mt-1 font-mono text-xs font-semibold text-slate-800 tabular-nums">${this.esc(reportsCopy.activePeriodLabel)}: ${this.esc(range.from)} — ${this.esc(range.to)}</div><div class="mt-0.5 text-[11px] text-slate-500">${this.esc(reportsCopy.generatedDate)}: ${this.esc(this.reports.whenLabel(new Date().toISOString()))}</div><div class="mt-0.5 text-[11px] text-slate-500">${this.esc(reportsCopy.generatedByLabel)}: ${this.esc(generatedBy)}</div></div></div>${summary}${charts}${details}</div>`;
  }

  private xlsxBlob(sheets: { name: string; rows: (string | number)[][] }[]): Blob {
    const sheetEntries = sheets.map((sheet, index) => ({
      name: `xl/worksheets/sheet${index + 1}.xml`,
      content: this.worksheetXml(sheet.rows),
    }));
    const workbookSheets = sheets
      .map((sheet, index) => `<sheet name="${this.xml(sheet.name.slice(0, 31))}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`)
      .join('');
    const workbookRels = sheets
      .map(
        (_, index) =>
          `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`,
      )
      .join('');
    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets
      .map(
        (_, index) =>
          `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
      )
      .join('')}</Types>`;
    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
    const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${workbookSheets}</sheets></workbook>`;
    const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${workbookRels}</Relationships>`;
    return this.storedZip([
      { name: '[Content_Types].xml', content: contentTypes },
      { name: '_rels/.rels', content: rootRels },
      { name: 'xl/workbook.xml', content: workbook },
      { name: 'xl/_rels/workbook.xml.rels', content: wbRels },
      ...sheetEntries,
    ]);
  }

  private worksheetXml(rows: (string | number)[][]): string {
    const body = rows
      .map((row, rIdx) => {
        const cells = row
          .map((val, cIdx) => {
            const ref = `${this.colLetter(cIdx)}${rIdx + 1}`;
            if (typeof val === 'number' && Number.isFinite(val)) return `<c r="${ref}"><v>${val}</v></c>`;
            return `<c r="${ref}" t="inlineStr"><is><t>${this.xml(val)}</t></is></c>`;
          })
          .join('');
        return `<row r="${rIdx + 1}">${cells}</row>`;
      })
      .join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
  }

  private storedZip(files: { name: string; content: string }[]): Blob {
    const encoder = new TextEncoder();
    const localChunks: Uint8Array[] = [];
    const centralChunks: Uint8Array[] = [];
    let offset = 0;
    for (const file of files) {
      const nameBytes = encoder.encode(file.name);
      const dataBytes = encoder.encode(file.content);
      const crc = this.crc32(dataBytes);
      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, dataBytes.length, true);
      lv.setUint32(22, dataBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      localHeader.set(nameBytes, 30);
      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, dataBytes.length, true);
      cv.setUint32(24, dataBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);
      localChunks.push(localHeader, dataBytes);
      centralChunks.push(centralHeader);
      offset += localHeader.length + dataBytes.length;
    }
    let centralSize = 0;
    for (const chunk of centralChunks) centralSize += chunk.length;
    const endRecord = new Uint8Array(22);
    const ev = new DataView(endRecord.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    const parts = [...localChunks, ...centralChunks, endRecord];
    let size = 0;
    for (const part of parts) size += part.length;
    const bytes = new Uint8Array(size);
    let cursor = 0;
    for (const part of parts) {
      bytes.set(part, cursor);
      cursor += part.length;
    }
    return new Blob([bytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  }

  private crc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (ReportExportService.crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)) >>> 0;
    return (crc ^ 0xffffffff) >>> 0;
  }

  private static readonly crcTable = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
      let c = i;
      for (let k = 0; k < 8; k += 1) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[i] = c >>> 0;
    }
    return table;
  })();

  private colLetter(index: number): string {
    let n = index + 1;
    let out = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  private download(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private cell(value: string | number): string {
    const text = String(value ?? '');
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  private xml(value: string | number): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private esc(value: string): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
