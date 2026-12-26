import type { AdminAssetRecord } from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import { toast } from '@/lib/toast';

const FORMULA_PREFIX = /^[\u0000-\u0020]*[=+\-@\t\r]/;
const PLAIN_SIGNED_NUMBER = /^-?\d+(?:\.\d+)?$/;

function neutralizeFormula(value: unknown): string {
  const text = String(value ?? '');
  if (typeof value === 'number' && Number.isFinite(value)) return text;
  if (PLAIN_SIGNED_NUMBER.test(text.trim())) return text;
  return FORMULA_PREFIX.test(text) ? `'${text}` : text;
}

export function escapeAssetHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function escapeAssetsExcelCell(value: unknown): string {
  return escapeAssetHtml(neutralizeFormula(value));
}

export function escapeAssetsCsvCell(value: unknown): string {
  return `"${neutralizeFormula(value).replaceAll('"', '""')}"`;
}

function toLocalCalendarIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function triggerAssetDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const ASSET_HEADERS = [
  'Asset Code', 'Asset Name', 'Category', 'Branch', 'Location', 'Purchase Date',
  'Purchase Cost (INR)', 'Book Value (INR)', 'Status', 'Warranty Expiry',
  'AMC Status', 'AMC Vendor', 'AMC Expiry', 'Serial Number',
];

export function exportAdminAssetsCsv(filteredRecords: AdminAssetRecord[], toastMessage?: string): void {
  const rows = filteredRecords.map((r) => [
    r.assetCode,
    r.name,
    r.category,
    r.branchName,
    r.locationWithinBranch,
    r.purchaseDate,
    (r.purchaseCost / 100).toFixed(2),
    (r.currentBookValue / 100).toFixed(2),
    r.status,
    r.warrantyExpiryDate,
    r.amcStatus,
    r.amcVendorName ?? '',
    r.amcExpiryDate ?? '',
    r.serialNumber ?? '',
  ].map(escapeAssetsCsvCell));
  const csv = [ASSET_HEADERS.map(escapeAssetsCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\n');
  triggerAssetDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `admin-asset-register-audit-${toLocalCalendarIsoDate()}.csv`,
  );
  toast.success(toastMessage ?? `Exported ${filteredRecords.length} asset records to CSV`, { id: 'admin-assets-csv-export' });
}

export function exportAdminAssetsExcel(
  filteredRecords: AdminAssetRecord[],
  currency = 'INR',
  locale = 'en-IN',
  toastMessage?: string,
): void {
  const resolvedCurrency = /^[A-Z]{3}$/.test(currency.trim().toUpperCase()) ? currency.trim().toUpperCase() : 'INR';
  const fmt = (minor: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: resolvedCurrency, maximumFractionDigits: 2 }).format(minor / 100);
  const rows = filteredRecords.map((r) => [
    r.assetCode, r.name, r.category, r.branchName, r.locationWithinBranch, r.purchaseDate,
    fmt(r.purchaseCost),
    fmt(r.currentBookValue),
    r.status.replace(/_/g, ' '), r.warrantyExpiryDate, r.amcStatus.replace(/_/g, ' '),
    r.amcVendorName ?? 'None', r.amcExpiryDate ?? '-', r.serialNumber ?? '-',
  ]);
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>
        table { border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 12px; }
        th { background-color: #0284c7; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #0369a1; text-align: left; }
        td { padding: 8px; border: 1px solid #cbd5e1; } tr:nth-child(even) { background-color: #f0f9ff; }
      </style>
    </head>
    <body><table>
      <thead><tr>${ASSET_HEADERS.map((h) => `<th>${escapeAssetsExcelCell(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeAssetsExcelCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></body></html>
  `.trim();
  triggerAssetDownload(
    new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' }),
    `admin-asset-register-audit-${toLocalCalendarIsoDate()}.xls`,
  );
  toast.success(toastMessage ?? `Exported ${filteredRecords.length} asset records to Excel (.xls)`, { id: 'admin-assets-excel-export' });
}
