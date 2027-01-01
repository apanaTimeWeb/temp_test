// RESPONSIBILITY: Open a safe printable report for the subscriptions roster using locale-aware currency formatting.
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

export function printSuperadminSubscriptionsRoster(
  subs: SuperadminSubscriptionRecord[],
  title = 'SaaS Subscriptions Roster',
  locale = 'en-IN',
): void {
  const printWindow = window.open('', '_blank', 'width=1100,height=800');
  if (!printWindow) return;
  printWindow.opener = null;

  const activeCount = subs.filter((s) => s.status === 'Active' || s.status === 'Paid').length;

  const mrrByCurrency = new Map<string, number>();
  for (const s of subs) {
    const cur = resolveSubscriptionCurrency(s.currency);
    mrrByCurrency.set(cur, (mrrByCurrency.get(cur) ?? 0) + (s.mrr || 0));
  }
  const totalMrrText = mrrByCurrency.size === 0
    ? formatSuperadminSubscriptionsMajorPreviewCurrency(0, 'INR', locale)
    : Array.from(mrrByCurrency.entries())
        .map(([cur, amt]) => formatSuperadminSubscriptionsMajorPreviewCurrency(amt, cur, locale))
        .join(' + ');

  const rowsHtml = subs
    .map(
      (s, idx) => `
    <tr style="background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; page-break-inside: avoid;">
      <td style="padding: 6px; border: 1px solid #cbd5e1; font-weight: 700;">${escapeHtml(s.tenant)}</td>
      <td style="padding: 6px; border: 1px solid #cbd5e1;">${escapeHtml(s.plan)}</td>
      <td style="padding: 6px; border: 1px solid #cbd5e1; text-align: center;">${escapeHtml(s.cycle)}</td>
      <td style="padding: 6px; border: 1px solid #cbd5e1; text-align: right; font-weight: 700; color: #059669;">${escapeHtml(formatSuperadminSubscriptionsMajorPreviewCurrency(s.mrr, resolveSubscriptionCurrency(s.currency), locale))}</td>
      <td style="padding: 6px; border: 1px solid #cbd5e1; text-align: center; font-weight: 700;">${escapeHtml(s.status)}</td>
      <td style="padding: 6px; border: 1px solid #cbd5e1; text-align: center;">${escapeHtml(s.renewalDate || 'N/A')}</td>
      <td style="padding: 6px; border: 1px solid #cbd5e1;">${escapeHtml(s.email || s.phone || 'N/A')}</td>
    </tr>`,
    )
    .join('');

  const html = `
    <!DOCTYPE html><html><head><title>${escapeHtml(title)}</title><meta charset="utf-8"/><style>
      body { font-family: -apple-system, sans-serif; padding: 15px; font-size: 11px; }
      table { width: 100%; border-collapse: collapse; margin-top: 15px; }
      th { background: #1e1b4b; color: white; padding: 8px; text-align: left; font-size: 10px; }
      .kpis { display: flex; gap: 15px; margin: 10px 0; }
      .kpi { padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; }
    </style></head><body>
      <h1>${escapeHtml(title)}</h1>
      <p>Generated: ${escapeHtml(new Date().toLocaleString(locale))}</p>
      <div class="kpis">
        <div class="kpi"><strong>Total Tenants:</strong> ${subs.length}</div>
        <div class="kpi"><strong>Active Tenants:</strong> ${activeCount}</div>
        <div class="kpi"><strong>Total MRR:</strong> ${escapeHtml(totalMrrText)}</div>
      </div>
      <table><thead><tr><th scope="col">Tenant</th><th scope="col">Plan</th><th scope="col">Cycle</th><th scope="col">MRR</th><th scope="col">Status</th><th scope="col">Renewal Date</th><th scope="col">Contact</th></tr></thead><tbody>${rowsHtml}</tbody></table>
    </body></html>`;

  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 500);
}
