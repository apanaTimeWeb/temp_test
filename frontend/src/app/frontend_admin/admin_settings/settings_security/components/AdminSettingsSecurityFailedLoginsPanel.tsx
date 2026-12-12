'use client';
// RESPONSIBILITY: AdminSecurityFailedLoginsPanel component owned by admin_security; responsibility folder: admin_security_failed_logins_panel.

import { ADMIN_SECURITY_FAILED_LOGIN_FIXTURES } from '@/app/frontend_admin/admin_settings/settings_security/config/admin_settings_security.demo_data';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { ArrowDown,ArrowUp,ArrowUpDown,Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo,useState } from 'react';

/** Renders demo-only failed-login samples as a semantic, horizontally scrollable table. */
export default function AdminSecurityFailedLoginsPanel() {
  const t = useTranslations('ADMIN_SECURITY');
  const isDemoMode = isFrontendDemoModeEnabled();
  type LoginSortField = 'timeKey' | 'account' | 'ip' | 'reasonKey';
  const [sortField, setSortField] = useState<LoginSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const toggleSort = (field: LoginSortField) => {
    setPage(0);
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

  const filteredLogins = useMemo(() => {
    const source = isDemoMode ? ADMIN_SECURITY_FAILED_LOGIN_FIXTURES : [];
    if (!searchQuery.trim()) return source;
    const q = searchQuery.toLowerCase().trim();
    return source.filter(
      (event) => event.account.toLowerCase().includes(q) || event.ip.toLowerCase().includes(q)
    );
  }, [isDemoMode, searchQuery]);

  const sortedLogins = useMemo(() => {
    if (!sortField) return filteredLogins;
    return [...filteredLogins].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filteredLogins, sortField, sortDirection]);

  const paginatedLogins = useMemo(
    () => sortedLogins.slice(page * pageSize, (page + 1) * pageSize),
    [sortedLogins, page, pageSize]
  );

  const renderSortableHeader = (field: LoginSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="p-3 whitespace-nowrap">
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-1 -mx-1"
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="text-primary font-bold shrink-0" size={14} aria-hidden="true" />
            ) : (
              <ArrowDown className="text-primary font-bold shrink-0" size={14} aria-hidden="true" />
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
          <h2 id="admin-security-failed-logins-title" className="text-section-title font-semibold text-text-primary">{t('FAILED_LOGINS_TITLE')}</h2>
          <p className="mt-1 text-sm text-text-secondary">{t('DEMO_DATA_NOTICE')}</p>
        </div>
        <div className="relative min-w-[220px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
          <input maxLength={100}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Search by account or IP..."
            className="w-full rounded-lg border border-border bg-card py-1.5 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-tertiary focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>
      <div className="mt-4 space-y-3 md:hidden">
        {paginatedLogins.length === 0 ? (
          <p className="py-4 text-center text-sm text-text-secondary">No failed logins found.</p>
        ) : (
          paginatedLogins.map((event) => (
            <article key={event.id} className="rounded-lg border border-border p-4">
              <dl className="grid grid-cols-1 gap-2 text-sm">
                <div><dt className="text-text-secondary">{t('COLUMN_TIME')}</dt><dd className="text-text-primary">{t(event.timeKey)}</dd></div>
                <div><dt className="text-text-secondary">{t('COLUMN_ACCOUNT')}</dt><dd className="break-words text-text-primary">{event.account}</dd></div>
                <div><dt className="text-text-secondary">{t('COLUMN_IP')}</dt><dd className="break-all text-text-primary">{event.ip}</dd></div>
                <div><dt className="text-text-secondary">{t('COLUMN_REASON')}</dt><dd><span className="admin-badge admin-badge-danger">{t(event.reasonKey)}</span></dd></div>
              </dl>
            </article>
          ))
        )}
      </div>
      <div className="w-full mt-4 hidden overflow-x-auto md:block">
        <table className="w-full min-w-155 text-left text-sm">
          <thead>
            <tr className="h-12 bg-muted/60 uppercase text-xs text-text-secondary font-semibold border-b border-border">
              {renderSortableHeader('timeKey', t('COLUMN_TIME'))}
              {renderSortableHeader('account', t('COLUMN_ACCOUNT'))}
              {renderSortableHeader('ip', t('COLUMN_IP'))}
              {renderSortableHeader('reasonKey', t('COLUMN_REASON'))}
            </tr>
          </thead>
          <tbody>
            {paginatedLogins.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-sm text-text-secondary">
                  No failed logins matching search query.
                </td>
              </tr>
            ) : (
              paginatedLogins.map((event) => (
                <tr key={event.id} className="h-12 border-b border-border text-text-primary motion-safe:transition-colors hover:bg-surface-hover even:bg-surface-zebra">
                  <td className="p-3 text-text-primary">{t(event.timeKey)}</td>
                  <td className="p-3 text-text-primary">{event.account}</td>
                  <td className="p-3 text-text-secondary">{event.ip}</td>
                  <td className="p-3"><span className="admin-badge admin-badge-danger">{t(event.reasonKey)}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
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
      </div>
    </section>
  );
}
