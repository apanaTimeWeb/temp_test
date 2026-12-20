// RESPONSIBILITY: Export active subscriber records as CSV (formula-safe) and Excel (.xls, HTML-escaped & locale currency).
'use client';

import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersFormatters';

type SubscriberContactFields = SuperadminSubscriptionRecord & {
  billingContact?: string;
  phone?: string;
  email?: string;
};

const escapeHtml = (val: unknown): string =>
  String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

function escapeCsv(val: unknown): string {
  if (val === null || val === undefined) return '""';
  const str = String(val);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function downloadSuperadminSubscriptionsCsv(
  subscribers: SuperadminSubscriptionRecord[],
  filename = 'superadmin_subscriptions_export.csv',
): void {
  const headers = ['Subscription ID', 'Tenant / Library', 'Plan', 'Billing Cycle', 'MRR (INR)', 'Payment Status', 'Contact Person', 'Phone', 'Email'];
  const rows = subscribers.map((sub) => [
    escapeCsv(sub.id),
    escapeCsv(sub.tenant),
    escapeCsv(sub.plan),
    escapeCsv(sub.cycle),
    escapeCsv(sub.mrr),
    escapeCsv(sub.status),
    escapeCsv((sub as SubscriberContactFields).billingContact || '—'),
    escapeCsv((sub as SubscriberContactFields).phone || '—'),
    escapeCsv((sub as SubscriberContactFields).email || '—'),
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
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

export function downloadSuperadminSubscriptionsExcel(
  subscribers: SuperadminSubscriptionRecord[],
  filename = 'superadmin_subscriptions_export.xls',
  locale = 'en-IN',
): void {
  const tableRows = subscribers
    .map((sub, idx) => {
      const statusColor = sub.status === 'Paid' ? '#059669' : sub.status === 'Due Soon' ? '#d97706' : '#e11d48';
      const contact = sub as SubscriberContactFields;
      return `
      <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="padding: 8px; border: 1px solid #cbd5e1; font-weight: bold;">${escapeHtml(sub.tenant)}</td>
        <td style="padding: 8px; border: 1px solid #cbd5e1; text-align: center;">${escapeHtml(sub.plan)}</td>
        <td style="padding: 8px; border: 1px solid #cbd5e1; text-align: center;">${escapeHtml(sub.cycle)}</td>
        <td style="padding: 8px; border: 1px solid #cbd5e1; text-align: right; font-weight: bold;">${escapeHtml(formatSuperadminSubscriptionsMajorPreviewCurrency(sub.mrr ?? 0, 'INR', locale))}</td>
        <td style="padding: 8px; border: 1px solid #cbd5e1; text-align: center; color: ${statusColor}; font-weight: bold;">${escapeHtml(sub.status)}</td>
        <td style="padding: 8px; border: 1px solid #cbd5e1;">${escapeHtml(contact.billingContact || '—')}</td>
        <td style="padding: 8px; border: 1px solid #cbd5e1;">${escapeHtml(contact.phone || '—')}</td>
        <td style="padding: 8px; border: 1px solid #cbd5e1;">${escapeHtml(contact.email || '—')}</td>
      </tr>`;
    })
    .join('');

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
  <head>
    <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
    <style>
      body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
      table { border-collapse: collapse; width: 100%; }
      th { background-color: #4f46e5; color: #ffffff; padding: 10px; font-weight: bold; border: 1px solid #4338ca; text-align: left; }
    </style>
  </head>
  <body>
    <h2>Smart Library SaaS - Active Subscribers Roster</h2>
    <p>Export Date: ${escapeHtml(new Date().toLocaleString(locale))} | Total Subscribers: ${subscribers.length}</p>
    <table>
      <thead><tr><th scope="col">Tenant / Library</th><th scope="col">Plan</th><th scope="col">Cycle</th><th scope="col">MRR Contribution</th><th scope="col">Status</th><th scope="col">Billing Contact</th><th scope="col">Phone</th><th scope="col">Email</th></tr></thead>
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
