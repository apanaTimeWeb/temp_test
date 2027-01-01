'use client';
// RESPONSIBILITY: Renders staff/manager authentication login history from live backend audit records.

import { useAdminStaffLoginHistory } from '@/app/frontend_admin/admin_staff/staff_directory/hooks/useAdminStaffDirectoryAudit';
import { formatAdminStaffTimestamp } from '@/app/frontend_admin/admin_staff/staff_directory/utils/AdminStaffDirectoryDisplayUtils';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

type HistorySortField = 'managerName' | 'occurredAt' | 'status' | 'device';

interface AdminStaffDirectoryAuditHistoryViewProps {
  readonly staffId?: string;
}

function toLocalIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dt = new Date(trimmed);
  if (Number.isNaN(dt.getTime())) return null;
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function AdminStaffDirectoryAuditHistoryView({ staffId }: AdminStaffDirectoryAuditHistoryViewProps = {}) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const { history, isLoading, isError, refetch } = useAdminStaffLoginHistory(staffId);
  const [historySortField, setHistorySortField] = useState<HistorySortField | null>(null);
  const [historySortDirection, setHistorySortDirection] = useState<'asc' | 'desc'>('asc');
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [historyPage, setHistoryPage] = useState(0);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  const toggleHistorySort = (field: HistorySortField) => {
    setHistoryPage(0);
    if (historySortField === field) setHistorySortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else {
      setHistorySortField(field);
      setHistorySortDirection('asc');
    }
  };

  const filteredHistory = useMemo(() => {
    const q = historySearchQuery.toLowerCase().trim();
    return history.filter((h) => {
      if (q && !(h.managerName.toLowerCase().includes(q) || h.device.toLowerCase().includes(q) || h.ipAddress.toLowerCase().includes(q) || h.status.toLowerCase().includes(q))) return false;
      if (dateFrom || dateTo) {
        const d = toLocalIsoDate(h.occurredAt);
        if (!d) return false;
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
      }
      return true;
    });
  }, [history, historySearchQuery, dateFrom, dateTo]);

  const sortedHistory = useMemo(() => {
    if (!historySortField) return filteredHistory;
    return [...filteredHistory].sort((a, b) => {
      const cmp = a[historySortField].localeCompare(b[historySortField], undefined, { numeric: true, sensitivity: 'base' });
      return historySortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filteredHistory, historySortField, historySortDirection]);

  const paginatedHistory = useMemo(
    () => sortedHistory.slice(historyPage * historyPageSize, (historyPage + 1) * historyPageSize),
    [sortedHistory, historyPage, historyPageSize],
  );

  const renderSortableHeader = (label: string, active: boolean, direction: 'asc' | 'desc', onToggle: () => void) => (
    <th scope="col" aria-sort={active ? (direction === 'asc' ? 'ascending' : 'descending') : undefined} className="p-3 whitespace-nowrap">
      <button
        type="button"
        onClick={onToggle}
        className="group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1"
        aria-label={`${label}, sort ${active ? (direction === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
      >
        <span>{label}</span>
        {active ? (
          direction === 'asc' ? (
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

  return (
    <section className="admin-card">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-4 border-b border-border">
        <h2 className="text-lg font-semibold text-text-primary">{t('HISTORY_TITLE')}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1 sm:flex-initial max-w-sm">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input id="adm-staff-directory-audit-history-view-history-search-query" name="adm-staff-directory-audit-history-view-history-search-query"
              maxLength={100}
              type="text"
              value={historySearchQuery}
              onChange={(e) => {
                setHistorySearchQuery(e.target.value);
                setHistoryPage(0);
              }}
              placeholder={t('SEARCH_HISTORY_PLACEHOLDER')}
              aria-label={t('SEARCH_HISTORY_PLACEHOLDER')}
              className="min-h-11 w-full rounded-lg border border-border bg-card py-2 ps-9 pe-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus:ring-1 focus:ring-focus-ring"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>From</span>
            <input id="adm-staff-directory-audit-history-view-date-from" name="adm-staff-directory-audit-history-view-date-from" type="date" data-testid="admin_staff_directory-history-date-from" aria-label="Filter login history date from" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setHistoryPage(0); }} className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>To</span>
            <input id="adm-staff-directory-audit-history-view-date-to" name="adm-staff-directory-audit-history-view-date-to" type="date" data-testid="admin_staff_directory-history-date-to" aria-label="Filter login history date to" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setHistoryPage(0); }} className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
          </label>
          {(dateFrom || dateTo) && (
            <button type="button" data-testid="admin_staff_directory-history-clear-dates" onClick={() => { setDateFrom(''); setDateTo(''); setHistoryPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
              Clear Dates
            </button>
          )}
        </div>
      </div>

      {isError && (
        <div role="alert" className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-danger-bg p-3 text-sm text-danger-text">
          <span>{t('ERR_HISTORY')}</span>
          <button type="button" onClick={() => { void refetch(); }} className="admin-btn-outline min-h-11">
            {t('RETRY_LOAD')}
          </button>
        </div>
      )}

      <div className="space-y-3 p-3 md:hidden">
        {isLoading && paginatedHistory.length === 0 ? (
          <p className="p-4 text-center text-sm text-text-secondary">{t('LOADING_HISTORY')}</p>
        ) : paginatedHistory.length === 0 ? (
          <p className="p-4 text-center text-sm text-text-secondary">{t('EMPTY_HISTORY')}</p>
        ) : (
          paginatedHistory.map((entry) => {
            const isSuccess = entry.status.toUpperCase() === 'SUCCESS';
            return (
              <article key={`m-${entry.id}`} className="rounded-lg border border-border bg-surface-highlight p-3.5 space-y-2 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-text-primary">{entry.managerName}</span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${isSuccess ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>
                    {isSuccess ? t('STATUS_SUCCESS') : (entry.failureReason ?? t('STATUS_FAILED'))}
                  </span>
                </div>
                <div className="text-xs text-text-secondary">{formatAdminStaffTimestamp(entry.occurredAt)}</div>
                <div className="text-xs text-text-secondary break-words">{entry.device} · {entry.ipAddress}</div>
              </article>
            );
          })
        )}
      </div>

      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full text-start text-sm">
          <thead>
            <tr className="h-12 bg-surface uppercase text-xs text-text-secondary font-semibold border-b border-border">
              {renderSortableHeader(t('HISTORY_COLUMN_MANAGER'), historySortField === 'managerName', historySortDirection, () => toggleHistorySort('managerName'))}
              {renderSortableHeader(t('HISTORY_COLUMN_DATETIME'), historySortField === 'occurredAt', historySortDirection, () => toggleHistorySort('occurredAt'))}
              {renderSortableHeader(t('HISTORY_COLUMN_STATUS'), historySortField === 'status', historySortDirection, () => toggleHistorySort('status'))}
              {renderSortableHeader(t('SESSION_COLUMN_DEVICE'), historySortField === 'device', historySortDirection, () => toggleHistorySort('device'))}
            </tr>
          </thead>
          <tbody>
            {isLoading && paginatedHistory.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-sm text-text-secondary">
                  {t('LOADING_HISTORY')}
                </td>
              </tr>
            ) : paginatedHistory.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-sm text-text-secondary">
                  {t('EMPTY_HISTORY')}
                </td>
              </tr>
            ) : (
              paginatedHistory.map((entry) => {
                const isSuccess = entry.status.toUpperCase() === 'SUCCESS';
                return (
                  <tr key={entry.id} className="h-12 border-b border-border text-text-primary motion-safe:transition-colors hover:bg-surface-hover even:bg-surface-zebra">
                    <th scope="row" className="p-3 font-medium text-text-primary">{entry.managerName}</th>
                    <td className="p-3">{formatAdminStaffTimestamp(entry.occurredAt)}</td>
                    <td className="p-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isSuccess ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>
                        {isSuccess ? t('STATUS_SUCCESS') : (entry.failureReason ?? t('STATUS_FAILED'))}
                      </span>
                    </td>
                    <td className="p-3 text-xs text-text-secondary">{entry.device} · {entry.ipAddress}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {sortedHistory.length > 0 && (
        <AdminTablePagination
          page={historyPage}
          pageSize={historyPageSize}
          totalCount={sortedHistory.length}
          onPageChange={setHistoryPage}
          onPageSizeChange={(newSize: number) => {
            setHistoryPageSize(newSize);
            setHistoryPage(0);
          }}
          labels={{
            showing: t('PAGINATION_SHOWING'),
            of: t('PAGINATION_OF'),
            results: t('PAGINATION_RESULTS'),
            rowsPerPage: t('PAGINATION_ROWS_PER_PAGE'),
            previous: t('PREVIOUS'),
            next: t('NEXT'),
            page: t('PAGINATION_PAGE'),
          }}
        />
      )}
    </section>
  );
}

export default AdminStaffDirectoryAuditHistoryView;
