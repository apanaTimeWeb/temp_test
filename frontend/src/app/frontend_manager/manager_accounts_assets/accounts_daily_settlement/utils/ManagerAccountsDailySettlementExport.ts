import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';

function escapeCsvCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[\u0000-\u0020]*[=+\-@]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]+/g, '_');
  return cleaned.toLowerCase().endsWith('.csv') ? cleaned : `${cleaned}.csv`;
}

/** Triggers a safe UTF-8 BOM CSV download returned from the verified backend export endpoint. */
export function downloadServerSettlementCsv(filename: string, csvContent: string): void {
  const safeContent = csvContent.startsWith('\uFEFF') ? csvContent : `\uFEFF${csvContent}`;
  const blob = new Blob([safeContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = sanitizeFilename(filename);
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Module-local client CSV serializer (kept for filtered offline export unit coverage). */
export function exportDailySettlementsCsv(entries: Entry[], dateScopeLabel: string, locale = 'en-IN'): void {
  const formatter = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  });
  const headers = ['Shift', 'Opening (INR)', 'Cash (INR)', 'UPI (INR)', 'Expenses (INR)', 'Closing (INR)', 'Settled By', 'Status']
    .map(escapeCsvCell)
    .join(',');
  const rows = entries
    .map((e) =>
      [
        e.shift,
        formatter.format(e.openingBalance / 100),
        formatter.format(e.cashCollected / 100),
        formatter.format(e.upiCollected / 100),
        formatter.format(e.expenses / 100),
        formatter.format(e.closingBalance / 100),
        e.settledBy || '',
        e.rawStatus ?? e.status,
      ]
        .map(escapeCsvCell)
        .join(','),
    )
    .join('\r\n');

  const safeScope = dateScopeLabel.toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  const filename = `daily_settlement_${safeScope}_${new Intl.DateTimeFormat('en-CA').format(new Date())}.csv`;
  downloadServerSettlementCsv(filename, `${headers}\r\n${rows}`);
}
