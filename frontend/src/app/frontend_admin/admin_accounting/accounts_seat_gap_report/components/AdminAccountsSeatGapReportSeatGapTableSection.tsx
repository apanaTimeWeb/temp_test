'use client';
// RESPONSIBILITY: AdminAccountingSeatGapTableSection component owned by admin_accounting; responsibility folder: admin_accounting_components_tables.
import type { AdminAccountingSeatGapRow } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/types/AdminAccountsSeatGapReportTypes';
import { formatAdminAccountingCurrency } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportFormatCurrency';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { DataGrid, type DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { displayValue } from '@/lib/display_value';
import { useLocale, useTranslations } from 'next-intl';

const SEAT_GAP_SHIFT_LABEL_KEYS: Record<string, string> = {
  morning: 'MORNING',
  afternoon: 'AFTERNOON',
  evening: 'EVENING',
  night: 'NIGHT',
  'full day': 'FULL_DAY',
  '24-hour': 'TWENTY_FOUR_HOUR',
  unassigned: 'UNASSIGNED',
};

export default function AdminAccountingSeatGapTableSection({ rows, columns, emptyMessage, title, page: controlledPage, onPageChange: controlledOnPageChange }: {
  rows: readonly AdminAccountingSeatGapRow[];
  columns: DataGridColumn<AdminAccountingSeatGapRow>[];
  emptyMessage: string;
  title: string;
  page?: number;
  onPageChange?: (page: number) => void;
}) {
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>('page', 0);
  const activePage = controlledPage ?? urlTablePage0;
  const setActivePage = controlledOnPageChange ?? setUrlTablePage0;
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.SEAT_GAP');
  const gridLocale = locale.toLowerCase().startsWith('hi') ? 'hi' : 'en';
  const formatShiftLabel = (shift: string | undefined) => {
    if (!shift?.trim()) return displayValue(shift);
    const key = SEAT_GAP_SHIFT_LABEL_KEYS[shift.trim().toLowerCase().replace(/\s+shift$/i, '')];
    return key ? t(key) : shift;
  };
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(Math.max(0, Number(activePage) || 0), totalPages - 1);
  const mobileRows = rows.slice(safePage * pageSize, (safePage + 1) * pageSize);

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-card p-4" aria-label={title}>
      {rows.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card p-6 text-center py-12">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-subtle text-primary-text" aria-hidden="true">🪑</div>
          <p className="text-base font-semibold text-text-primary">{emptyMessage}</p>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden" aria-label={t('MOBILE_CARD_LIST_ARIA')}>
            {mobileRows.map((row) => (
              <article
                key={row.seatId ?? `${row.branch ?? 'all'}-${row.seatNo}-${row.shift}-${row.floor}`}
                className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-text-primary">
                      {t('SEAT_NO')}: {displayValue(row.seatNo)}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {displayValue(row.branch)} · {displayValue(row.floor)} · {formatShiftLabel(row.shift)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex min-h-6 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      row.status === 'vacant'
                        ? 'bg-warning-bg text-warning-text border-warning'
                        : 'bg-danger-bg text-danger-text border-danger'
                    }`}
                  >
                    {row.status === 'vacant' ? t('VACANT') : t('MAINTENANCE')}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-border pt-2 text-xs">
                  <div>
                    <span className="text-text-secondary block">{t('LAST_OCCUPIED')}</span>
                    <span className="font-medium text-text-primary">{displayValue(row.lastOccupied)}</span>
                  </div>
                  <div>
                    <span className="text-text-secondary block">{t('GAP_DAYS')}</span>
                    <span className="font-medium text-text-primary">{row.gapDays}d</span>
                  </div>
                  <div className="text-right">
                    <span className="text-text-secondary block">{t('REVENUE_LOSS')}</span>
                    <span className="font-mono font-bold text-danger-text">
                      {formatAdminAccountingCurrency(row.revenueLoss, locale, row.currency ?? 'INR')}
                    </span>
                  </div>
                </div>
              </article>
            ))}
            {totalPages > 1 && (
              <nav aria-label={title} className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  data-testid="admin_accounting-seat-gap-mobile-prev"
                  disabled={safePage === 0}
                  onClick={() => setActivePage(Math.max(0, safePage - 1))}
                  className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {t('PAGINATION_PREV')}
                </button>
                <span className="text-xs font-medium text-text-secondary tabular-nums">
                  {t('PAGINATION_PAGE_OF', { page: safePage + 1, total: totalPages })}
                </span>
                <button
                  type="button"
                  data-testid="admin_accounting-seat-gap-mobile-next"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setActivePage(Math.min(totalPages - 1, safePage + 1))}
                  className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {t('PAGINATION_NEXT')}
                </button>
              </nav>
            )}
          </div>
          <div className="hidden md:block">
            <DataGrid
              key={locale}
              locale={gridLocale}
              rowData={[...rows]}
              columnDefs={columns}
              getRowId={(row) => row.seatId ?? `${row.branch ?? 'all'}-${row.seatNo}-${row.shift}-${row.floor}`}
              rowHeight={56}
              pagination
              pageSize={pageSize}
              emptyMessage={emptyMessage}
              page={safePage}
              onPageChange={setActivePage}
            />
          </div>
        </>
      )}
    </section>
  );
}
