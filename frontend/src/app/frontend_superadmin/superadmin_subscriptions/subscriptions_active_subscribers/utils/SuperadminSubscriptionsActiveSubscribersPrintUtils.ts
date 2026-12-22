'use client';

import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersFormatters';

type SubscriberContactFields = SuperadminSubscriptionRecord & {
  billingContact?: string;
  phone?: string;
};

/**
 * Prints subscriber roster.
 */
const escapeHtml = (v: unknown) => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export function printSuperadminSubscriptionsRoster(
  subscribers: SuperadminSubscriptionRecord[],
  title = 'Active Subscribers Directory',
  locale = 'en-IN',
): void {
  const printWindow = window.open('', '_blank', 'width=1100,height=800');
  if (!printWindow) return;
  printWindow.opener = null;

  const totalMrr = subscribers.reduce((acc, r) => acc + (typeof r.mrr === 'number' ? r.mrr : 0), 0);
  const paidCount = subscribers.filter((r) => r.status === 'Paid').length;

  const rowsHtml = subscribers
    .map(
      (sub, idx) => `
    <tr style="background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; page-break-inside: avoid;">
      <td style="padding: 5px 6px; border: 1px solid #cbd5e1; font-weight: 700; font-size: 10px;">${escapeHtml(sub.tenant)}</td>
      <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: center; font-size: 9px;"><span style="display:inline-block; padding: 1px 6px; border-radius: 9999px; font-weight: 700; background: #e0e7ff; color: #3730a3;">${escapeHtml(sub.plan)}</span></td>
      <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: center; color: #64748b; font-size: 9.5px;">${escapeHtml(sub.cycle)}</td>
      <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: right; font-weight: 700; font-size: 10px; color: #059669;">${escapeHtml(formatSuperadminSubscriptionsMajorPreviewCurrency(sub.mrr ?? 0, 'INR', locale))}</td>
      <td style="padding: 5px 6px; border: 1px solid #cbd5e1; text-align: center; font-size: 9px;"><span style="display:inline-block; padding: 1px 6px; border-radius: 9999px; font-weight: 700; background: ${sub.status === 'Paid' ? '#dcfce7; color: #15803d;' : sub.status === 'Due Soon' ? '#fef3c7; color: #b45309;' : '#ffe4e6; color: #e11d48;'}">${escapeHtml(sub.status)}</span></td>
      <td style="padding: 5px 6px; border: 1px solid #cbd5e1; font-size: 9.5px; color: #334155;">${escapeHtml((sub as SubscriberContactFields).billingContact || 'Primary Admin')}<br/><span style="color:#0284c7;font-weight:600;">${escapeHtml((sub as SubscriberContactFields).phone || '')}</span></td>
    </tr>`
    )
    .join('');

  const html = `
  <!DOCTYPE html>
  <html>
    <head>
      <title>${escapeHtml(title)} - Smart Library SaaS</title>
      <meta charset="utf-8" />
      <style>
        @page { size: landscape; margin: 8mm 6mm; }
        *, *::before, *::after { box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 10px; font-size: 10px; line-height: 1.3; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #4f46e5; padding-bottom: 8px; margin-bottom: 10px; }
        .title { font-size: 18px; font-weight: 800; color: #1e1b4b; margin: 0; text-transform: uppercase; letter-spacing: 0.5px; }
        .subtitle { font-size: 10px; color: #64748b; margin-top: 2px; }
        .kpis { display: flex; gap: 10px; margin-bottom: 10px; }
        .kpi { flex: 1; padding: 6px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; }
        .kpi-label { font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: 700; }
        .kpi-val { font-size: 14px; font-weight: 800; color: #0f172a; }
        table { width: 100%; border-collapse: collapse; font-size: 10px; table-layout: fixed; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th { background: #1e1b4b; color: #ffffff; text-align: left; padding: 6px; font-size: 9px; text-transform: uppercase; letter-spacing: 0.05em; border: 1px solid #312e81; }
        @media print {
          body { padding: 0; }
          .no-print { display: none !important; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1 class="title">${escapeHtml(title)}</h1>
          <p class="subtitle">Smart Library SaaS SuperAdmin Console • Generated: ${escapeHtml(new Date().toLocaleString(locale))}</p>
        </div>
        <div class="no-print" style="display:flex;gap:8px;">
          <button onclick="window.print()" style="background:#4f46e5;color:#fff;border:none;padding:6px 14px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">Print Roster</button>
          <button onclick="window.close()" style="background:#f1f5f9;color:#475569;border:1px solid #cbd5e1;padding:6px 12px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;">Close</button>
        </div>
      </div>
      <div class="kpis">
        <div class="kpi"><span class="kpi-label">Active Subscribers:</span><span class="kpi-val">${subscribers.length}</span></div>
        <div class="kpi"><span class="kpi-label">Total MRR:</span><span class="kpi-val" style="color:#059669;">${escapeHtml(formatSuperadminSubscriptionsMajorPreviewCurrency(totalMrr, 'INR', locale))}</span></div>
        <div class="kpi"><span class="kpi-label">Paid Ratio:</span><span class="kpi-val">${Math.round((paidCount / Math.max(1, subscribers.length)) * 100)}%</span></div>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col" style="width: 25%;">Tenant / Library</th>
            <th scope="col" style="width: 12%; text-align: center;">Plan</th>
            <th scope="col" style="width: 12%; text-align: center;">Cycle</th>
            <th scope="col" style="width: 16%; text-align: right;">MRR Contribution</th>
            <th scope="col" style="width: 14%; text-align: center;">Payment Status</th>
            <th scope="col" style="width: 21%;">Contact Details</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </body>
  </html>`;

  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 500);
}
