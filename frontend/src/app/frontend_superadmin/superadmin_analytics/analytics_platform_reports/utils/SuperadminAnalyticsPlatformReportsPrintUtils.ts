import type { PlatformReportTableRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';

/** Prints platform reports roster in 1 landscape page without overflow. */
const escapeHtml = (v: unknown) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export function printPlatformReportsRoster(
  records: readonly PlatformReportTableRecord[],
  title = 'SuperAdmin Platform Tenants & Growth Report',
  locale = 'en-IN',
): void {
  if (typeof window === 'undefined') return;
  const printWindow = window.open('', '_blank', 'width=1000,height=700');
  if (!printWindow) {
    window.print();
    return;
  }
  printWindow.opener = null;
  const dateStr = new Date().toLocaleDateString(locale, {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const activeCount = records.filter((r) => r.status === 'ACTIVE').length;
  const totalBranches = records.reduce((acc, r) => acc + (r.branchCount || 0), 0);

  const html = `<!DOCTYPE html><html><head><title>${escapeHtml(title)}</title><style>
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
.badge-active { background: rgb(220, 252, 231); color: rgb(21, 128, 61); } .badge-inactive { background: rgb(254, 226, 226); color: rgb(185, 28, 28); }
</style></head><body>
<div class="header"><div><div class="title">${escapeHtml(title)}</div><div style="font-size: 9.5px; color: rgb(100, 116, 139);">Platform Tenants & Infrastructure Growth Overview</div></div><div style="font-size: 8.5px; text-align: right; color: rgb(71, 85, 105);"><div><strong>Generated:</strong> ${escapeHtml(dateStr)}</div><div>Confidential SuperAdmin Platform Export</div></div></div>
<div class="kpi-strip"><div class="kpi-chip"><span>Total Tenants</span><strong>${records.length}</strong></div><div class="kpi-chip"><span>Active Libraries</span><strong>${activeCount}</strong></div><div class="kpi-chip"><span>Total Branches</span><strong>${totalBranches}</strong></div><div class="kpi-chip"><span>Growth Tier</span><strong>Multi-Region</strong></div></div>
<table><thead><tr><th scope="col" style="width: 12%;">Library ID</th><th scope="col" style="width: 22%;">Library Name</th><th scope="col" style="width: 8%;">Branches</th><th scope="col" style="width: 12%;">City</th><th scope="col" style="width: 10%;">State</th><th scope="col" style="width: 14%;">Admin Name</th><th scope="col" style="width: 11%;">Plan</th><th scope="col" style="width: 11%;">Status</th></tr></thead>
<tbody>${records.map((r) => `<tr><td><strong>${escapeHtml(r.libraryCode)}</strong></td><td>${escapeHtml(r.libraryName)}</td><td>${r.branchCount}</td><td>${escapeHtml(r.city)}</td><td>${escapeHtml(r.state)}</td><td>${escapeHtml(r.adminName)}</td><td>${escapeHtml(r.plan)}</td><td><span class="badge ${r.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}">${escapeHtml(r.status)}</span></td></tr>`).join('')}</tbody></table>
<div style="margin-top: 10px; font-size: 8px; color: rgb(148, 163, 184); display: flex; justify-content: space-between; border-top: 1px solid rgb(226, 232, 240); padding-top: 4px;"><span>Smart Library SaaS System · SuperAdmin Platform Analytics</span><span>Internal Operations Output</span></div>
<script>window.onload = function() { window.print(); }</script></body></html>`.trim();

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
