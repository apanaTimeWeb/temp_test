'use client';
// RESPONSIBILITY: Top-level WhatsApp logs workspace with real dispatch mode filtering, server CSV export, KPI error state, safe resend, and data-testid hooks.

import { exportManagerWhatsappLogsReport } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/api/manager_communication_whatsapp_logs.api';
import { ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialog } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_dialogs/ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialog';
import { ManagerCommunicationWhatsappLogsLoadingState } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/ManagerCommunicationWhatsappLogsLoadingState';
import ManagerCommunicationWhatsappLogsNativeTable from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_table_parts/ManagerCommunicationWhatsappLogsNativeTable';
import { ManagerCommunicationWhatsappLogsFilterBar } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsFilterBar';
import { ManagerCommunicationWhatsappLogsHubNav } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsHubNav';
import { ManagerCommunicationWhatsappLogsKpis } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsKpis';
import { ManagerCommunicationWhatsappLogsSectionErrorBoundary } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsSectionErrorBoundary';
import {
  buildLogColumns,
  formatWaLogStatusLabel,
  formatWaLogTypeLabel,
  resolveWaLogChannelKind,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsTableColumns';
import { useManagerCommunicationWhatsappLogsData } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/hooks/useManagerCommunicationWhatsappLogsData';
import {
  resolveWhatsappLogsErrorMessage,
  WhatsappLogsRequestError,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/utils/ManagerCommunicationWhatsappLogsUtilities';
import type {
  ManagerCommunicationWhatsappLogsRouteQueryProps,
  WaLog,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';
import { AlertCircle, AlertTriangle, Download, Printer, RotateCw, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

function getStatusBadgeClass(status?: WaLog['status']): string {
  if (status === 'Read') return 'bg-info-bg text-info-text border-info';
  if (status === 'Delivered') return 'bg-success-bg text-success-text border-success';
  if (status === 'Sent') return 'bg-surface text-text-primary border-border-focus';
  if (status === 'Failed') return 'bg-danger-bg text-danger-text border-danger';
  return 'bg-warning-bg text-warning-text border-warning';
}

export default function ManagerCommunicationWhatsappLogsPage(
  _routeQuery: ManagerCommunicationWhatsappLogsRouteQueryProps,
) {
  const tManagerUi = useTranslations('manager.manager_whatsapp_logs.ui');
  const tErrors = useTranslations('manager.manager_whatsapp_logs.errors');
  const [typeFilter, setTypeFilter] = useState('All');
  const [channelFilter, setChannelFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [viewLog, setViewLog] = useState<WaLog | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const dispatchModeParam =
    channelFilter === 'Server API (1x Auto)'
      ? 'AUTO_API_SINGLE,AUTO_API_BULK'
      : channelFilter === 'WhatsApp Web (Free)'
        ? 'MANUAL_FREE_WEB'
        : channelFilter === 'Unknown'
          ? 'UNKNOWN'
          : undefined;
  const statusParam =
    statusFilter === 'All'
      ? undefined
      : statusFilter === 'Pending'
        ? 'QUEUED'
        : statusFilter.toUpperCase();

  const { logs: sourceLogs, isTruncated, totalCount: serverTotalCount, refreshLogs, resendLog, isLoading, isResending, errorKey, errorMessage } =
    useManagerCommunicationWhatsappLogsData({
      ...(statusParam ? { status: statusParam } : {}),
      ...(typeFilter !== 'All' ? { messageType: typeFilter } : {}),
      ...(dispatchModeParam ? { dispatchMode: dispatchModeParam } : {}),
      ...(dateFrom ? { dateFrom } : {}),
      ...(dateTo ? { dateTo } : {}),
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
    });

  const normalizedSearch = debouncedSearch.trim().toLowerCase();
  const filtered = useMemo(() => {
    return sourceLogs.filter((l) => {
      if (typeFilter !== 'All' && l.type !== typeFilter) return false;
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (channelFilter !== 'All') {
        const kind = resolveWaLogChannelKind(l.channelType);
        if (channelFilter === 'Server API (1x Auto)' && kind !== 'api') return false;
        if (channelFilter === 'WhatsApp Web (Free)' && kind !== 'web') return false;
        if (channelFilter === 'Unknown' && kind !== 'unknown') return false;
      }
      const parsedLogDt = l.dateTime ? new Date(l.dateTime) : null;
      const logDate = parsedLogDt && !Number.isNaN(parsedLogDt.getTime())
        ? `${parsedLogDt.getFullYear()}-${String(parsedLogDt.getMonth() + 1).padStart(2, '0')}-${String(parsedLogDt.getDate()).padStart(2, '0')}`
        : l.dateTime.slice(0, 10);
      if (dateFrom && logDate < dateFrom) return false;
      if (dateTo && logDate > dateTo) return false;
      if (normalizedSearch && !l.student.toLowerCase().includes(normalizedSearch) && !l.phone.includes(debouncedSearch.trim())) return false;
      return true;
    });
  }, [typeFilter, channelFilter, statusFilter, dateFrom, dateTo, normalizedSearch, debouncedSearch, sourceLogs]);

  const hasActiveFilters = Boolean(typeFilter !== 'All' || channelFilter !== 'All' || statusFilter !== 'All' || dateFrom || dateTo || search.trim());

  const handleResetFilters = () => {
    setTypeFilter('All'); setChannelFilter('All'); setStatusFilter('All');
    setDateFrom(''); setDateTo(''); setSearch('');
  };

  const handleExportCsv = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setActionErrorMessage(null);
    try {
      const res = await exportManagerWhatsappLogsReport({
        ...(statusParam ? { status: statusParam } : {}),
        ...(typeFilter !== 'All' ? { messageType: typeFilter } : {}),
        ...(dispatchModeParam ? { dispatchMode: dispatchModeParam } : {}),
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
        ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      });
      if (!res.success) {
        const exportMsg = resolveWhatsappLogsErrorMessage(
          new WhatsappLogsRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED', res.message),
          tErrors,
          'LOAD_FAILED',
        );
        setActionErrorMessage(exportMsg);
        toast.error(exportMsg, { id: 'manager-wa-logs-export-err' });
        return;
      }
      const blob = new Blob([res.data.csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      Object.assign(anchor, { href: url, download: res.data.filename, hidden: true });
      document.body.appendChild(anchor); anchor.click(); document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(
        res.data.truncated ? tManagerUi('csv_truncated_notice') : tManagerUi('toast_export_csv_success'),
        { id: 'manager-wa-logs-export-csv' },
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefresh = () => { void refreshLogs(); };

  const totalCount = sourceLogs.length;
  const deliveredCount = sourceLogs.filter((l) => l.status === 'Delivered' || l.status === 'Read').length;
  const sentCount = sourceLogs.filter((l) => l.status === 'Sent').length;
  const pendingCount = sourceLogs.filter((l) => l.status === 'Pending').length;
  const failedCount = sourceLogs.filter((l) => l.status === 'Failed').length;

  const handleResendLog = useCallback(
    (log: WaLog) => {
      if (log.status !== 'Failed' || resolveWaLogChannelKind(log.channelType) === 'web') return;
      setActionErrorMessage(null);
      void (async () => {
        try {
          await resendLog(log.id);
        } catch (err) {
          setActionErrorMessage(resolveWhatsappLogsErrorMessage(err, tErrors, 'RESEND_FAILED'));
        }
      })();
    },
    [resendLog, tErrors],
  );

  const colDefs = useMemo(
    () => buildLogColumns({ tManagerUi, onViewLog: setViewLog, onResendLog: handleResendLog, isResending }),
    [tManagerUi, handleResendLog, isResending],
  );

  if (isLoading && sourceLogs.length === 0 && !hasActiveFilters) return <ManagerCommunicationWhatsappLogsLoadingState />;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12" data-testid="manager_whatsapp_logs-page" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
      <ManagerCommunicationWhatsappLogsHubNav />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">{tManagerUi('whatsapp_logs')}</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface text-text-secondary border border-border">
              <ShieldCheck size={13} aria-hidden="true" />
              <span>{tManagerUi('cost_protection_badge')}</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">{tManagerUi('page_subtitle')}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" data-testid="manager_whatsapp_logs-refresh-btn" onClick={handleRefresh} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer" title={tManagerUi('refresh_logs_title')} aria-label={tManagerUi('refresh_logs_title')}>
            <RotateCw size={15} aria-hidden="true" />
          </button>
          <button type="button" data-testid="manager_whatsapp_logs-export-btn" disabled={isExporting} onClick={() => void handleExportCsv()} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover hover:border-border-focus motion-safe:transition-colors cursor-pointer disabled:opacity-55" title={tManagerUi('export_csv_btn')}>
            <Download size={13} className="text-text-secondary" aria-hidden="true" />
            <span>{tManagerUi('export_csv_btn')}</span>
          </button>
          <button type="button" data-testid="manager_whatsapp_logs-print-btn" onClick={() => window.print()} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover hover:border-border-focus motion-safe:transition-colors cursor-pointer" title={tManagerUi('print_audit_title')}>
            <Printer size={13} className="text-text-secondary" aria-hidden="true" />
            <span>{tManagerUi('print_btn')}</span>
          </button>
        </div>
      </div>

      <ManagerCommunicationWhatsappLogsKpis totalCount={totalCount} deliveredCount={deliveredCount} sentCount={sentCount} pendingCount={pendingCount} failedCount={failedCount} isError={Boolean(errorKey)} isLoading={isLoading} tManagerUi={tManagerUi} />

      <ManagerCommunicationWhatsappLogsFilterBar search={search} setSearch={setSearch} typeFilter={typeFilter} setTypeFilter={setTypeFilter} channelFilter={channelFilter} setChannelFilter={setChannelFilter} statusFilter={statusFilter} setStatusFilter={setStatusFilter} dateFrom={dateFrom} setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo} hasActiveFilters={hasActiveFilters} onResetFilters={handleResetFilters} tManagerUi={tManagerUi} />

      {isTruncated && (
        <div
          role="status"
          aria-live="polite"
          data-testid="manager_whatsapp_logs-truncated-banner"
          className="p-3 rounded-xl border border-warning bg-warning-bg flex items-center gap-2 text-xs text-warning-text font-medium"
        >
          <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
          <span>{tManagerUi('truncated_logs_banner', { loaded: sourceLogs.length, total: serverTotalCount })}</span>
        </div>
      )}

      {(errorKey || actionErrorMessage) && (
        <div role="alert" data-testid="manager_whatsapp_logs-error-banner" className="p-4 rounded-xl border border-danger bg-danger-bg flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-danger-text font-medium">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMessage || actionErrorMessage || tErrors(errorKey ?? 'LOAD_FAILED')}</span>
          </div>
          {errorKey && (
            <button type="button" onClick={handleRefresh} className="inline-flex min-h-11 items-center px-3.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer">
              {tErrors('RETRY')}
            </button>
          )}
        </div>
      )}

      <ManagerCommunicationWhatsappLogsSectionErrorBoundary fallbackTitle={tErrors('MODULE_ERROR')} retryLabel={tErrors('RETRY')}>
        <div className="rounded-2xl bg-card overflow-hidden border border-border shadow-card">
          {filtered.length === 0 ? (
            <div role="status" aria-live="polite" data-testid="manager_whatsapp_logs-empty-state" className="p-8 text-center text-sm text-text-secondary">
              {tManagerUi('no_whatsapp_messages_found')}
            </div>
          ) : (
            <ManagerCommunicationWhatsappLogsNativeTable
              columns={colDefs}
              rows={filtered}
              getRowKey={(row) => row.id}
              labels={{
                previous: tManagerUi('previous_page'), next: tManagerUi('next_page'), rowsPerPage: tManagerUi('rows_per_page'),
                pageOf: (page, total) => tManagerUi('pagination_page_of', { page, total }),
                range: (start, end, total) => tManagerUi('pagination_showing', { start, end, total }),
                sortBy: (label, direction) => tManagerUi('sort_aria', { label, direction }),
                sortedAsc: tManagerUi('sort_asc'), sortedDesc: tManagerUi('sort_desc'), unsorted: tManagerUi('sort_unsorted'),
              }}
            />
          )}
        </div>
      </ManagerCommunicationWhatsappLogsSectionErrorBoundary>

      <ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialog
        log={viewLog}
        typeLabel={viewLog ? formatWaLogTypeLabel(viewLog.type, tManagerUi) : tManagerUi('whatsapp')}
        statusLabel={viewLog ? formatWaLogStatusLabel(viewLog.status, tManagerUi) : tManagerUi('sent')}
        typeClassName="bg-surface text-text-primary border-border"
        statusClassName={getStatusBadgeClass(viewLog?.status)}
        onClose={() => setViewLog(null)}
        labels={{
          close: tManagerUi('close'), messageDetails: tManagerUi('dialog_message_details'),
          logRecordId: tManagerUi('dialog_record_id', { id: viewLog?.id ?? '' }),
          to: tManagerUi('dialog_to'), student: tManagerUi('student'), sentAt: tManagerUi('sent_at'),
          messageContent: tManagerUi('message_content'), error: tManagerUi('dialog_error_reason'),
          copy: tManagerUi('copy_btn'), copyTitle: tManagerUi('copy_title'),
          copiedToast: tManagerUi('toast_copy_success'), copyFailedToast: tManagerUi('toast_copy_failed'),
          printMessage: tManagerUi('print_message_btn'), printTitle: tManagerUi('print_message_title'),
        }}
      />
    </div>
  );
}
