import { ReportChartRow, ReportChartSeries } from '../models/reports/report';

const PALETTE = ['#0f766e', '#0284c7', '#d97706', '#4f46e5', '#059669', '#dc2626', '#64748b', '#7c3aed'];

export interface ChartSlice {
  label: string;
  value: number;
  color?: string;
}

export interface HorizontalBarRow {
  label: string;
  value: number;
}

export class ReportsCharts {
  lineSvg(
    data: readonly ReportChartRow[],
    series: readonly ReportChartSeries[],
    emptyLabel: string,
    formatValue: (value: number) => string,
  ): string {
    if (!data.length || !series.length) return this.empty(emptyLabel);
    const width = 580;
    const height = 220;
    const padL = 56;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const yMax = this.niceMax(this.maxOf(data, series));
    const n = data.length;
    const getX = (idx: number) => (n === 1 ? padL + plotW / 2 : padL + (idx / (n - 1)) * plotW);
    const getY = (val: number) => padT + plotH * (1 - Math.max(0, Number(val || 0)) / yMax);
    const stride = n <= 8 ? 1 : Math.ceil(n / 6);
    const labels = data
      .map((row, idx) => {
        if (idx % stride !== 0 && idx !== n - 1) return '';
        const short = String(row.label).length > 7 ? String(row.label).slice(5) : String(row.label);
        return `<text x="${getX(idx).toFixed(1)}" y="${height - 10}" text-anchor="middle" fill="#64748b" font-size="10" font-family="IBM Plex Mono, monospace">${this.esc(short)}</text>`;
      })
      .join('');
    const paths = series
      .map((item, sIdx) => {
        const color = item.color || PALETTE[sIdx % PALETTE.length];
        const pts = data.map((row, idx) => `${getX(idx).toFixed(1)},${getY(Number(row[item.key] || 0)).toFixed(1)}`);
        const line =
          n > 1
            ? `<polyline fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(' ')}" />`
            : '';
        const dots = data
          .map((row, idx) => {
            const tip = `${row.label} · ${item.label}: ${formatValue(Number(row[item.key] || 0))}`;
            return `<circle cx="${getX(idx).toFixed(1)}" cy="${getY(Number(row[item.key] || 0)).toFixed(1)}" r="3.8" fill="${color}" stroke="#ffffff" stroke-width="1.5"><title>${this.esc(tip)}</title></circle>`;
          })
          .join('');
        return `${line}${dots}`;
      })
      .join('');
    return this.framed(width, height, this.grid(padL, padR, padT, plotH, width, yMax), labels, paths, series);
  }

  barSvg(
    data: readonly ReportChartRow[],
    series: readonly ReportChartSeries[],
    emptyLabel: string,
    formatValue: (value: number) => string,
  ): string {
    if (!data.length || !series.length) return this.empty(emptyLabel);
    const width = 580;
    const height = 220;
    const padL = 56;
    const padR = 14;
    const padT = 18;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const yMax = this.niceMax(this.maxOf(data, series));
    const groupW = plotW / data.length;
    const barW = Math.max(6, Math.min(groupW * 0.72, series.length * 22) / series.length - 2);
    const bars = data
      .map((row, idx) => {
        const centerX = padL + idx * groupW + groupW / 2;
        const startX = centerX - (series.length * (barW + 2)) / 2;
        const rects = series
          .map((item, sIdx) => {
            const val = Math.max(0, Number(row[item.key] || 0));
            const barH = Math.max(val > 0 ? 2 : 0, (val / yMax) * plotH);
            const x = startX + sIdx * (barW + 2);
            const y = padT + plotH - barH;
            const color = item.color || PALETTE[sIdx % PALETTE.length];
            const tip = `${row.label} · ${item.label}: ${formatValue(val)}`;
            return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="2" fill="${color}"><title>${this.esc(tip)}</title></rect>`;
          })
          .join('');
        const short = String(row.label).length > 10 ? `${String(row.label).slice(0, 9)}…` : String(row.label);
        return `${rects}<text x="${centerX.toFixed(1)}" y="${height - 10}" text-anchor="middle" fill="#64748b" font-size="10">${this.esc(short)}</text>`;
      })
      .join('');
    return this.framed(width, height, this.grid(padL, padR, padT, plotH, width, yMax), '', bars, series);
  }

  horizontalHtml(rows: readonly HorizontalBarRow[], emptyLabel: string, formatValue: (value: number) => string, color = '#0f766e'): string {
    if (!rows.length) return this.empty(emptyLabel);
    const maxVal = Math.max(1, ...rows.map((row) => Math.max(0, Number(row.value || 0))));
    const items = rows
      .map((row) => {
        const val = Math.max(0, Number(row.value || 0));
        const pct = Math.min(100, Math.round((val / maxVal) * 100));
        return `<div class="space-y-1"><div class="flex items-center justify-between gap-2 text-xs"><span class="truncate font-medium text-slate-800">${this.esc(row.label)}</span><span class="shrink-0 font-mono font-semibold text-slate-900 tabular-nums">${this.esc(formatValue(val))}</span></div><div class="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full" style="width:${pct}%;background:${color}"></div></div></div>`;
      })
      .join('');
    return `<div class="space-y-2.5">${items}</div>`;
  }

  donutSvg(
    slices: readonly ChartSlice[],
    centerLabel: string,
    centerValue: string,
    emptyLabel: string,
    formatValue: (value: number) => string,
  ): string {
    const valid = slices.filter((slice) => Number(slice.value || 0) > 0);
    if (!valid.length) return this.empty(emptyLabel);
    const total = valid.reduce((sum, slice) => sum + Number(slice.value || 0), 0);
    const size = 168;
    const cx = size / 2;
    const cy = size / 2;
    const r = 60;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    const arcs = valid
      .map((slice, idx) => {
        const val = Number(slice.value || 0);
        const frac = total > 0 ? val / total : 0;
        const dash = frac * circ;
        const color = slice.color || PALETTE[idx % PALETTE.length];
        const pct = total > 0 ? Math.round(frac * 1000) / 10 : 0;
        const tip = `${slice.label}: ${formatValue(val)} (${pct}%)`;
        const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="20" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"><title>${this.esc(tip)}</title></circle>`;
        offset += dash;
        return el;
      })
      .join('');
    const legend = valid
      .map((slice, idx) => {
        const color = slice.color || PALETTE[idx % PALETTE.length];
        const pct = total > 0 ? Math.round((Number(slice.value) / total) * 1000) / 10 : 0;
        return `<div class="flex items-center justify-between gap-2 text-xs"><div class="flex min-w-0 items-center gap-2"><span class="h-2.5 w-2.5 shrink-0 rounded-xs" style="background:${color}"></span><span class="truncate text-slate-700">${this.esc(slice.label)}</span></div><span class="shrink-0 font-mono font-semibold text-slate-900 tabular-nums">${this.esc(formatValue(Number(slice.value || 0)))} <span class="text-slate-400">(${pct}%)</span></span></div>`;
      })
      .join('');
    return `<div class="flex flex-col items-center gap-4 sm:flex-row sm:items-center"><svg viewBox="0 0 ${size} ${size}" class="h-44 w-44 shrink-0" role="img"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="20" />${arcs}<text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="#64748b" font-size="10">${this.esc(centerLabel)}</text><text x="${cx}" y="${cy + 14}" text-anchor="middle" fill="#0f172a" font-size="13" font-weight="700" font-family="IBM Plex Mono, monospace">${this.esc(centerValue)}</text></svg><div class="min-w-0 flex-1 space-y-1.5 w-full">${legend}</div></div>`;
  }

  private framed(
    width: number,
    height: number,
    grid: string,
    labels: string,
    body: string,
    series: readonly ReportChartSeries[],
  ): string {
    const legend = series
      .map((item, idx) => {
        const color = item.color || PALETTE[idx % PALETTE.length];
        return `<span class="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600"><span class="inline-block h-2.5 w-2.5 rounded-xs" style="background:${color}"></span><span>${this.esc(item.label)}</span></span>`;
      })
      .join('');
    return `<div class="space-y-2"><svg viewBox="0 0 ${width} ${height}" class="h-52 w-full overflow-visible" role="img">${grid}${labels}${body}</svg><div class="flex flex-wrap items-center gap-4 px-1">${legend}</div></div>`;
  }

  private grid(padL: number, padR: number, padT: number, plotH: number, width: number, yMax: number): string {
    return [0, 0.25, 0.5, 0.75, 1]
      .map((frac) => {
        const y = padT + plotH * (1 - frac);
        const val = Math.round(yMax * frac);
        const label = val >= 1000 ? `${(val / 1000).toFixed(1)}k` : String(val);
        return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-width="1" /><text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="#64748b" font-size="10" font-family="IBM Plex Mono, monospace">${this.esc(label)}</text>`;
      })
      .join('');
  }

  private maxOf(data: readonly ReportChartRow[], series: readonly ReportChartSeries[]): number {
    let max = 0;
    for (const row of data) {
      for (const item of series) {
        const value = Math.max(0, Number(row[item.key] || 0));
        if (value > max) max = value;
      }
    }
    return max;
  }

  private niceMax(val: number): number {
    if (val <= 0) return 100;
    const pow = Math.pow(10, Math.floor(Math.log10(val)));
    const norm = val / pow;
    const step = norm <= 1.2 ? 1.2 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
    return step * pow;
  }

  private empty(label: string): string {
    return `<div class="flex h-52 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500">${this.esc(label)}</div>`;
  }

  private esc(value: string): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
