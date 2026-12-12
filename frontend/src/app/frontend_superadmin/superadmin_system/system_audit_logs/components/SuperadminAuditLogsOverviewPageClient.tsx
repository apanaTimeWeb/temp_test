'use client';
/** Responsibility: renders the superadmin_audit overview route UI; the module Main remains a thin composition boundary. */
import SuperadminAuditLogsOverviewSemanticTable from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewSemanticTable';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { fetchSystemAuditLogs } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/api/superadmin_audit_logs_overview.api';
import { AlertCircle } from 'lucide-react';
import SuperadminAuditLogsOverviewHeroHeader from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewHeroHeader';
import SuperadminAuditLogsOverviewToolbar from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewToolbar';
import { toast } from 'sonner';
import { buildSuperadminAuditLogsSampleCsv } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/utils/SuperadminAuditLogsOverviewExportUtilities';
import SuperadminAuditLogsOverviewDetailDrawer from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewDetailDrawer';
import SuperadminAuditLogsOverviewKpiCards from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewKpiCards';
import { SUPERADMIN_AUDIT_LOG_SAMPLE_FIXTURES } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/mocks/fixtures/SuperadminAuditLogsOverviewAuditLogSampleMockFixtures';
import { useTranslations } from 'next-intl';
import {
  SUPERADMIN_AUDIT_LOGS_OVERVIEW_PAGE_CLIENT_ACTION_OPTIONS,
  SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS,
  SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE,
} from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/constants/SuperadminAuditLogsOverviewStaticConstants';
import type { Log } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/types/SuperadminAuditLogsOverviewPageClientComponentTypes';
import { useAuditLogsColumns } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewColumns';

function mapBackendAuditLogToUi(raw: Record<string, unknown>): Log {
  const rawAction = String(raw.action ?? 'Updated');
  const upper = rawAction.toUpperCase();
  const action: Log['action'] =
    rawAction === 'Created' || rawAction === 'Updated' || rawAction === 'Deleted' || rawAction === 'Fee_Collected'
      ? rawAction
      : upper.includes('CREATE') || upper.includes('INSERT')
        ? 'Created'
        : upper.includes('DELETE') || upper.includes('REMOVE')
          ? 'Deleted'
          : upper.includes('FEE') || upper.includes('PAYMENT')
            ? 'Fee_Collected'
            : 'Updated';

  return {
    ...(raw as Partial<Log>),
    id: String(raw.id ?? ''),
    time: String(raw.time ?? raw.occurredAt ?? ''),
    user: String(raw.user ?? raw.actorId ?? 'system'),
    entity: String(raw.entity ?? 'Platform'),
    target: String(raw.target ?? raw.id ?? ''),
    action,
    ip: String(raw.ip ?? '—'),
    detail: String(raw.detail ?? `${rawAction} by ${String(raw.actorId ?? 'system')}`),
  };
}

export default function SuperadminAuditLogsOverviewPageClient() {
  const t = useTranslations('SUPERADMIN_AUDIT_LOGS');
  const [actionFilter, setActionFilter] = useState('All Actions');
  const [searchTerm, setSearchTerm] = useState('');
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState<number>(SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE);
  const [urlReady, setUrlReady] = useState(false);
  const [selected, setSelected] = useState<Log | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [remoteAuditLogs, setRemoteAuditLogs] = useState<Log[]>(() =>
    isFrontendDemoModeEnabled() ? SUPERADMIN_AUDIT_LOG_SAMPLE_FIXTURES : [],
  );
  const previousFilterKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchSystemAuditLogs().then((res) => {
      if (!active) return;
      if (!res.success) {
        if (!isFrontendDemoModeEnabled()) {
          toast.error(res.message || 'Failed to load system audit logs', {
            id: 'superadmin:audit:load-error',
          });
        }
        return;
      }
      const items = extractSuperadminArray(res);
      if (items) {
        setRemoteAuditLogs(items.map((item) => mapBackendAuditLogToUi((item ?? {}) as Record<string, unknown>)));
      }
    }).catch((err) => {
      if (active && !isFrontendDemoModeEnabled()) {
        toast.error(err instanceof Error ? err.message : 'Failed to load system audit logs', {
          id: 'superadmin:audit:load-error',
        });
      }
    });
    return () => { active = false; };
  }, []);

  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    void fetchSystemAuditLogs()
      .then((res) => {
        if (!res.success) {
          toast.error(res.message || 'Failed to refresh audit logs', {
            id: 'superadmin:audit:refresh-error',
          });
          return;
        }
        const items = extractSuperadminArray(res);
        if (items) {
          setRemoteAuditLogs(items.map((item) => mapBackendAuditLogToUi((item ?? {}) as Record<string, unknown>)));
        }
        toast.success('System audit log stream re-synchronized', {
          id: 'superadmin:audit:refresh',
        });
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to refresh audit logs', {
          id: 'superadmin:audit:refresh-error',
        });
      })
      .finally(() => {
        setIsRefreshing(false);
      });

  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchTerm('');
    setActionFilter('All Actions');
  }, []);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const hasActiveFilters = searchTerm.trim() !== '' || actionFilter !== 'All Actions';

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialAction = params.get('action') ?? 'All Actions';
    setActionFilter(SUPERADMIN_AUDIT_LOGS_OVERVIEW_PAGE_CLIENT_ACTION_OPTIONS.includes(initialAction) ? initialAction : 'All Actions');
    setSearchTerm('');
    const parsedPage = Number.parseInt(params.get('page') ?? '1', 10);
    const parsedPageSize = Number.parseInt(params.get('pageSize') ?? String(SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE), 10);
    setPageIndex(Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage - 1 : 0);
    setPageSize(SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS.includes(parsedPageSize as (typeof SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS)[number]) ? parsedPageSize : SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE);
    setUrlReady(true);
    const handlePopState = () => {
      const next = new URLSearchParams(window.location.search);
      const nextAction = next.get('action') ?? 'All Actions';
      const nextPage = Number.parseInt(next.get('page') ?? '1', 10);
      const nextPageSize = Number.parseInt(next.get('pageSize') ?? String(SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE), 10);
      setActionFilter(SUPERADMIN_AUDIT_LOGS_OVERVIEW_PAGE_CLIENT_ACTION_OPTIONS.includes(nextAction) ? nextAction : 'All Actions');
      setPageIndex(Number.isFinite(nextPage) && nextPage > 0 ? nextPage - 1 : 0);
      setPageSize(SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS.includes(nextPageSize as (typeof SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS)[number]) ? nextPageSize : SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE);
      setSearchTerm('');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!urlReady) return;
    const url = new URL(window.location.href);
    if (actionFilter === 'All Actions') url.searchParams.delete('action');
    else url.searchParams.set('action', actionFilter);
    url.searchParams.delete('search');
    if (pageIndex > 0) url.searchParams.set('page', String(pageIndex + 1));
    else url.searchParams.delete('page');
    if (pageSize !== SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE) url.searchParams.set('pageSize', String(pageSize));
    else url.searchParams.delete('pageSize');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }, [actionFilter, pageIndex, pageSize, urlReady]);

  useEffect(() => {
    if (!urlReady) return;
    const filterKey = `${actionFilter}\u0000${searchTerm}`;
    if (previousFilterKeyRef.current === null) {
      previousFilterKeyRef.current = filterKey;
      return;
    }
    if (previousFilterKeyRef.current !== filterKey) {
      previousFilterKeyRef.current = filterKey;
      setPageIndex(0);
    }
  }, [actionFilter, searchTerm, urlReady]);

  const filtered = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase();
    return remoteAuditLogs.filter((log) => {
      const matchesAction = actionFilter === 'All Actions' || log.action === actionFilter;
      const searchable = `${log.id} ${log.time} ${log.user} ${log.entity} ${log.target} ${log.action} ${log.ip} ${log.reason ?? ''} ${log.requestId ?? ''}`.toLocaleLowerCase();
      return matchesAction && (!normalizedSearch || searchable.includes(normalizedSearch));
    });
  }, [remoteAuditLogs, actionFilter, searchTerm]);

  const handleExportSampleCsv = useCallback(() => {
    if (filtered.length === 0) return;
    const csv = buildSuperadminAuditLogsSampleCsv(filtered, { noticeHeader: t('COPY.CSV_NOTICE_HEADER'), noticeText: t('COPY.CSV_SAMPLE_NOTICE') });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = 'superadmin-audit-logs-SAMPLE.csv';
    anchor.setAttribute('aria-label', t('COPY.DOWNLOAD_SAMPLE_CSV_ARIA_LABEL'));
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  }, [filtered, t]);

  const closeSelected = useCallback(() => setSelected(null), []);
  const colDefs = useAuditLogsColumns({ t, onSelectLog: setSelected });

  const stats = useMemo(() => {
    const total = remoteAuditLogs.length;
    const createdCount = remoteAuditLogs.filter((l) => l.action === 'Created').length;
    const deletedCount = remoteAuditLogs.filter((l) => l.action === 'Deleted').length;
    const uniqueActors = new Set(remoteAuditLogs.map((l) => l.user)).size;
    return { total, createdCount, deletedCount, uniqueActors };
  }, [remoteAuditLogs]);

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {selected && <SuperadminAuditLogsOverviewDetailDrawer log={selected} onClose={closeSelected} />}

      {/* Notice Callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-200 backdrop-blur-md" role="status">
        <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <p className="min-w-0 flex-1 leading-relaxed">
          {t('COPY.SAMPLE_AUDIT_DATA_ONLY_THIS_ARCHIVE_IS_NOT_CONNECTED_TO_A_LIVE_AUDIT_STREAM_THESE_ROWS_DO_NOT_VERIFY_REAL_OPERATIONS')}
        </p>
      </div>

      <SuperadminAuditLogsOverviewHeroHeader t={t} />

      <SuperadminAuditLogsOverviewKpiCards stats={stats} />

      <div className="rounded-2xl border border-indigo-500/20 bg-gradient-to-b from-white dark:from-[#0c0f2b] via-white dark:via-[#090b20] to-slate-50 dark:to-[#060818] shadow-2xl overflow-hidden backdrop-blur-xl">
        <SuperadminAuditLogsOverviewToolbar
          t={t}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          actionFilter={actionFilter}
          onActionFilterChange={setActionFilter}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
          filteredCount={filtered.length}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
          onExportCsv={handleExportSampleCsv}
          onPrint={handlePrint}
          pageSize={pageSize}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPageIndex(0);
          }}
        />

        <div className="sa-audit-log-chart overflow-x-auto">
          <SuperadminAuditLogsOverviewSemanticTable<Log>
            rowData={filtered}
            columnDefs={colDefs}
            pagination
            paginationPageSize={pageSize}
            getRowId={({ data }) => data.id}
            onRowClick={setSelected}
            hideFilter
            pageIndex={pageIndex}
            onPageChange={setPageIndex}
          />
        </div>
      </div>
    </div>
  );
}
