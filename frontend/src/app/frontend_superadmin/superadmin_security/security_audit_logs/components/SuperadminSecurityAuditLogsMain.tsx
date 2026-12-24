'use client';
// RESPONSIBILITY: Render tamper-evident security audit logs table, filters, pagination & CSV export UI.

import Link from 'next/link';
import { format, isValid, parseISO } from 'date-fns';
import { ArrowLeft, Download, RefreshCw, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SUPERADMIN_SECURITY_AUDIT_LOGS_ROUTES } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/config/superadmin_security_audit_logs.url_config';
import { useSuperadminSecurityAuditLogs } from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/hooks/useSuperadminSecurityAuditLogs';
import SuperadminSecurityAuditLogsSectionBoundary from '@/app/frontend_superadmin/superadmin_security/security_audit_logs/components/SuperadminSecurityAuditLogsSectionBoundary';

function formatAuditTimestamp(value: string): string {
  if (!value) return '—';
  const parsed = parseISO(value);
  return isValid(parsed) ? format(parsed, 'dd MMM yyyy, HH:mm:ss') : value;
}

export default function SuperadminSecurityAuditLogsMain() {
  const t = useTranslations('SUPERADMIN_AUDIT_LOGS_COPY');
  const {
    items,
    total,
    page,
    totalPages,
    hasPrevPage,
    hasNextPage,
    setPage,
    operationInput,
    setOperationInput,
    actorIdInput,
    setActorIdInput,
    handleResetFilters,
    handleExportCsv,
    isExporting,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useSuperadminSecurityAuditLogs();

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-info-bg border border-border text-info-text">
            <ShieldCheck size={20} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-text-primary">{t('title')}</h1>
            <p className="text-xs text-text-secondary mt-0.5">
              {t('subtitle', { total })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href={SUPERADMIN_SECURITY_AUDIT_LOGS_ROUTES.SUPERADMIN_SECURITY_AUDIT_LOGS_URLS.SECURITY_OVERVIEW}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{t('back_overview')}</span>
          </Link>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={14} className={isFetching ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
            <span>{t('refresh')}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            disabled={isExporting}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-bold text-on-primary shadow-card motion-safe:transition-colors cursor-pointer disabled:opacity-60"
          >
            <Download size={14} aria-hidden="true" />
            <span>{isExporting ? t('exporting') : t('export_csv')}</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-card grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" aria-hidden="true" />
          <input
            id="security-audit-logs-operation"
            name="operation"
            type="text"
            aria-label={t('filter_operation_aria')}
            placeholder={t('filter_operation_placeholder')}
            value={operationInput}
            onChange={(e) => setOperationInput(e.target.value)}
            maxLength={120}
            className="w-full min-h-11 rounded-xl border border-border-input bg-input pl-9 pr-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-focus-ring"
          />
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" aria-hidden="true" />
          <input
            id="security-audit-logs-actor-id"
            name="actorId"
            type="text"
            aria-label={t('filter_actor_aria')}
            placeholder={t('filter_actor_placeholder')}
            value={actorIdInput}
            onChange={(e) => setActorIdInput(e.target.value)}
            maxLength={120}
            className="w-full min-h-11 rounded-xl border border-border-input bg-input pl-9 pr-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-focus-ring"
          />
        </div>
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={handleResetFilters}
            className="w-full sm:w-auto min-h-11 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            {t('reset_filters')}
          </button>
        </div>
      </div>

      {isError && (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-4 flex items-center justify-between gap-3 text-xs text-danger-text">
          <span>{t('error_load')}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-11 rounded-xl bg-danger px-4 py-2 font-semibold text-on-danger hover:opacity-90 cursor-pointer"
          >
            {t('retry')}
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
          <div className="h-5 w-48 rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-10 w-full rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-10 w-full rounded bg-surface motion-safe:animate-pulse" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-3 shadow-card">
          <ShieldAlert size={28} className="mx-auto text-text-muted" aria-hidden="true" />
          <h2 className="text-sm font-bold text-text-primary">{t('empty_title')}</h2>
          <p className="text-xs text-text-secondary max-w-md mx-auto">
            {t('empty_desc')}
          </p>
        </div>
      ) : (
        <SuperadminSecurityAuditLogsSectionBoundary title={t('boundary_table')}>
          <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface text-text-secondary uppercase tracking-wider">
                    <th scope="col" className="py-3 px-4 w-44 font-semibold">{t('col_timestamp')}</th>
                    <th scope="col" className="py-3 px-4 font-semibold">{t('col_operation')}</th>
                    <th scope="col" className="py-3 px-4 font-semibold">{t('col_actor_id')}</th>
                    <th scope="col" className="py-3 px-4 w-36 font-semibold">{t('col_resource_type')}</th>
                    <th scope="col" className="py-3 px-4 font-semibold">{t('col_resource_id')}</th>
                  </tr>
                </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                    <td className="py-3 px-4 font-mono text-text-secondary whitespace-nowrap">
                      {formatAuditTimestamp(item.occurredAt)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-text-primary">{item.operation || '—'}</td>
                    <td className="py-3 px-4 font-mono text-text-primary">{item.actorId || '—'}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex rounded-full border border-border bg-info-bg px-2.5 py-0.5 text-xs font-medium text-info-text">
                        {item.resourceType || '—'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-text-secondary break-all">{item.resourceId || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-border">
            {items.map((item) => (
              <div key={item.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-text-primary">{item.operation || '—'}</span>
                  <span className="rounded-full border border-border bg-info-bg px-2 py-0.5 text-info-text">
                    {item.resourceType || '—'}
                  </span>
                </div>
                <div className="text-text-secondary font-mono">{formatAuditTimestamp(item.occurredAt)}</div>
                <div className="text-text-secondary">
                  {t('mobile_actor')} <span className="font-mono text-text-primary">{item.actorId || '—'}</span>
                </div>
                <div className="text-text-secondary break-all">
                  {t('mobile_resource')} <span className="font-mono text-text-primary">{item.resourceId || '—'}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-surface text-xs text-text-secondary">
            <span>
              {t('pagination_summary', { page, totalPages, total })}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!hasPrevPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-11 rounded-lg border border-border bg-card px-3.5 py-1.5 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-50 cursor-pointer"
              >
                {t('previous')}
              </button>
              <button
                type="button"
                disabled={!hasNextPage}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-11 rounded-lg border border-border bg-card px-3.5 py-1.5 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-50 cursor-pointer"
              >
                {t('next')}
              </button>
            </div>
          </div>
          </div>
        </SuperadminSecurityAuditLogsSectionBoundary>
      )}
    </div>
  );
}
