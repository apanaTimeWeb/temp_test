import type { SecurityReportTableRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/types/SuperadminAnalyticsSecurityReportsTypes';
import { formatSecurityEventLabel } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/utils/SuperadminAnalyticsSecurityReportsFormatters';

/** Prints security reports roster in 1 landscape page without overflow. */
const escapeHtml = (v: unknown) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export function printSecurityReportsRoster(
  records: readonly SecurityReportTableRecord[],
  title = 'SuperAdmin Security Audit & Threat Intelligence Report',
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

  const criticalCount = records.filter((r) => r.severity === 'CRITICAL').length;
  const highCount = records.filter((r) => r.severity === 'HIGH').length;

  const html = `<!DOCTYPE html><html><head><title>${escapeHtml(title)}</title><style>
@page { size: landscape; margin: 8mm 6mm; } * { box-sizing: border-box; }
body { font-family: system-ui, sans-serif; color: rgb(15, 23, 42); margin: 0; padding: 10px; font-size: 8.5pt; line-height: 1.25; }
.header { display: flex; justify-content: space-between; border-bottom: 2px solid rgb(153, 27, 27); padding-bottom: 8px; margin-bottom: 8px; }
.title { font-size: 15px; font-weight: 800; text-transform: uppercase; color: rgb(153, 27, 27); }
.kpi-strip { display: flex; gap: 8px; margin-bottom: 8px; }
.kpi-chip { flex: 1; padding: 4px 8px; background: rgb(248, 250, 252); border: 1px solid rgb(226, 232, 240); border-radius: 4px; font-size: 8.5px; }
.kpi-chip strong { font-size: 10.5px; color: rgb(153, 27, 27); display: block; }
table { width: 100%; border-collapse: collapse; font-size: 8pt; table-layout: fixed; }
th { background-color: rgb(241, 245, 249); text-align: left; padding: 4px 5px; border: 1px solid rgb(203, 213, 225); font-weight: 700; font-size: 7.5pt; }
td { padding: 4px 5px; border: 1px solid rgb(226, 232, 240); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.badge { display: inline-block; padding: 1px 4px; border-radius: 3px; font-size: 7.5px; font-weight: 700; }
.badge-critical { background: rgb(254, 226, 226); color: rgb(153, 27, 27); } .badge-high { background: rgb(255, 237, 213); color: rgb(194, 65, 12); }
</style></head><body>
<div class="header"><div><div class="title">${escapeHtml(title)}</div><div style="font-size: 9.5px; color: rgb(100, 116, 139);">Zero-Trust Access Log & Threat Telemetry Ledger</div></div><div style="font-size: 8.5px; text-align: right; color: rgb(71, 85, 105);"><div><strong>Generated:</strong> ${escapeHtml(dateStr)}</div><div>Restricted Security Document</div></div></div>
<div class="kpi-strip"><div class="kpi-chip"><span>Total Events</span><strong>${records.length}</strong></div><div class="kpi-chip"><span>Critical Alerts</span><strong>${criticalCount}</strong></div><div class="kpi-chip"><span>High Severity</span><strong>${highCount}</strong></div><div class="kpi-chip"><span>Audit Standard</span><strong>SOC2 Type II</strong></div></div>
<table><thead><tr><th scope="col" style="width: 14%;">Timestamp</th><th scope="col" style="width: 18%;">Event Type</th><th scope="col" style="width: 10%;">Severity</th><th scope="col" style="width: 16%;">Library</th><th scope="col" style="width: 14%;">User</th><th scope="col" style="width: 12%;">IP Address</th><th scope="col" style="width: 16%;">Location</th></tr></thead>
<tbody>${records.map((r) => `<tr><td>${escapeHtml(r.timestamp)}</td><td>${escapeHtml(formatSecurityEventLabel(r.eventType))}</td><td><span class="badge ${r.severity === 'CRITICAL' ? 'badge-critical' : r.severity === 'HIGH' ? 'badge-high' : ''}">${escapeHtml(r.severity)}</span></td><td>${escapeHtml(r.libraryName)}</td><td>${escapeHtml(r.adminName)}</td><td>${escapeHtml(r.ipAddress)}</td><td>${escapeHtml(r.location)}</td></tr>`).join('')}</tbody></table>
<div style="margin-top: 10px; font-size: 8px; color: rgb(148, 163, 184); display: flex; justify-content: space-between; border-top: 1px solid rgb(226, 232, 240); padding-top: 4px;"><span>Smart Library SaaS System · SuperAdmin Security Center</span><span>Strictly Confidential</span></div>
<script>window.onload = function() { window.print(); }</script></body></html>`.trim();

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
