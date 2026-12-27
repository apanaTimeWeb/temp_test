'use client';
/** Responsibility: renders the superadmin_audit overview route UI (columns: id, time, user, entity, target, action, ip); the module Main remains a thin composition boundary. */
import SuperadminAuditLogsOverviewSemanticTable from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewSemanticTable';
import { useState, useRef, useCallback, useEffect } from 'react';
import SuperadminAuditLogsPagination from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsPagination';
import SuperadminAuditLogsSectionBoundary from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsSectionBoundary';
import { useSuperadminSystemAuditLogs } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/hooks/useSuperadminSystemAuditLogs';
import SuperadminAuditLogsListSkeleton from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsListSkeleton';
import SuperadminAuditLogsOverviewHeroHeader from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewHeroHeader';
import SuperadminAuditLogsOverviewToolbar from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewToolbar';
import { buildSuperadminAuditLogsSampleCsv } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/utils/SuperadminAuditLogsOverviewExportUtilities';
import SuperadminAuditLogsOverviewDetailDrawer from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewDetailDrawer';
import SuperadminAuditLogsOverviewKpiCards from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewKpiCards';
import { useTranslations } from 'next-intl';
import {
  SUPERADMIN_AUDIT_LOGS_OVERVIEW_PAGE_CLIENT_ACTION_OPTIONS,
  SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS,
  SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE,
} from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/constants/SuperadminAuditLogsOverviewStaticConstants';
import type { Log } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/types/SuperadminAuditLogsOverviewPageClientComponentTypes';
import { useAuditLogsColumns } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/components/SuperadminAuditLogsOverviewColumns';

export default function SuperadminAuditLogsOverviewPageClient() {
  const t = useTranslations('SUPERADMIN_AUDIT_LOGS');
  const [actionFilter, setActionFilter] = useState('All Actions');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState<number>(SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE);
  const [urlReady, setUrlReady] = useState(false);
  const [selected, setSelected] = useState<Log | null>(null);
  const previousFilterKeyRef = useRef<string | null>(null);
  const {
    logs: remoteAuditLogs,
    total,
    summary,
    loading,
    error,
    isRefreshing,
    reload,
    refresh,
  } = useSuperadminSystemAuditLogs({
    action: actionFilter,
    search: searchTerm,
    dateFrom,
    dateTo,
    page: pageIndex + 1,
    limit: pageSize,
  });

  const handleResetFilters = useCallback(() => {
    setSearchTerm('');
    setActionFilter('All Actions');
    setDateFrom('');
    setDateTo('');
  }, []);

  const handleClearDates = useCallback(() => {
    setDateFrom('');
    setDateTo('');
    setPageIndex(0);
  }, []);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const hasActiveFilters = searchTerm.trim() !== '' || actionFilter !== 'All Actions' || dateFrom !== '' || dateTo !== '';

  useEffect(() => {
    const isoDateRe = /^\d{4}-\d{2}-\d{2}$/;
    const params = new URLSearchParams(window.location.search);
    const initialAction = params.get('action') ?? 'All Actions';
    const initialFrom = params.get('dateFrom') ?? '';
    const initialTo = params.get('dateTo') ?? '';
    setActionFilter(SUPERADMIN_AUDIT_LOGS_OVERVIEW_PAGE_CLIENT_ACTION_OPTIONS.includes(initialAction) ? initialAction : 'All Actions');
    setDateFrom(isoDateRe.test(initialFrom) ? initialFrom : '');
    setDateTo(isoDateRe.test(initialTo) ? initialTo : '');
    setSearchTerm('');
    const parsedPage = Number.parseInt(params.get('page') ?? '1', 10);
    const parsedPageSize = Number.parseInt(params.get('pageSize') ?? String(SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE), 10);
    setPageIndex(Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage - 1 : 0);
    setPageSize(SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS.includes(parsedPageSize as (typeof SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS)[number]) ? parsedPageSize : SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE);
    setUrlReady(true);
    const handlePopState = () => {
      const next = new URLSearchParams(window.location.search);
      const nextAction = next.get('action') ?? 'All Actions';
      const nextFrom = next.get('dateFrom') ?? '';
      const nextTo = next.get('dateTo') ?? '';
      const nextPage = Number.parseInt(next.get('page') ?? '1', 10);
      const nextPageSize = Number.parseInt(next.get('pageSize') ?? String(SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE), 10);
      setActionFilter(SUPERADMIN_AUDIT_LOGS_OVERVIEW_PAGE_CLIENT_ACTION_OPTIONS.includes(nextAction) ? nextAction : 'All Actions');
      setDateFrom(isoDateRe.test(nextFrom) ? nextFrom : '');
      setDateTo(isoDateRe.test(nextTo) ? nextTo : '');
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
    if (dateFrom) url.searchParams.set('dateFrom', dateFrom);
    else url.searchParams.delete('dateFrom');
    if (dateTo) url.searchParams.set('dateTo', dateTo);
    else url.searchParams.delete('dateTo');
    url.searchParams.delete('search');
    if (pageIndex > 0) url.searchParams.set('page', String(pageIndex + 1));
    else url.searchParams.delete('page');
    if (pageSize !== SUPERADMIN_AUDIT_LOGS_DEFAULT_PAGE_SIZE) url.searchParams.set('pageSize', String(pageSize));
    else url.searchParams.delete('pageSize');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }, [actionFilter, dateFrom, dateTo, pageIndex, pageSize, urlReady]);

  useEffect(() => {
    if (!urlReady) return;
    const filterKey = `${actionFilter}\u0000${searchTerm}\u0000${dateFrom}\u0000${dateTo}`;
    if (previousFilterKeyRef.current === null) {
      previousFilterKeyRef.current = filterKey;
      return;
    }
    if (previousFilterKeyRef.current !== filterKey) {
      previousFilterKeyRef.current = filterKey;
      setPageIndex(0);
    }
  }, [actionFilter, searchTerm, dateFrom, dateTo, urlReady]);

  const filtered = remoteAuditLogs;

  const handleExportSampleCsv = useCallback(() => {
    if (filtered.length === 0) return;
    const csv = buildSuperadminAuditLogsSampleCsv(filtered, { noticeHeader: t('COPY.CSV_NOTICE_HEADER'), noticeText: t('COPY.CSV_SAMPLE_NOTICE') });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = 'superadmin-audit-logs.csv';
    anchor.setAttribute('aria-label', t('COPY.DOWNLOAD_SAMPLE_CSV_ARIA_LABEL'));
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }, [filtered, t]);

  const closeSelected = useCallback(() => setSelected(null), []);
  const colDefs = useAuditLogsColumns({ t, onSelectLog: setSelected });

  const stats = summary;

  if (loading && remoteAuditLogs.length === 0) {
    return <SuperadminAuditLogsListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {error && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <span>{t('COPY.AUDIT_LOGS_LOAD_ERROR')}</span>
          <button
            type="button"
            onClick={reload}
            className="min-h-11 shrink-0 rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            {t('COPY.RETRY')}
          </button>
        </div>
      )}
      {selected && <SuperadminAuditLogsOverviewDetailDrawer log={selected} onClose={closeSelected} />}

      <SuperadminAuditLogsOverviewHeroHeader t={t} />

      <SuperadminAuditLogsOverviewKpiCards stats={stats} />

      <SuperadminAuditLogsSectionBoundary title="Audit logs table could not be displayed.">
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <SuperadminAuditLogsOverviewToolbar
            t={t}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            actionFilter={actionFilter}
            onActionFilterChange={setActionFilter}
            dateFrom={dateFrom}
            onDateFromChange={setDateFrom}
            dateTo={dateTo}
            onDateToChange={setDateTo}
            onClearDates={handleClearDates}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
            filteredCount={total}
            isRefreshing={isRefreshing}
            onRefresh={refresh}
            onExportCsv={handleExportSampleCsv}
            onPrint={handlePrint}
            pageSize={pageSize}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPageIndex(0);
            }}
          />

          <div className="overflow-x-auto">
            <SuperadminAuditLogsOverviewSemanticTable<Log>
              rowData={filtered}
              columnDefs={colDefs}
              pagination={false}
              getRowId={({ data }) => data.id}
              onRowClick={setSelected}
              hideFilter
            />
          </div>

          <div className="border-t border-border px-4 py-3 sm:px-5">
            <SuperadminAuditLogsPagination
              page={pageIndex}
              pageSize={pageSize}
              totalItems={total}
              onPageChange={setPageIndex}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPageIndex(0);
              }}
              itemLabel="audit logs"
            />
          </div>
        </div>
      </SuperadminAuditLogsSectionBoundary>
    </div>
  );
}
