// utils/SuperadminAnalyticsPlatformReportsPrintUtils.ts
// Prints platform reports roster in 1 landscape page without overflow.

import type { PlatformReportTableRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';

export interface PlatformPrintLabels {
  readonly title?: string;
  readonly subtitle?: string;
  readonly generated?: string;
  readonly confidential?: string;
  readonly totalTenants?: string;
  readonly activeLibraries?: string;
  readonly totalBranches?: string;
  readonly uniqueCities?: string;
  readonly footerLeft?: string;
  readonly footerRight?: string;
  readonly columns?: readonly string[];
  readonly statusLabels?: Readonly<Record<string, string>>;
}

const DEFAULT_PRINT_COLUMNS = [
  'Library ID', 'Library Name', 'Branches', 'City', 'State', 'Admin Name', 'Plan', 'Status',
] as const;

const escapeHtml = (v: unknown) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

function statusBadgeClass(status: string): string {
  if (status === 'ACTIVE') return 'badge-active';
  if (status === 'SUSPENDED') return 'badge-suspended';
  if (status === 'CHURNED') return 'badge-churned';
  return 'badge-inactive';
}

export function printPlatformReportsRoster(
  records: readonly PlatformReportTableRecord[],
  title = 'SuperAdmin Platform Tenants & Growth Report',
  locale = 'en-IN',
  labels: PlatformPrintLabels = {},
): void {
  if (typeof window === 'undefined') return;
  const printWindow = window.open('', '_blank', 'width=1000,height=700');
  if (!printWindow) {
    window.print();
    return;
  }
  printWindow.opener = null;
  const effectiveTitle = labels.title ?? title;
  const cols = labels.columns && labels.columns.length === 8 ? labels.columns : DEFAULT_PRINT_COLUMNS;
  const dateStr = new Date().toLocaleDateString(locale, {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  const activeCount = records.filter((r) => r.status === 'ACTIVE').length;
  const totalBranches = records.reduce((acc, r) => acc + (r.branchCount || 0), 0);
  const cityCount = new Set(records.map((r) => r.city.trim()).filter(Boolean)).size;
  const widths = ['12%', '22%', '8%', '12%', '10%', '14%', '11%', '11%'];

  const html = `<!DOCTYPE html><html><head><title>${escapeHtml(effectiveTitle)}</title><style>
@page { size: landscape; margin: 8mm 6mm; } * { box-sizing: border-box; }
body { font-family: system-ui, sans-serif; color: rgb(15, 23, 42); margin: 0; padding: 10px; font-size: 8.5pt; line-height: 1.25; }
.header { display: flex; justify-content: space-between; border-bottom: 2px solid rgb(2, 132, 199); padding-bottom: 8px; margin-bottom: 8px; }
.title { font-size: 15px; font-weight: 800; text-transform: uppercase; color: rgb(2, 132, 199); }
.kpi-strip { display: flex; gap: 8px; margin-bottom: 8px; }
.kpi-chip { flex: 1; padding: 4px 8px; background: rgb(248, 250, 252); border: 1px solid rgb(226, 232, 240); border-radius: 4px; font-size: 8.5px; }
.kpi-chip strong { font-size: 10.5px; color: rgb(2, 132, 199); display: block; }
table { width: 100%; border-collapse: collapse; font-size: 8pt; table-layout: fixed; }
th { background-color: rgb(241, 245, 249); text-align: left; padding: 4px 5px; border: 1px solid rgb(203, 213, 225); font-weight: 700; font-size: 7.5pt; }
td { padding: 4px 5px; border: 1px solid rgb(226, 232, 240); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.badge { display: inline-block; padding: 1px 4px; border-radius: 3px; font-size: 7.5px; font-weight: 700; }
.badge-active { background: rgb(220, 252, 231); color: rgb(21, 128, 61); }
.badge-suspended { background: rgb(254, 243, 199); color: rgb(180, 83, 9); }
.badge-inactive { background: rgb(241, 245, 249); color: rgb(71, 85, 105); }
.badge-churned { background: rgb(254, 226, 226); color: rgb(185, 28, 28); }
</style></head><body>
<div class="header"><div><div class="title">${escapeHtml(effectiveTitle)}</div><div style="font-size: 9.5px; color: rgb(100, 116, 139);">${escapeHtml(labels.subtitle ?? 'Platform Tenants & Infrastructure Growth Overview')}</div></div><div style="font-size: 8.5px; text-align: right; color: rgb(71, 85, 105);"><div><strong>${escapeHtml(labels.generated ?? 'Generated:')}</strong> ${escapeHtml(dateStr)}</div><div>${escapeHtml(labels.confidential ?? 'Confidential SuperAdmin Platform Export')}</div></div></div>
<div class="kpi-strip"><div class="kpi-chip"><span>${escapeHtml(labels.totalTenants ?? 'Total Tenants')}</span><strong>${records.length}</strong></div><div class="kpi-chip"><span>${escapeHtml(labels.activeLibraries ?? 'Active Libraries')}</span><strong>${activeCount}</strong></div><div class="kpi-chip"><span>${escapeHtml(labels.totalBranches ?? 'Total Branches')}</span><strong>${totalBranches}</strong></div><div class="kpi-chip"><span>${escapeHtml(labels.uniqueCities ?? 'Cities Represented')}</span><strong>${cityCount}</strong></div></div>
<table><thead><tr>${cols.map((c, i) => `<th scope="col" style="width: ${widths[i]};">${escapeHtml(c)}</th>`).join('')}</tr></thead>
<tbody>${records.map((r) => `<tr><td><strong>${escapeHtml(r.libraryCode || '—')}</strong></td><td>${escapeHtml(r.libraryName || '—')}</td><td>${r.branchCount}</td><td>${escapeHtml(r.city || '—')}</td><td>${escapeHtml(r.state || '—')}</td><td>${escapeHtml(r.adminName || '—')}</td><td>${escapeHtml(r.plan || '—')}</td><td><span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(labels.statusLabels?.[r.status] ?? r.status)}</span></td></tr>`).join('')}</tbody></table>
<div style="margin-top: 10px; font-size: 8px; color: rgb(148, 163, 184); display: flex; justify-content: space-between; border-top: 1px solid rgb(226, 232, 240); padding-top: 4px;"><span>${escapeHtml(labels.footerLeft ?? 'Smart Library SaaS System · SuperAdmin Platform Analytics')}</span><span>${escapeHtml(labels.footerRight ?? 'Internal Operations Output')}</span></div>
<script>window.onload = function() { window.print(); }</script></body></html>`.trim();

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
