'use client';
// RESPONSIBILITY: Displays live anti-fraud audit trail records from PostgreSQL with semantic risk tokens and pagination.
// DATA FLOW: AdminSettingsSecurityPage -> useAdminSecurityFraudAlertsQuery -> GET /api/v1/admin/settings/security/fraud-alerts.

import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { useAdminSecurityFraudAlertsQuery } from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecurityFraudAlerts';
import { resolveAdminSettingsSecurityErrorMessage } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import { format } from 'date-fns';
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, Info, Search, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

type AuditSortField = 'timestamp' | 'severity' | 'actionTitle' | 'targetEntity' | 'managerName';

function formatAuditDate(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? displayValue(value) : format(d, 'dd MMM yyyy, hh:mm a');
}

export function AdminSettingsSecurityAuditTrailPanel() {
  const t = useTranslations('ADMIN_SECURITY');
  const { selectedBranchId, isAllBranches } = useAdminBranch();
  const branchParam = isAllBranches ? undefined : selectedBranchId;
  const { alerts: auditSource, isLoading, isError, error, reload } = useAdminSecurityFraudAlertsQuery(branchParam);

  const [severityFilter, setSeverityFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('auditSev', 'ALL', { validValues: ['ALL', 'HIGH_RISK', 'MEDIUM_WARNING', 'LOW_INFO'] });
  const [entityFilter, setEntityFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('auditEntity', 'ALL', { validValues: ['ALL', 'FEE_DISCOUNT', 'SEAT_STATUS', 'PAYMENT', 'SECURITY_DEPOSIT', 'EXPENSE_OVERRIDE'] });
  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('auditQ', '');
  const [sortField, setSortField] = useState<AuditSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useAdminApplicationInfrastructureUrlQueryState<number>('auditPage', 0);
  const [pageSize, setPageSize] = useAdminApplicationInfrastructureUrlQueryState<number>('auditSize', 10);

  const toggleSort = (field: AuditSortField) => {
    setPage(0);
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredLogs = useMemo(() => {
    const list = auditSource.filter((item) => {
      if (severityFilter !== 'ALL' && item.severity !== severityFilter) return false;
      if (entityFilter !== 'ALL' && item.entityType !== entityFilter) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matches =
          item.managerName.toLowerCase().includes(query) ||
          item.actionTitle.toLowerCase().includes(query) ||
          item.targetEntity.toLowerCase().includes(query) ||
          item.branchName.toLowerCase().includes(query);
        if (!matches) return false;
      }
      return true;
    });

    if (!sortField) return list;
    return [...list].sort((a, b) => {
      const cmp = a[sortField].localeCompare(b[sortField], undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [auditSource, severityFilter, entityFilter, searchQuery, sortField, sortDirection]);

  const filterKeyRef = useRef(`${severityFilter}|${entityFilter}|${searchQuery}`);
  useEffect(() => {
    const nextKey = `${severityFilter}|${entityFilter}|${searchQuery}`;
    if (filterKeyRef.current === nextKey) return;
    filterKeyRef.current = nextKey;
    setPage(0);
  }, [severityFilter, entityFilter, searchQuery, setPage]);

  const paginatedLogs = useMemo(
    () => filteredLogs.slice(page * pageSize, (page + 1) * pageSize),
    [filteredLogs, page, pageSize],
  );

  const renderSortableHeader = (field: AuditSortField, label: string, align: 'left' | 'center' = 'left') => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className={`px-3.5 py-3 whitespace-nowrap ${align === 'center' ? 'text-center' : 'text-start'}`}>
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className={`group inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 ${align === 'center' ? 'mx-auto' : ''}`}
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

  const highRiskCount = auditSource.filter((i) => i.severity === 'HIGH_RISK').length;
  const mediumCount = auditSource.filter((i) => i.severity === 'MEDIUM_WARNING').length;

  return (
    <section className="space-y-4" aria-labelledby="anti-fraud-audit-title">
      <div className="flex flex-col gap-2 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-danger-text" aria-hidden="true" />
          <h2 id="anti-fraud-audit-title" className="text-lg font-bold text-text-primary">
            {t('AUDIT_TRAIL_TITLE')}
          </h2>
        </div>
        <p className="text-xs text-text-secondary sm:text-sm">
          {t('AUDIT_TRAIL_SUBTITLE')}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-3 shadow-card">
          <p className="text-xs text-text-secondary">{t('AUDIT_TOTAL_ACTIONS')}</p>
          <p className="mt-1 text-xl font-bold text-text-primary">{auditSource.length}</p>
        </div>
        <div className="rounded-lg border border-danger bg-danger-bg p-3 shadow-card">
          <p className="text-xs font-semibold text-danger-text">{t('AUDIT_HIGH_RISK')}</p>
          <p className="mt-1 text-xl font-bold text-danger-text">{highRiskCount}</p>
        </div>
        <div className="rounded-lg border border-warning bg-warning-bg p-3 shadow-card">
          <p className="text-xs font-semibold text-warning-text">{t('AUDIT_MEDIUM_WARNING')}</p>
          <p className="mt-1 text-xl font-bold text-warning-text">{mediumCount}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3 shadow-card">
          <p className="text-xs text-text-secondary">{t('AUDIT_STATUS_LABEL')}</p>
          <p className="mt-1 text-sm font-semibold text-success-text flex items-center gap-1">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{t('AUDIT_APPEND_ONLY')}</span>
          </p>
        </div>
      </div>

      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSettingsSecurityErrorMessage(error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('ERROR_LOAD_AUDIT_TRAIL') })}</span>
          <button type="button" onClick={() => void reload()} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            {t('RETRY')}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute start-2.5 top-2.5 h-4 w-4 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input id="adm-settings-security-audit-trail-panel-search-query" name="adm-settings-security-audit-trail-panel-search-query"
              maxLength={100}
              type="text"
              placeholder={t('AUDIT_SEARCH_PLACEHOLDER')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-11 w-full rounded-md border border-border bg-card ps-9 pe-3 py-1.5 text-xs sm:text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <select id="adm-settings-security-audit-trail-panel-severity-filter" name="adm-settings-security-audit-trail-panel-severity-filter"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="min-h-11 rounded-md border border-border bg-card px-3 py-1.5 text-xs sm:text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value="ALL">{t('AUDIT_ALL_SEVERITIES')}</option>
            <option value="HIGH_RISK">{t('AUDIT_SEV_HIGH')}</option>
            <option value="MEDIUM_WARNING">{t('AUDIT_SEV_MEDIUM')}</option>
            <option value="LOW_INFO">{t('AUDIT_SEV_LOW')}</option>
          </select>

          <select id="adm-settings-security-audit-trail-panel-entity-filter" name="adm-settings-security-audit-trail-panel-entity-filter"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="min-h-11 rounded-md border border-border bg-card px-3 py-1.5 text-xs sm:text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value="ALL">{t('AUDIT_ALL_ENTITIES')}</option>
            <option value="FEE_DISCOUNT">{t('ENTITY_FEE_DISCOUNT')}</option>
            <option value="SEAT_STATUS">{t('ENTITY_SEAT_STATUS')}</option>
            <option value="PAYMENT">{t('ENTITY_PAYMENT')}</option>
            <option value="SECURITY_DEPOSIT">{t('ENTITY_SECURITY_DEPOSIT')}</option>
            <option value="EXPENSE_OVERRIDE">{t('ENTITY_EXPENSE_OVERRIDE')}</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        {isLoading && auditSource.length === 0 ? (
          <div role="status" className="p-8 text-center text-sm text-text-secondary">{t('AUDIT_LOADING')}</div>
        ) : paginatedLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-text-secondary">{t('AUDIT_EMPTY')}</div>
        ) : (
          <>
            <div className="space-y-3 p-4 md:hidden" aria-label={t('AUDIT_ARIA_LABEL')}>
              {paginatedLogs.map((log) => (
                <article key={log.id} className="rounded-lg border border-border bg-surface-highlight p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-text-primary">{log.actionTitle}</span>
                    <span className="font-mono text-text-secondary">{formatAuditDate(log.timestamp)}</span>
                  </div>
                  <p className="text-primary-text font-medium">{log.targetEntity} · {log.severity}</p>
                  <p className="text-text-secondary">{log.oldValue} → <span className="text-text-primary font-semibold">{log.newValue}</span></p>
                  <p className="text-text-secondary">{log.managerName} ({log.branchName}) · IP: {log.ipAddress}</p>
                </article>
              ))}
            </div>
            <div className="w-full hidden overflow-x-auto md:block">
              <table className="w-full text-start text-sm border-collapse" aria-label={t('AUDIT_ARIA_LABEL')}>
                <thead>
                  <tr className="border-b border-border bg-surface-highlight text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    {renderSortableHeader('timestamp', t('AUDIT_COL_TIMESTAMP'))}
                    {renderSortableHeader('severity', t('AUDIT_COL_SEVERITY'), 'center')}
                    {renderSortableHeader('actionTitle', t('AUDIT_COL_ACTION'))}
                    {renderSortableHeader('targetEntity', t('AUDIT_COL_CHANGE'))}
                    {renderSortableHeader('managerName', t('AUDIT_COL_ACTOR'))}
                    <th scope="col" className="px-3.5 py-3 whitespace-nowrap">{t('AUDIT_COL_NOTES')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                      <td className="px-3.5 py-3 whitespace-nowrap font-mono text-xs text-text-secondary">
                        {formatAuditDate(log.timestamp)}
                      </td>
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        {log.severity === 'HIGH_RISK' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-text">
                            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                            <span>{t('AUDIT_BADGE_HIGH')}</span>
                          </span>
                        )}
                        {log.severity === 'MEDIUM_WARNING' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-warning-bg px-2 py-0.5 text-xs font-semibold text-warning-text">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            <span>{t('AUDIT_BADGE_WARNING')}</span>
                          </span>
                        )}
                        {log.severity === 'LOW_INFO' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-secondary">
                            <Info className="h-3 w-3" aria-hidden="true" />
                            <span>{t('AUDIT_BADGE_INFO')}</span>
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <p className="font-semibold text-text-primary">{log.actionTitle}</p>
                        <p className="text-xs font-medium text-primary-text">{log.targetEntity}</p>
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap text-xs">
                        <p className="line-through text-text-secondary">{log.oldValue}</p>
                        <p className="font-semibold text-text-primary">{log.newValue}</p>
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <p className="font-medium text-text-primary">{log.managerName}</p>
                        <p className="text-xs text-text-secondary">
                          {log.managerRole} · <span className="font-medium text-text-primary">{log.branchName}</span>
                        </p>
                      </td>
                      <td className="px-3.5 py-3">
                        <p className="text-xs text-text-primary max-w-xs">{log.justificationNotes}</p>
                        <p className="font-mono text-xs text-text-secondary mt-0.5">IP: {log.ipAddress}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminTablePagination
              page={page}
              pageSize={pageSize}
              totalCount={filteredLogs.length}
              onPageChange={setPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setPage(0);
              }}
            />
          </>
        )}
      </div>
    </section>
  );
}

export default AdminSettingsSecurityAuditTrailPanel;
