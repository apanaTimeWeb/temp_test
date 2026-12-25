'use client';
// RESPONSIBILITY: Displays real authentication history for the signed-in admin user.

import { useAdminSettingsProfileHistory } from '@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileData';
import { resolveAdminSettingsProfileErrorMessage } from '@/app/frontend_admin/admin_settings/settings_profile/utils/resolveAdminSettingsProfileErrorMessage';
import { displayValue } from '@/lib/display_value';
import { format } from 'date-fns';
import { ArrowDown, ArrowUp, ArrowUpDown, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

type HistorySortField = 'occurredAt' | 'ipAddress' | 'device' | 'status';

function formatHistoryDate(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? displayValue(value) : format(d, 'dd MMM yyyy, hh:mm a');
}

export function AdminSettingsProfileHistoryPanel() {
  const t = useTranslations('ADMIN_PROFILE');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const { history: historyRows, isLoading, isError, error, reload } = useAdminSettingsProfileHistory(true);
  const [sortField, setSortField] = useState<HistorySortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const toggleSort = (field: HistorySortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedHistory = useMemo(() => {
    if (!sortField) return historyRows;
    return [...historyRows].sort((a, b) => {
      const aVal = String(a[sortField] ?? '');
      const bVal = String(b[sortField] ?? '');
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [historyRows, sortField, sortDirection]);

  const renderSortableHeader = (field: HistorySortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className="p-3 whitespace-nowrap text-left"
      >
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className="group inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded px-1 -mx-1"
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
    <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8" aria-labelledby="admin-profile-history-title">
      <div className="border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text shadow-card">
            <Clock size={20} aria-hidden="true" />
          </div>
          <div>
            <h2 id="admin-profile-history-title" className="text-lg font-bold tracking-tight text-text-primary sm:text-xl">
              {t('HISTORY_TITLE')}
            </h2>
            <p className="mt-0.5 text-xs text-text-secondary sm:text-sm">
              {tOr('HISTORY_SUBTITLE_LIVE', 'Verified sign-in audit activity recorded for your account.')}
            </p>
          </div>
        </div>
      </div>

      {isError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSettingsProfileErrorMessage(error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('ERROR_LOAD_HISTORY') })}</span>
          <button type="button" onClick={() => void reload()} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            {t('ROUTE_TRY_AGAIN')}
          </button>
        </div>
      )}

      {isLoading && historyRows.length === 0 ? (
        <div role="status" className="mt-6 p-8 text-center text-sm text-text-secondary">{tOr('HISTORY_LOADING', 'Loading login history...')}</div>
      ) : sortedHistory.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-secondary">
          {tOr('HISTORY_EMPTY', 'No login activity recorded yet.')}
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-3 md:hidden" aria-label={t('HISTORY_TITLE')}>
            {sortedHistory.map((entry) => (
              <article key={`mobile-${entry.id}`} className="rounded-xl border border-border bg-surface-highlight p-4 text-sm shadow-card space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                  <span className="font-semibold text-text-primary">{formatHistoryDate(entry.occurredAt)}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold border ${entry.status === 'SUCCESS' ? 'bg-success-bg text-success-text border-success' : 'bg-danger-bg text-danger-text border-danger'}`}>
                    {t(entry.status === 'SUCCESS' ? 'STATUS_SUCCESS' : 'STATUS_FAILED')}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-text-secondary">{t('HISTORY_IP')}</dt>
                    <dd className="font-mono text-text-primary mt-0.5">{displayValue(entry.ipAddress)}</dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">{t('HISTORY_DEVICE')}</dt>
                    <dd className="text-text-primary mt-0.5">
                      {displayValue(entry.device)}{entry.browser ? ` / ${entry.browser}` : ''}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>

          <div className="mt-5 hidden overflow-hidden rounded-xl border border-border md:block">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="h-12 bg-surface-highlight uppercase text-xs text-text-secondary font-semibold border-b border-border">
                    {renderSortableHeader('occurredAt', t('HISTORY_DATE'))}
                    {renderSortableHeader('ipAddress', t('HISTORY_IP'))}
                    {renderSortableHeader('device', t('HISTORY_DEVICE'))}
                    {renderSortableHeader('status', t('HISTORY_STATUS'))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sortedHistory.map((entry) => (
                    <tr key={entry.id} className="h-12 border-b border-border text-text-primary motion-safe:transition-colors hover:bg-surface-hover even:bg-surface-zebra">
                      <td className="p-3 font-medium">{formatHistoryDate(entry.occurredAt)}</td>
                      <td className="p-3 font-mono text-xs text-text-secondary">{displayValue(entry.ipAddress)}</td>
                      <td className="p-3">{displayValue(entry.device)}{entry.browser ? ` / ${entry.browser}` : ''}</td>
                      <td className="p-3">
                        <span data-testid={`admin_profile-AdminSettingsProfileMain-state-login-status-${entry.id}`} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${entry.status === 'SUCCESS' ? 'bg-success-bg text-success-text border-success' : 'bg-danger-bg text-danger-text border-danger'}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${entry.status === 'SUCCESS' ? 'bg-success' : 'bg-danger'}`} />
                          {t(entry.status === 'SUCCESS' ? 'STATUS_SUCCESS' : 'STATUS_FAILED')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
