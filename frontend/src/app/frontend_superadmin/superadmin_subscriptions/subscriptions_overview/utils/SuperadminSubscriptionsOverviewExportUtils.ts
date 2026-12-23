// RESPONSIBILITY: Export utilities (CSV, Excel) for SaaS Subscriptions Overview using locale-aware currency formatter.
'use client';

import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { resolveSubscriptionCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewBulkWhatsAppUtils';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewFormatters';

const escapeHtml = (v: unknown) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const esc = (v: unknown) => {
  const s = String(v ?? '');
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

/**
 * Downloads subscriptions as standard CSV with UTF-8 BOM and formula-injection escaping.
 */
export function downloadSuperadminSubscriptionsCsv(
  subs: SuperadminSubscriptionRecord[],
  filename = 'superadmin_subscriptions_roster.csv',
): void {
  const headers = ['ID', 'Tenant', 'Plan', 'Cycle', 'Currency', 'MRR', 'Status', 'Renewal Date', 'Auto Renewal', 'Branches', 'Email', 'Phone'];

  const rows = subs.map((s) =>
    [
      esc(s.id),
      esc(s.tenant),
      esc(s.plan),
      esc(s.cycle),
      esc(resolveSubscriptionCurrency(s.currency)),
      s.mrr,
      esc(s.status),
      esc(s.renewalDate || 'N/A'),
      s.autoRenewal ? 'Yes' : 'No',
      s.branchesCount ?? 1,
      esc(s.email || ''),
      esc(s.phone || ''),
    ].join(','),
  );

  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads subscriptions as Excel (.xls) spreadsheet using locale-aware currency formatting.
 */
export function downloadSuperadminSubscriptionsExcel(
  subs: SuperadminSubscriptionRecord[],
  filename = 'superadmin_subscriptions_roster.xls',
  locale = 'en-IN',
): void {
  const tableRows = subs
    .map(
      (s, idx) => `
    <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
      <td style="padding: 8px; border: 1px solid #cbd5e1; font-weight: bold;">${escapeHtml(s.tenant)}</td>
      <td style="padding: 8px; border: 1px solid #cbd5e1;">${escapeHtml(s.plan)}</td>
      <td style="padding: 8px; border: 1px solid #cbd5e1; text-align: center;">${escapeHtml(s.cycle)}</td>
      <td style="padding: 8px; border: 1px solid #cbd5e1; text-align: right; font-weight: bold;">${escapeHtml(formatSuperadminSubscriptionsMajorPreviewCurrency(s.mrr, resolveSubscriptionCurrency(s.currency), locale))}</td>
      <td style="padding: 8px; border: 1px solid #cbd5e1; text-align: center; font-weight: bold;">${escapeHtml(s.status)}</td>
      <td style="padding: 8px; border: 1px solid #cbd5e1; text-align: center;">${escapeHtml(s.renewalDate || 'N/A')}</td>
      <td style="padding: 8px; border: 1px solid #cbd5e1; text-align: center;">${s.branchesCount ?? 1}</td>
      <td style="padding: 8px; border: 1px solid #cbd5e1;">${escapeHtml(s.email || s.phone || 'N/A')}</td>
    </tr>`,
    )
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>body { font-family: Calibri, Arial, sans-serif; } table { border-collapse: collapse; width: 100%; } th { background-color: #4f46e5; color: white; padding: 10px; text-align: left; }</style>
    </head>
    <body>
      <h2>Smart Library SaaS - Subscriptions & Tenants Roster</h2>
      <p>Export Date: ${escapeHtml(new Date().toLocaleString(locale))} | Total: ${subs.length}</p>
      <table>
        <thead><tr><th scope="col">Tenant</th><th scope="col">Plan</th><th scope="col">Cycle</th><th scope="col">MRR</th><th scope="col">Status</th><th scope="col">Renewal Date</th><th scope="col">Branches</th><th scope="col">Contact</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
    </body>
    </html>`;

  const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
