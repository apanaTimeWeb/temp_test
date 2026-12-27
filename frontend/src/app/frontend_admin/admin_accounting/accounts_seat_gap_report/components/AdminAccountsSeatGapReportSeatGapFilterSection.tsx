'use client';
// RESPONSIBILITY: AdminAccountingSeatGapFilterSection component owned by admin_accounting; responsibility folder: admin_accounting_components_forms.
import {
  ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS,
} from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/constants/admin_accounts_seat_gap_report.constants';
import { Download, Printer, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function AdminAccountingSeatGapFilterSection({
  shift, shiftOptions = [], status, search = '', onSearchChange, onFilterChange, onExport, canExport, exportBlockedLabel, labels,
}: {
  shift: string;
  shiftOptions?: string[];
  status: (typeof ADMIN_ACCOUNTING_SEAT_GAP_STATUS_FILTER_OPTIONS)[number];
  search?: string;
  onSearchChange?: (val: string) => void;
  onFilterChange: (key: 'shift' | 'status', value: string) => void;
  onExport: () => void;
  canExport: boolean;
  exportBlockedLabel: string;
  labels: { shift: string; status: string; allShifts: string; morning: string; afternoon: string; evening?: string; night: string; fullDay?: string; twentyFourHour: string; unassigned?: string; allStatus: string; vacant: string; maintenance: string; export: string };
}) {
  const t = useTranslations('ADMIN_ACCOUNTING.SEAT_GAP');
  const shiftLabelMap: Record<string, string> = {
    morning: labels.morning,
    afternoon: labels.afternoon,
    evening: labels.evening ?? t('EVENING'),
    night: labels.night,
    'full day': labels.fullDay ?? t('FULL_DAY'),
    '24-hour': labels.twentyFourHour,
    unassigned: labels.unassigned ?? t('UNASSIGNED'),
  };
  const resolveShiftLabel = (value: string) => {
    const key = value.trim().toLowerCase().replace(/\s+shift$/i, '');
    return shiftLabelMap[key] ?? value;
  };
  return (
    <section className="flex flex-wrap items-end gap-4" aria-label={t('FILTERS_ARIA')}>
      {onSearchChange && (
        <div className="relative flex-1 min-w-48 max-w-xs">
          <label className="mb-1.5 block text-sm font-medium text-text-primary" htmlFor="seat-gap-search">
            {t('SEARCH_LABEL')}
          </label>
          <div className="relative">
            <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input
              maxLength={120}
              id="seat-gap-search"
              data-testid="admin_accounting-seat-gap-search"
              type="text"
              placeholder={t('SEARCH_PLACEHOLDER')}
              className="min-h-11 w-full rounded-md border border-border bg-input ps-9 pe-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>
      )}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-text-primary" htmlFor="seat-gap-shift">{labels.shift}</label>
        <select
          id="seat-gap-shift"
          data-testid="admin_accounting-seat-gap-shift"
          className="min-h-11 w-40 rounded-md border border-border bg-input px-3 py-2 pe-8 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          value={shift}
          onChange={(event) => onFilterChange('shift', event.target.value)}
        >
          <option value="all">{labels.allShifts}</option>
          {shiftOptions.map((opt) => (
            <option key={opt} value={opt}>
              {resolveShiftLabel(opt)}
            </option>
          ))}
          {shift !== 'all' && !shiftOptions.includes(shift) && (
            <option value={shift}>{resolveShiftLabel(shift)}</option>
          )}
        </select>
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-text-primary" htmlFor="seat-gap-status">{labels.status}</label>
        <select
          id="seat-gap-status"
          data-testid="admin_accounting-seat-gap-status"
          className="min-h-11 w-40 rounded-md border border-border bg-input px-3 py-2 pe-8 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          value={status}
          onChange={(event) => onFilterChange('status', event.target.value)}
        >
          <option value="all">{labels.allStatus}</option>
          <option value="vacant">{labels.vacant}</option>
          <option value="maintenance">{labels.maintenance}</option>
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2 ms-auto">
        <button
          type="button"
          data-testid="admin_accounting-seat-gap-export"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border-focus bg-primary-subtle px-4 py-2 text-xs font-bold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-opacity cursor-pointer"
          disabled={!canExport}
          title={!canExport ? exportBlockedLabel : undefined}
          onClick={onExport}
        >
          <Download size={14} className="text-primary-text" aria-hidden="true" />
          <span>{labels.export}</span>
        </button>
        <button
          type="button"
          data-testid="admin_accounting-seat-gap-print"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          onClick={() => { if (typeof window !== 'undefined') window.print(); }}
        >
          <Printer size={14} aria-hidden="true" />
          <span>{typeof t.has === 'function' && t.has('PRINT_REPORT') ? t('PRINT_REPORT') : 'Print'}</span>
        </button>
      </div>
    </section>
  );
}
