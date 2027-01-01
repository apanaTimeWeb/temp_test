'use client';
// RESPONSIBILITY: Renders active staff/manager login sessions and revokes selected sessions via live API.

import { useAdminStaffSessions } from '@/app/frontend_admin/admin_staff/staff_directory/hooks/useAdminStaffDirectoryAudit';
import type { AdminStaffSessionRecord } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { formatAdminStaffTimestamp } from '@/app/frontend_admin/admin_staff/staff_directory/utils/AdminStaffDirectoryDisplayUtils';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

type SessionSortField = 'managerName' | 'operatingSystem' | 'ipAddress' | 'lastSeenAt';

interface AdminStaffDirectoryAuditSessionsViewProps {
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

export function AdminStaffDirectoryAuditSessionsView({ staffId }: AdminStaffDirectoryAuditSessionsViewProps = {}) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const { sessions, isLoading, isError, refetch, revokeSession, isRevoking } = useAdminStaffSessions(staffId);
  const [sessionSortField, setSessionSortField] = useState<SessionSortField | null>(null);
  const [sessionSortDirection, setSessionSortDirection] = useState<'asc' | 'desc'>('asc');
  const [sessionSearchQuery, setSessionSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sessionsPage, setSessionsPage] = useState(0);
  const [sessionsPageSize, setSessionsPageSize] = useState(10);
  const [pendingRevoke, setPendingRevoke] = useState<AdminStaffSessionRecord | null>(null);

  const toggleSessionSort = (field: SessionSortField) => {
    setSessionsPage(0);
    if (sessionSortField === field) {
      setSessionSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSessionSortField(field);
      setSessionSortDirection('asc');
    }
  };

  const filteredSessions = useMemo(() => {
    const q = sessionSearchQuery.toLowerCase().trim();
    return sessions.filter((s) => {
      if (q && !(s.managerName.toLowerCase().includes(q) || s.operatingSystem.toLowerCase().includes(q) || s.ipAddress.toLowerCase().includes(q))) return false;
      if (dateFrom || dateTo) {
        const d = toLocalIsoDate(s.lastSeenAt);
        if (!d) return false;
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
      }
      return true;
    });
  }, [sessions, sessionSearchQuery, dateFrom, dateTo]);

  const sortedSessions = useMemo(() => {
    if (!sessionSortField) return filteredSessions;
    return [...filteredSessions].sort((a, b) => {
      const cmp = a[sessionSortField].localeCompare(b[sessionSortField], undefined, { numeric: true, sensitivity: 'base' });
      return sessionSortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filteredSessions, sessionSortField, sessionSortDirection]);

  const paginatedSessions = useMemo(
    () => sortedSessions.slice(sessionsPage * sessionsPageSize, (sessionsPage + 1) * sessionsPageSize),
    [sortedSessions, sessionsPage, sessionsPageSize],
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
        <h2 className="text-lg font-semibold text-text-primary">{t('SESSION_TITLE')}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1 sm:flex-initial max-w-sm">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input id="adm-staff-directory-audit-sessions-view-session-search-query" name="adm-staff-directory-audit-sessions-view-session-search-query"
              maxLength={100}
              type="text"
              value={sessionSearchQuery}
              onChange={(e) => {
                setSessionSearchQuery(e.target.value);
                setSessionsPage(0);
              }}
              placeholder={t('SEARCH_SESSIONS_PLACEHOLDER')}
              aria-label={t('SEARCH_SESSIONS_PLACEHOLDER')}
              className="min-h-11 w-full rounded-lg border border-border bg-card py-2 ps-9 pe-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus:ring-1 focus:ring-focus-ring"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>From</span>
            <input id="adm-staff-directory-audit-sessions-view-date-from" name="adm-staff-directory-audit-sessions-view-date-from" type="date" data-testid="admin_staff_directory-sessions-date-from" aria-label="Filter session date from" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setSessionsPage(0); }} className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>To</span>
            <input id="adm-staff-directory-audit-sessions-view-date-to" name="adm-staff-directory-audit-sessions-view-date-to" type="date" data-testid="admin_staff_directory-sessions-date-to" aria-label="Filter session date to" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setSessionsPage(0); }} className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
          </label>
          {(dateFrom || dateTo) && (
            <button type="button" data-testid="admin_staff_directory-sessions-clear-dates" onClick={() => { setDateFrom(''); setDateTo(''); setSessionsPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
              Clear Dates
            </button>
          )}
        </div>
      </div>

      {isError && (
        <div role="alert" className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger bg-danger-bg p-3 text-sm text-danger-text">
          <span>{t('ERR_SESSIONS')}</span>
          <button type="button" onClick={() => { void refetch(); }} className="admin-btn-outline min-h-11">
            {t('RETRY_LOAD')}
          </button>
        </div>
      )}

      <div className="space-y-3 p-3 md:hidden">
        {isLoading && paginatedSessions.length === 0 ? (
          <p className="p-4 text-center text-sm text-text-secondary">{t('LOADING_SESSIONS')}</p>
        ) : paginatedSessions.length === 0 ? (
          <p className="p-4 text-center text-sm text-text-secondary">{t('EMPTY_SESSIONS')}</p>
        ) : (
          paginatedSessions.map((session) => (
            <article key={`m-${session.id}`} className="rounded-lg border border-border bg-surface-highlight p-3.5 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-text-primary">{session.managerName}</div>
                  <div className="text-xs text-text-secondary">{session.operatingSystem}</div>
                </div>
                <span className="font-mono text-xs text-text-secondary">{session.ipAddress}</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
                <span className="text-xs text-text-secondary">{formatAdminStaffTimestamp(session.lastSeenAt)}</span>
                <button
                  type="button"
                  disabled={isRevoking}
                  onClick={() => setPendingRevoke(session)}
                  className="min-h-11 rounded-md border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50"
                >
                  {t('SESSION_REVOKE')}
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full text-start text-sm">
          <thead>
            <tr className="h-12 bg-surface uppercase text-xs text-text-secondary font-semibold border-b border-border">
              {renderSortableHeader(t('SESSION_COLUMN_MANAGER'), sessionSortField === 'managerName', sessionSortDirection, () => toggleSessionSort('managerName'))}
              {renderSortableHeader(t('SESSION_COLUMN_DEVICE'), sessionSortField === 'operatingSystem', sessionSortDirection, () => toggleSessionSort('operatingSystem'))}
              {renderSortableHeader(t('SESSION_COLUMN_IP'), sessionSortField === 'ipAddress', sessionSortDirection, () => toggleSessionSort('ipAddress'))}
              {renderSortableHeader(t('SESSION_COLUMN_LAST_ACTIVE'), sessionSortField === 'lastSeenAt', sessionSortDirection, () => toggleSessionSort('lastSeenAt'))}
              <th scope="col" className="p-3 text-end">{t('SESSION_COLUMN_ACTION')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && paginatedSessions.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-sm text-text-secondary">
                  {t('LOADING_SESSIONS')}
                </td>
              </tr>
            ) : paginatedSessions.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-sm text-text-secondary">
                  {t('EMPTY_SESSIONS')}
                </td>
              </tr>
            ) : (
              paginatedSessions.map((session) => (
                <tr key={session.id} className="h-12 border-b border-border text-text-primary motion-safe:transition-colors hover:bg-surface-hover even:bg-surface-zebra">
                  <th scope="row" className="p-3 font-medium text-text-primary">{session.managerName}</th>
                  <td className="p-3">{session.operatingSystem}</td>
                  <td className="p-3 font-mono text-xs">{session.ipAddress}</td>
                  <td className="p-3">{formatAdminStaffTimestamp(session.lastSeenAt)}</td>
                  <td className="p-3 text-end">
                    <button
                      type="button"
                      disabled={isRevoking}
                      onClick={() => setPendingRevoke(session)}
                      className="min-h-11 rounded-md border border-danger bg-danger-bg px-3 py-1.5 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50"
                    >
                      {t('SESSION_REVOKE')}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {sortedSessions.length > 0 && (
        <AdminTablePagination
          page={sessionsPage}
          pageSize={sessionsPageSize}
          totalCount={sortedSessions.length}
          onPageChange={setSessionsPage}
          onPageSizeChange={(newSize: number) => {
            setSessionsPageSize(newSize);
            setSessionsPage(0);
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

      <Dialog open={Boolean(pendingRevoke)} onOpenChange={(open) => { if (!open) setPendingRevoke(null); }}>
        <DialogContent className="space-y-4">
          <DialogTitle>{t('REVOKE_SESSION_TITLE')}</DialogTitle>
          <DialogDescription>
            {pendingRevoke ? t('REVOKE_SESSION_DESC', { name: pendingRevoke.managerName, os: pendingRevoke.operatingSystem }) : ''}
          </DialogDescription>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setPendingRevoke(null)}
              className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary"
            >
              {t('REVOKE_CANCEL')}
            </button>
            <button
              type="button"
              disabled={isRevoking}
              onClick={async () => {
                if (!pendingRevoke) return;
                try {
                  await revokeSession(pendingRevoke.id);
                  setPendingRevoke(null);
                } catch {
                  // Hook surfaces localized error toast; prevent unhandled rejection.
                }
              }}
              className="min-h-11 rounded-md bg-danger px-4 py-2 text-sm font-semibold text-on-danger disabled:opacity-50"
            >
              {isRevoking ? t('REVOKING') : t('SESSION_REVOKE')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export default AdminStaffDirectoryAuditSessionsView;
