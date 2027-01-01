'use client';
// RESPONSIBILITY: Displays live failed login attempts from the backend with search, sorting, and pagination.
// DATA FLOW: AdminSettingsSecurityPage -> useAdminSecurityFailedLoginsQuery -> GET /api/v1/admin/settings/security/failed-logins.

import { useAdminSecurityFailedLoginsQuery } from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecurityPanels';
import { resolveAdminSettingsSecurityErrorMessage } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import { format } from 'date-fns';
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

type LoginSortField = 'occurredAt' | 'account' | 'ipAddress' | 'failureReason';

function formatAttemptDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? displayValue(value) : format(d, 'dd MMM yyyy, hh:mm a');
}

export default function AdminSecurityFailedLoginsPanel() {
  const t = useTranslations('ADMIN_SECURITY');
  const { failedLogins, isLoading, isError, error, reload } = useAdminSecurityFailedLoginsQuery();
  const [sortField, setSortField] = useAdminApplicationInfrastructureUrlQueryState<string>('failedSort', '', { validValues: ['', 'occurredAt', 'account', 'ipAddress', 'failureReason'] });
  const [sortDirection, setSortDirection] = useAdminApplicationInfrastructureUrlQueryState<'asc' | 'desc'>('failedDir', 'desc', { validValues: ['asc', 'desc'] });
  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('failedQ', '');
  const [page, setPage] = useAdminApplicationInfrastructureUrlQueryState<number>('failedPage', 0);
  const [pageSize, setPageSize] = useAdminApplicationInfrastructureUrlQueryState<number>('failedSize', 10);

  const toggleSort = (field: LoginSortField) => {
    setPage(0);
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredLogins = useMemo(() => {
    if (!searchQuery.trim()) return failedLogins;
    const q = searchQuery.toLowerCase().trim();
    return failedLogins.filter(
      (event) =>
        event.account.toLowerCase().includes(q) ||
        (event.ipAddress ?? '').toLowerCase().includes(q) ||
        (event.failureReason ?? '').toLowerCase().includes(q),
    );
  }, [failedLogins, searchQuery]);

  const sortedLogins = useMemo(() => {
    if (!sortField) return filteredLogins;
    return [...filteredLogins].sort((a, b) => {
      const aVal = String(a[sortField as LoginSortField] ?? '');
      const bVal = String(b[sortField as LoginSortField] ?? '');
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filteredLogins, sortField, sortDirection]);

  const paginatedLogins = useMemo(
    () => sortedLogins.slice(page * pageSize, (page + 1) * pageSize),
    [sortedLogins, page, pageSize],
  );

  const renderSortableHeader = (field: LoginSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="p-3 whitespace-nowrap">
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1"
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            ) : (
              <ArrowDown className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={14} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <section className="admin-card p-6" aria-labelledby="admin-security-failed-logins-title">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 id="admin-security-failed-logins-title" className="text-base font-semibold text-text-primary">
            {t('FAILED_LOGINS_TITLE')}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Authentication failures recorded for staff accounts in this library.
          </p>
        </div>
        <div className="relative min-w-56 max-w-sm">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input id="adm-settings-security-failed-logins-panel-search-query" name="adm-settings-security-failed-logins-panel-search-query"
            maxLength={100}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
            placeholder={t('FAILED_SEARCH_PLACEHOLDER')}
            className="min-h-11 w-full rounded-lg border border-border bg-card py-1.5 ps-9 pe-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring"
          />
        </div>
      </div>

      {isError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSettingsSecurityErrorMessage(error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('ERROR_LOAD_FAILED_LOGINS') })}</span>
          <button type="button" onClick={() => void reload()} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            {t('RETRY')}
          </button>
        </div>
      )}

      {isLoading && failedLogins.length === 0 ? (
        <div role="status" className="mt-4 p-6 text-center text-sm text-text-secondary">{t('FAILED_LOADING')}</div>
      ) : (
        <>
          <div className="mt-4 space-y-3 md:hidden">
            {paginatedLogins.length === 0 ? (
              <p className="py-4 text-center text-sm text-text-secondary">{t('FAILED_EMPTY')}</p>
            ) : (
              paginatedLogins.map((event) => (
                <article key={event.id} className="rounded-lg border border-border p-4">
                  <dl className="grid grid-cols-1 gap-2 text-sm">
                    <div><dt className="text-text-secondary">{t('COLUMN_TIME')}</dt><dd className="text-text-primary">{formatAttemptDate(event.occurredAt)}</dd></div>
                    <div><dt className="text-text-secondary">{t('COLUMN_ACCOUNT')}</dt><dd className="break-words text-text-primary">{displayValue(event.account)}</dd></div>
                    <div><dt className="text-text-secondary">{t('COLUMN_IP')}</dt><dd className="break-all text-text-primary">{displayValue(event.ipAddress)}</dd></div>
                    <div><dt className="text-text-secondary">{t('COLUMN_REASON')}</dt><dd><span className="admin-badge admin-badge-danger">{displayValue(event.failureReason, 'Invalid credentials')}</span></dd></div>
                  </dl>
                </article>
              ))
            )}
          </div>

          <div className="w-full mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[38.75rem] text-start text-sm">
              <thead>
                <tr className="h-12 bg-surface-highlight uppercase text-xs text-text-secondary font-semibold border-b border-border">
                  {renderSortableHeader('occurredAt', t('COLUMN_TIME'))}
                  {renderSortableHeader('account', t('COLUMN_ACCOUNT'))}
                  {renderSortableHeader('ipAddress', t('COLUMN_IP'))}
                  {renderSortableHeader('failureReason', t('COLUMN_REASON'))}
                </tr>
              </thead>
              <tbody>
                {paginatedLogins.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-sm text-text-secondary">
                      {t('FAILED_EMPTY_SEARCH')}
                    </td>
                  </tr>
                ) : (
                  paginatedLogins.map((event) => (
                    <tr key={event.id} className="h-12 border-b border-border text-text-primary motion-safe:transition-colors hover:bg-surface-hover even:bg-surface-zebra">
                      <td className="p-3 text-text-primary">{formatAttemptDate(event.occurredAt)}</td>
                      <td className="p-3 text-text-primary">{displayValue(event.account)}</td>
                      <td className="p-3 text-text-secondary font-mono text-xs">{displayValue(event.ipAddress)}</td>
                      <td className="p-3">
                        <span className="admin-badge admin-badge-danger">{displayValue(event.failureReason, 'Invalid credentials')}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {sortedLogins.length > 0 && (
            <AdminTablePagination
              page={page}
              pageSize={pageSize}
              totalCount={sortedLogins.length}
              onPageChange={setPage}
              onPageSizeChange={(newSize: number) => {
                setPageSize(newSize);
                setPage(0);
              }}
            />
          )}
        </>
      )}
    </section>
  );
}
