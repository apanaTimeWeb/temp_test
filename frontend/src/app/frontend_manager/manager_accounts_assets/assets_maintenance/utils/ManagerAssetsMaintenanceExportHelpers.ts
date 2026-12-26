// RESPONSIBILITY: Safe RFC-4180 CSV export, formula-escape sanitization, and INR helpers for assets_maintenance.
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';

const INR_RUPEES_FORMATTER = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const INR_FIXED_TWO = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });

export function formatMaintenanceInrRupees(rupees: number): string {
  return INR_RUPEES_FORMATTER.format(rupees);
}

export function formatMaintenanceMinorInr(minorAmount: number, currency = 'INR'): string {
  const safeMinor = Number.isFinite(minorAmount) ? minorAmount : 0;
  const frac = Math.abs(Math.trunc(safeMinor)) % 100 !== 0;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency, minimumFractionDigits: frac ? 2 : 0, maximumFractionDigits: 2 }).format(safeMinor / 100);
}

export function formatMaintenanceLocalIsoDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

export const MAINTENANCE_CURRENCY_SYMBOL = INR_RUPEES_FORMATTER.format(0).replace(/[0-9.,\s]/g, '');

/** Escapes CSV cells; spreadsheet formula apostrophe is placed INSIDE quotes. */
export function escapeMaintenanceCsvCell(v: unknown): string {
  const s = String(v ?? '');
  const escaped = s.replace(/"/g, '""');
  return /^[\u0000-\u0020]*[=+\-@]/.test(s) ? `"'${escaped}"` : `"${escaped}"`;
}

function triggerCsvDownload(csvText: string, filename: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+/, '') || 'asset_maintenance.csv';
  const content = csvText.startsWith('\uFEFF') ? csvText : `\uFEFF${csvText}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: safeName.endsWith('.csv') ? safeName : `${safeName}.csv`,
    hidden: true,
  });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadServerMaintenanceCsv(filename: string, csv: string): void {
  triggerCsvDownload(csv, filename);
}

export function exportMaintenanceLogsCsv(rows: MaintenanceLogItem[]): void {
  const headers = ['Ticket ID', 'Asset Name', 'Priority', 'Type', 'Issue', 'Reported Date', 'Scheduled Date', 'Vendor', 'Cost (INR)', 'Status']
    .map(escapeMaintenanceCsvCell).join(',');
  const csvRows = rows
    .map((l) => [
      l.backendId ?? l.id,
      l.assetName,
      l.priority ?? '',
      l.type ?? '',
      l.issue,
      l.reportedDate,
      l.scheduledDate,
      l.vendor,
      INR_FIXED_TWO.format(l.cost / 100),
      l.status,
    ].map(escapeMaintenanceCsvCell).join(','))
    .join('\r\n');
  triggerCsvDownload(`${headers}\r\n${csvRows}`, `asset_maintenance_${formatMaintenanceLocalIsoDate(new Date())}.csv`);
}
