// RESPONSIBILITY: Safe CSV export helpers (formula-injection escaped) for client and server assets_register exports.
// DATA FLOW: Asset rows or server CSV payload -> Blob download -> browser file save.

import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';

function formatMinorForCsv(amountMinor: number, currencyCode: string, locale: string): string {
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  });
  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  return (amountMinor / 10 ** digits).toFixed(digits);
}

export function formatAssetsRegisterLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Escapes CSV fields and prefixes spreadsheet formula triggers inside quotes to neutralize formula injection. */
export function escapeAssetsRegisterCsvCell(v: unknown): string {
  const s = String(v ?? '');
  const safe = /^[\u0000-\u0020]*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export interface ExportAssetsRegisterCsvOptions {
  currencyCode?: string;
  locale?: string;
  headers?: readonly string[];
}

function triggerCsvDownload(csvText: string, filename: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'assets_register.csv';
  const content = csvText.startsWith('\uFEFF') ? csvText : `\uFEFF${csvText}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: safeName,
    hidden: true,
  });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportAssetsRegisterCsv(
  rows: ManagerAssetsRegisterAsset[],
  options: ExportAssetsRegisterCsvOptions = {},
): void {
  const currencyCode = options.currencyCode ?? 'INR';
  const locale = options.locale ?? 'en-IN';
  const headerLabels = options.headers ?? [
    'Asset ID',
    'Asset Name',
    'Category',
    'Purchase Date',
    `Purchase Cost (${currencyCode})`,
    `Current Value (${currencyCode})`,
    'Location',
    'Status',
  ];

  const headers = headerLabels.map(escapeAssetsRegisterCsvCell).join(',');
  const csvRows = rows
    .map((a) =>
      [
        a.assetCode ?? a.backendId ?? a.id,
        a.name,
        a.category,
        a.purchaseDate,
        formatMinorForCsv(a.purchaseValue, currencyCode, locale),
        formatMinorForCsv(a.currentValue, currencyCode, locale),
        a.location,
        a.status,
      ]
        .map(escapeAssetsRegisterCsvCell)
        .join(','),
    )
    .join('\r\n');

  triggerCsvDownload(
    `${headers}\r\n${csvRows}`,
    `assets_register_${formatAssetsRegisterLocalIsoDate(new Date())}.csv`,
  );
}

export function downloadServerAssetRegisterCsv(csv: string, filename: string): void {
  triggerCsvDownload(csv, filename);
}
