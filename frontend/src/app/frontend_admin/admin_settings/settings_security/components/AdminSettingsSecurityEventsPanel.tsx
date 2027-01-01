'use client';
// RESPONSIBILITY: Displays live immutable security audit events for the tenant with URL-synced category filter.
// DATA FLOW: AdminSettingsSecurityPage -> useAdminSecurityEventsQuery -> GET /api/v1/admin/settings/security/events.

import { ADMIN_SECURITY_EVENT_FILTERS } from '@/app/frontend_admin/admin_settings/settings_security/constants/admin_settings_security.constants';
import { useAdminSecurityEventsQuery } from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecurityPanels';
import { resolveAdminSettingsSecurityErrorMessage } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import type { AdminSecurityEventFilter } from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import { format } from 'date-fns';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

function formatEventDate(value?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? displayValue(value) : format(d, 'dd MMM yyyy, hh:mm a');
}

export default function AdminSettingsSecurityEventsPanel() {
  const t = useTranslations('ADMIN_SECURITY');
  const [eventFilter, setEventFilter] = useAdminApplicationInfrastructureUrlQueryState<AdminSecurityEventFilter>(
    'eventFilter',
    'all',
    { validValues: ['all', 'password', 'account', '2fa', 'session'] },
  );
  const { events, isLoading, isError, error, reload } = useAdminSecurityEventsQuery(eventFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setPage(0);
  }, [eventFilter, searchQuery]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        (ev.operation ?? '').toLowerCase().includes(q) ||
        (ev.actorName ?? '').toLowerCase().includes(q) ||
        (ev.actorEmail ?? '').toLowerCase().includes(q) ||
        (ev.reason ?? '').toLowerCase().includes(q) ||
        (ev.ipAddress ?? '').toLowerCase().includes(q),
    );
  }, [events, searchQuery]);

  const paginatedEvents = useMemo(
    () => filteredEvents.slice(page * pageSize, (page + 1) * pageSize),
    [filteredEvents, page, pageSize],
  );

  return (
    <section className="admin-card p-6" aria-labelledby="security-events-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="security-events-title" className="text-base font-semibold text-text-primary">
            {t('EVENTS_TITLE')}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-52">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input id="adm-settings-security-events-panel-search-query" name="adm-settings-security-events-panel-search-query"
              type="text"
              maxLength={100}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('SEARCH_EVENTS_PLACEHOLDER')}
              className="admin-input min-h-11 ps-9"
            />
          </div>
          <label htmlFor="security-event-filter" className="text-sm text-text-secondary">
            {t('FILTER_EVENTS_LABEL')}
          </label>
          <select
            id="security-event-filter"
            data-testid="admin_security-AdminSecurityEventsAuditPanel-control-001"
            className="admin-input min-h-11"
            value={eventFilter}
            onChange={(event) => setEventFilter(event.target.value as AdminSecurityEventFilter)}
          >
            {ADMIN_SECURITY_EVENT_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSettingsSecurityErrorMessage(error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('ERROR_LOAD_EVENTS') })}</span>
          <button type="button" onClick={() => void reload()} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            {t('RETRY')}
          </button>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {isLoading && events.length === 0 ? (
          <p role="status" className="p-4 text-sm text-text-secondary">{t('EVENTS_LOADING')}</p>
        ) : filteredEvents.length === 0 ? (
          <p role="status" className="p-4 text-text-secondary">
            {t('EVENTS_EMPTY')}
          </p>
        ) : (
          paginatedEvents.map((event) => {
            const toneClass =
              event.tone === 'info'
                ? 'text-info-text'
                : event.tone === 'danger'
                  ? 'text-danger-text'
                  : event.tone === 'success'
                    ? 'text-success-text'
                    : 'text-warning-text';
            const headline = event.operation ?? (event.actionKey ? t(event.actionKey) : 'SECURITY_EVENT');
            const actorLabel = event.actorEmail
              ? `${displayValue(event.actorName)} (${event.actorEmail})`
              : displayValue(event.actorName ?? (event.userKey ? t(event.userKey) : 'System'));
            return (
              <article key={event.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
                <div className="min-w-0">
                  <p className={`font-semibold ${toneClass}`}>{headline}</p>
                  <p className="mt-1 text-sm text-text-primary">
                    {actorLabel}
                    {event.reason ? ` · ${event.reason}` : ''}
                  </p>
                </div>
                <div className="text-end">
                  <p className="text-sm text-text-secondary">{formatEventDate(event.occurredAt)}</p>
                  {event.ipAddress && <p className="font-mono text-xs text-text-secondary">{event.ipAddress}</p>}
                </div>
              </article>
            );
          })
        )}
      </div>

      {filteredEvents.length > 0 && (
        <AdminTablePagination
          page={page}
          pageSize={pageSize}
          totalCount={filteredEvents.length}
          onPageChange={setPage}
          onPageSizeChange={(newSize: number) => {
            setPageSize(newSize);
            setPage(0);
          }}
        />
      )}
    </section>
  );
}
