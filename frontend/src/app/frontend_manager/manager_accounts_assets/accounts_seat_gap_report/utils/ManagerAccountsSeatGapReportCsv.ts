// RESPONSIBILITY: Safe RFC-4180 CSV export and formula-injection sanitization for accounts_seat_gap_report.
import type { GapRow } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { formatLocalIsoDate } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers';

const INR_FIXED_TWO = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});

/** Escapes CSV cells; spreadsheet formula apostrophe is placed INSIDE quotes. */
export function escapeSeatGapCsvCell(v: unknown): string {
  const s = String(v ?? '');
  const escaped = s.replace(/"/g, '""');
  return /^[\u0000-\u0020]*[=+\-@]/.test(s) ? `"'${escaped}"` : `"${escaped}"`;
}

function triggerCsvDownload(csvText: string, filename: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+/, '') || 'seat_gap_report.csv';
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

export function downloadServerSeatGapCsv(filename: string, csv: string): void {
  triggerCsvDownload(csv, filename);
}

export function exportSeatGapReportCsv(rows: GapRow[]): void {
  const headers = [
    'Seat / Shift', 'Shift', 'Floor', 'Last Occupied Date', 'Gap Days',
    'Capacity', 'Occupied', 'Vacant Seats', 'Overbooked', 'Occupancy %',
    'Currency', 'Revenue Loss', 'Status',
  ].map(escapeSeatGapCsvCell).join(',');
  const csvRows = rows
    .map((r) =>
      [
        r.seatNo, r.shift, r.floor, r.lastOccupied, r.gapDays,
        r.totalCapacity ?? '', r.occupiedSeats ?? '', r.vacantSeats ?? '',
        r.overbookedCount ?? '', r.occupancyPct !== undefined ? `${r.occupancyPct}%` : '',
        r.currency ?? '', INR_FIXED_TWO.format(r.revenueLoss / 100), r.status,
      ].map(escapeSeatGapCsvCell).join(','),
    )
    .join('\r\n');
  triggerCsvDownload(`${headers}\r\n${csvRows}`, `seat_gap_report_${formatLocalIsoDate(new Date())}.csv`);
}
