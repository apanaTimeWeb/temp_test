'use client';
// RESPONSIBILITY: Renders live staff activity logs and routes session/history tabs to dedicated components.

import { AdminStaffDirectoryAuditHistoryView } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryAuditHistoryView';
import { AdminStaffDirectoryAuditSessionsView } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryAuditSessionsView';
import { useAdminStaffActivity } from '@/app/frontend_admin/admin_staff/staff_directory/hooks/useAdminStaffDirectoryAudit';
import type { AdminStaffDirectoryAuditSectionProps } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { formatAdminStaffTimestamp } from '@/app/frontend_admin/admin_staff/staff_directory/utils/AdminStaffDirectoryDisplayUtils';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

function toLocalIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dt = new Date(trimmed);
  if (Number.isNaN(dt.getTime())) return null;
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export default function AdminStaffDirectoryAuditSection({ tab, staffId }: AdminStaffDirectoryAuditSectionProps) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const { activity, isLoading, isError, refetch } = useAdminStaffActivity(staffId);
  const [activitySearchQuery, setActivitySearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [activityPage, setActivityPage] = useState(0);
  const [activityPageSize, setActivityPageSize] = useState(10);

  const filteredActivity = useMemo(() => {
    const q = activitySearchQuery.toLowerCase().trim();
    return activity.filter((a) => {
      if (q && !(a.actorName.toLowerCase().includes(q) || a.operation.toLowerCase().includes(q) || (a.detail ?? '').toLowerCase().includes(q))) return false;
      if (dateFrom || dateTo) {
        const d = toLocalIsoDate(a.occurredAt);
        if (!d) return false;
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
      }
      return true;
    });
  }, [activity, activitySearchQuery, dateFrom, dateTo]);

  const paginatedActivity = useMemo(
    () => filteredActivity.slice(activityPage * activityPageSize, (activityPage + 1) * activityPageSize),
    [filteredActivity, activityPage, activityPageSize],
  );

  if (tab === 'sessions') {
    return <AdminStaffDirectoryAuditSessionsView staffId={staffId} />;
  }

  if (tab === 'history') {
    return <AdminStaffDirectoryAuditHistoryView staffId={staffId} />;
  }

  return (
    <section className="admin-card">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-4 border-b border-border">
        <h2 className="text-lg font-semibold text-text-primary">{t('ACTIVITY_TITLE')}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1 sm:flex-initial max-w-sm">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input id="adm-staff-directory-audit-section-activity-search-query" name="adm-staff-directory-audit-section-activity-search-query"
              maxLength={100}
              type="text"
              value={activitySearchQuery}
              onChange={(e) => {
                setActivitySearchQuery(e.target.value);
                setActivityPage(0);
              }}
              placeholder={t('SEARCH_ACTIVITY_PLACEHOLDER')}
              aria-label={t('SEARCH_ACTIVITY_PLACEHOLDER')}
              className="min-h-11 w-full rounded-lg border border-border bg-card py-2 ps-9 pe-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus:ring-1 focus:ring-focus-ring"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>From</span>
            <input id="adm-staff-directory-audit-section-date-from" name="adm-staff-directory-audit-section-date-from" type="date" data-testid="admin_staff_directory-activity-date-from" aria-label="Filter activity date from" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setActivityPage(0); }} className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>To</span>
            <input id="adm-staff-directory-audit-section-date-to" name="adm-staff-directory-audit-section-date-to" type="date" data-testid="admin_staff_directory-activity-date-to" aria-label="Filter activity date to" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setActivityPage(0); }} className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
          </label>
          {(dateFrom || dateTo) && (
            <button type="button" data-testid="admin_staff_directory-activity-clear-dates" onClick={() => { setDateFrom(''); setDateTo(''); setActivityPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
              Clear Dates
            </button>
          )}
        </div>
      </div>

      {isError && (
        <div role="alert" className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-danger-bg p-3 text-sm text-danger-text">
          <span>{t('ERR_ACTIVITY')}</span>
          <button type="button" onClick={() => { void refetch(); }} className="admin-btn-outline min-h-11">
            {t('RETRY_LOAD')}
          </button>
        </div>
      )}

      <div className="divide-y divide-border">
        {isLoading && paginatedActivity.length === 0 ? (
          <p className="p-6 text-center text-sm text-text-secondary">{t('LOADING_ACTIVITY')}</p>
        ) : paginatedActivity.length === 0 ? (
          <p className="p-6 text-center text-sm text-text-secondary">{t('EMPTY_ACTIVITY')}</p>
        ) : (
          paginatedActivity.map((item) => (
            <article key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 hover:bg-surface-hover motion-safe:transition-colors gap-2">
              <div>
                <p className="font-medium text-text-primary">{item.actorName}</p>
                <p className="text-sm text-text-secondary">{item.detail || item.operation} ({item.outcome})</p>
              </div>
              <time className="text-xs text-text-secondary shrink-0">{formatAdminStaffTimestamp(item.occurredAt)}</time>
            </article>
          ))
        )}
      </div>

      {filteredActivity.length > 0 && (
        <AdminTablePagination
          page={activityPage}
          pageSize={activityPageSize}
          totalCount={filteredActivity.length}
          onPageChange={setActivityPage}
          onPageSizeChange={(newSize: number) => {
            setActivityPageSize(newSize);
            setActivityPage(0);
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
