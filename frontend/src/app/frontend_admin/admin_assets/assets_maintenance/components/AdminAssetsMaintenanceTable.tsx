// RESPONSIBILITY: Paginated desktop table and mobile card stack for read-only maintenance tickets.
// FLOW: AdminAssetsMaintenancePage -> AdminAssetsMaintenanceTable

'use client';

import { ADMIN_ASSETS_MAINTENANCE_PAGE_SIZE_OPTIONS } from '@/app/frontend_admin/admin_assets/assets_maintenance/constants/admin_assets_maintenance.constants';
import type { AdminAssetMaintenanceLog } from '@/app/frontend_admin/admin_assets/assets_maintenance/types/AdminAssetsMaintenanceTypes';
import {
  formatMaintenanceDate,
  formatMinorCurrency,
} from '@/app/frontend_admin/admin_assets/assets_maintenance/utils/adminAssetsMaintenanceFormatters';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import { Building2, CalendarDays, Wrench } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface AdminAssetsMaintenanceTableProps {
  items: AdminAssetMaintenanceLog[];
  totalRows: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

const STATUS_BADGE: Record<string, string> = {
  PENDING: 'border-warning bg-warning-bg text-warning-text',
  OPEN: 'border-warning bg-warning-bg text-warning-text',
  IN_PROGRESS: 'border-info bg-info-bg text-info-text',
  COMPLETED: 'border-success bg-success-bg text-success-text',
};

const PRIORITY_BADGE: Record<string, string> = {
  ROUTINE: 'border-border bg-surface-highlight text-text-secondary',
  URGENT: 'border-warning bg-warning-bg text-warning-text',
  EMERGENCY: 'border-danger bg-danger-bg text-danger-text',
};

export function AdminAssetsMaintenanceTable({
  items,
  totalRows,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: AdminAssetsMaintenanceTableProps) {
  const t = useTranslations('ADMIN_ASSETS_MAINTENANCE');
  const locale = useLocale() === 'hi' ? 'hi-IN' : 'en-IN';

  if (items.length === 0) {
    return (
      <div
        role="status"
        data-testid="admin_assets_maintenance-empty-state"
        className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-card"
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface-highlight text-text-secondary">
          <Wrench size={20} aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-text-primary">{t('TABLE.EMPTY_TITLE')}</h2>
        <p className="mt-1 max-w-md text-sm text-text-secondary">{t('TABLE.EMPTY_DESC')}</p>
      </div>
    );
  }

  return (
    <div
      data-testid="admin_assets_maintenance-table-card"
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-card"
    >
      <div className="space-y-3 p-4 md:hidden" aria-label={t('TABLE.MOBILE_LIST_ARIA')}>
        {items.map((log) => (
          <article
            key={log.id}
            data-testid={`admin_assets_maintenance-mobile-card-${log.id}`}
            className="space-y-2.5 rounded-xl border border-border bg-surface-highlight p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-text-primary break-words">{displayValue(log.assetName)}</p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  <span className="font-mono font-semibold text-primary-text">{displayValue(log.assetCode)}</span>
                  {' · '}
                  {displayValue(log.branchName)}
                </p>
              </div>
              <span className="shrink-0 font-mono text-sm font-bold text-text-primary">
                {formatMinorCurrency(log.costMinor, log.currency, locale)}
              </span>
            </div>

            <p className="text-xs text-text-primary break-words">{log.issue}</p>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${STATUS_BADGE[log.status] ?? 'border-border bg-card text-text-secondary'}`}>
                {t(`STATUS.${log.status}`)}
              </span>
              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${PRIORITY_BADGE[log.priority] ?? 'border-border bg-card text-text-secondary'}`}>
                {t(`PRIORITY.${log.priority}`)}
              </span>
              <span className="inline-flex items-center rounded-md border border-border bg-card px-2 py-0.5 font-medium text-text-primary">
                {t(`TYPE.${log.maintenanceType}`)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs text-text-secondary">
              <span>{t('TABLE.REPORTED')}: {formatMaintenanceDate(log.reportedDate, locale)}</span>
              <span>{t('TABLE.VENDOR')}: <strong className="text-text-primary">{displayValue(log.vendorName)}</strong></span>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full border-collapse text-start text-xs" aria-label={t('TABLE.ARIA_LABEL')}>
          <thead>
            <tr className="border-b border-border bg-surface-highlight text-xs font-semibold uppercase tracking-wider text-text-secondary">
              <th scope="col" className="px-4 py-3.5 text-start whitespace-nowrap">{t('TABLE.ASSET')}</th>
              <th scope="col" className="px-4 py-3.5 text-start whitespace-nowrap">{t('TABLE.BRANCH')}</th>
              <th scope="col" className="px-4 py-3.5 text-start whitespace-nowrap">{t('TABLE.ISSUE')}</th>
              <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">{t('TABLE.TYPE')}</th>
              <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">{t('TABLE.PRIORITY')}</th>
              <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">{t('TABLE.STATUS')}</th>
              <th scope="col" className="px-4 py-3.5 text-start whitespace-nowrap">{t('TABLE.REPORTED')}</th>
              <th scope="col" className="px-4 py-3.5 text-start whitespace-nowrap">{t('TABLE.VENDOR')}</th>
              <th scope="col" className="px-4 py-3.5 text-end whitespace-nowrap">{t('TABLE.COST')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-text-primary">
            {items.map((log) => (
              <tr
                key={log.id}
                data-testid={`admin_assets_maintenance-row-${log.id}`}
                className="even:bg-surface-zebra hover:bg-surface-hover"
              >
                <td className="px-4 py-3.5 min-w-44">
                  <p className="text-sm font-bold text-text-primary">{displayValue(log.assetName)}</p>
                  <span className="mt-0.5 inline-block font-mono text-xs font-semibold text-primary-text">
                    {displayValue(log.assetCode)}
                  </span>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <Building2 size={14} className="shrink-0 text-success-text" aria-hidden="true" />
                    <span className="font-semibold text-text-primary">{displayValue(log.branchName)}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5 max-w-64">
                  <p className="line-clamp-2 text-xs text-text-primary" title={log.issue}>
                    {log.issue}
                  </p>
                </td>
                <td className="px-4 py-3.5 text-center whitespace-nowrap">
                  <span className="inline-flex items-center rounded-md border border-border bg-surface-highlight px-2 py-0.5 font-medium text-text-primary">
                    {t(`TYPE.${log.maintenanceType}`)}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-center whitespace-nowrap">
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold ${PRIORITY_BADGE[log.priority] ?? 'border-border bg-surface-highlight text-text-secondary'}`}>
                    {t(`PRIORITY.${log.priority}`)}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-center whitespace-nowrap">
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold ${STATUS_BADGE[log.status] ?? 'border-border bg-surface-highlight text-text-secondary'}`}>
                    {t(`STATUS.${log.status}`)}
                  </span>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <div className="inline-flex items-center gap-1 text-text-primary">
                    <CalendarDays size={13} className="shrink-0 text-text-secondary" aria-hidden="true" />
                    <span className="font-mono">{formatMaintenanceDate(log.reportedDate, locale)}</span>
                  </div>
                  {log.completedDate && (
                    <p className="mt-0.5 text-xs text-text-secondary">
                      {t('TABLE.COMPLETED')}: {formatMaintenanceDate(log.completedDate, locale)}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <p className="font-medium text-text-primary">{displayValue(log.vendorName)}</p>
                  {log.expensePaymentSource && (
                    <p className="mt-0.5 text-xs text-text-secondary">
                      {t(`EXPENSE_SOURCE.${log.expensePaymentSource}`)}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3.5 text-end whitespace-nowrap">
                  <span className="font-mono text-sm font-bold text-text-primary">
                    {formatMinorCurrency(log.costMinor, log.currency, locale)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-surface-highlight">
        <AdminTablePagination
          id="admin_assets_maintenance-page-size"
          page={page}
          pageSize={pageSize}
          totalRows={totalRows}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          pageSizeOptions={ADMIN_ASSETS_MAINTENANCE_PAGE_SIZE_OPTIONS}
          labels={{
            showing: t('PAGINATION.SHOWING'),
            of: t('PAGINATION.OF'),
            results: t('PAGINATION.RESULTS'),
            rowsPerPage: t('PAGINATION.ROWS_PER_PAGE'),
            previous: t('PAGINATION.PREVIOUS'),
            next: t('PAGINATION.NEXT'),
            page: t('PAGINATION.PAGE'),
          }}
        />
      </div>
    </div>
  );
}

export default AdminAssetsMaintenanceTable;
