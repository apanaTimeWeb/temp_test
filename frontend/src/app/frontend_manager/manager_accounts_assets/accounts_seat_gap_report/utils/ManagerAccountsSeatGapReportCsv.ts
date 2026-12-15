import type { GapRow } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';

const INR_FIXED_TWO = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});

function escapeCsvCell(v: unknown): string {
  const s = String(v ?? '');
  return /^[\u0000-\u0020]*[=+\-@]/.test(s) ? `'"${s.replace(/"/g, '""')}"` : `"${s.replace(/"/g, '""')}"`;
}

/** Exports seat gap report rows to an RFC-4180 sanitized CSV file download. */
export function exportSeatGapReportCsv(rows: GapRow[]): void {
  const headers = ['Seat No', 'Shift', 'Floor', 'Last Occupied Date', 'Gap Days', 'Revenue Loss (INR)', 'Status']
    .map(escapeCsvCell)
    .join(',');
  const csvRows = rows
    .map((r) =>
      [r.seatNo, r.shift, r.floor, r.lastOccupied, r.gapDays, INR_FIXED_TWO.format(r.revenueLoss / 100), r.status]
        .map(escapeCsvCell)
        .join(',')
    )
    .join('\r\n');

  const blob = new Blob([`\uFEFF${headers}\r\n${csvRows}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: `seat_gap_report_${new Date().toISOString().slice(0, 10)}.csv`,
    hidden: true,
  });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
