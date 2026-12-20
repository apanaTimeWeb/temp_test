'use client';
// RESPONSIBILITY: AdminAccountingSeatGapTableSection component owned by admin_accounting; responsibility folder: admin_accounting_components_tables.
import type { AdminAccountingSeatGapRow } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/types/AdminAccountsSeatGapReportTypes';
import { formatAdminAccountingCurrency } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportFormatCurrency';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { DataGrid, type DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { displayValue } from '@/lib/display_value';
import { useLocale, useTranslations } from 'next-intl';

export default function AdminAccountingSeatGapTableSection({ rows, columns, emptyMessage, title }: {
  rows: readonly AdminAccountingSeatGapRow[];
  columns: DataGridColumn<AdminAccountingSeatGapRow>[];
  emptyMessage: string;
  title: string;
}) {
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>('admin-accounting-admin-accounting-seat-gap-table-section-1-page', 0);
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.SEAT_GAP');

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
            {rows.map((row) => (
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
                      {displayValue(row.floor)} · {displayValue(row.shift)}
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
          </div>
          <div className="hidden md:block overflow-x-auto">
            <DataGrid
              rowData={[...rows]}
              columnDefs={columns}
              rowHeight={56}
              pagination
              pageSize={10}
              emptyMessage={emptyMessage}
              page={urlTablePage0}
              onPageChange={setUrlTablePage0}
            />
          </div>
        </>
      )}
    </section>
  );
}
