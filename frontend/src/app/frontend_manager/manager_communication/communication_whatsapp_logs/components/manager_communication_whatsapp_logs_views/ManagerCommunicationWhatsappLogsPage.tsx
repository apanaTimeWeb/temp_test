'use client';
// RESPONSIBILITY: Top-level WhatsApp logs workspace with scoped queries, debounced search, masked CSV, and dialog.

import { ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialog } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_dialogs/ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialog';
import { ManagerCommunicationWhatsappLogsLoadingState } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/ManagerCommunicationWhatsappLogsLoadingState';
import ManagerCommunicationWhatsappLogsNativeTable from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_table_parts/ManagerCommunicationWhatsappLogsNativeTable';
import { ManagerCommunicationWhatsappLogsFilterBar } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsFilterBar';
import { ManagerCommunicationWhatsappLogsKpis } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsKpis';
import { ManagerCommunicationWhatsappLogsSectionErrorBoundary } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsSectionErrorBoundary';
import { buildLogColumns } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsTableColumns';
import { useManagerCommunicationWhatsappLogsData } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/hooks/useManagerCommunicationWhatsappLogsData';
import type {
  ManagerCommunicationWhatsappLogsRouteQueryProps,
  WaLog,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';
import { exportWhatsappLogsToCsv } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/utils/ManagerCommunicationWhatsappLogsUtilities';
import { AlertCircle, Download, Printer, RotateCw, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

function getStatusBadgeClass(status?: WaLog['status']): string {
  if (status === 'Delivered') return 'bg-success-bg text-success-text border-success';
  if (status === 'Sent') return 'bg-info-bg text-info-text border-info';
  if (status === 'Failed') return 'bg-danger-bg text-danger-text border-danger';
  return 'bg-warning-bg text-warning-text border-warning';
}

export default function ManagerCommunicationWhatsappLogsPage(
  _routeQuery: ManagerCommunicationWhatsappLogsRouteQueryProps,
) {
  const tManagerUi = useTranslations('manager.manager_whatsapp_logs.ui');
  const tErrors = useTranslations('manager.manager_whatsapp_logs.errors');
  const { logs: sourceLogs, refreshLogs, resendLog, isLoading, isResending, errorKey } =
    useManagerCommunicationWhatsappLogsData();

  const [typeFilter, setTypeFilter] = useState('All');
  const [channelFilter, setChannelFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [viewLog, setViewLog] = useState<WaLog | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const normalizedSearch = debouncedSearch.trim().toLowerCase();
  const filtered = useMemo(() => {
    return sourceLogs.filter((l) => {
      if (typeFilter !== 'All' && l.type !== typeFilter) return false;
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (channelFilter !== 'All') {
        const isApi = l.channelType?.toUpperCase().includes('API') || l.type === 'receipt' || l.type === 'welcome';
        if (channelFilter === 'Server API (1x Auto)' && !isApi) return false;
        if (channelFilter === 'WhatsApp Web (Free)' && isApi) return false;
      }
      const logDate = l.dateTime.slice(0, 10);
      if (dateFrom && logDate < dateFrom) return false;
      if (dateTo && logDate > dateTo) return false;
      if (
        normalizedSearch &&
        !l.student.toLowerCase().includes(normalizedSearch) &&
        !l.phone.includes(debouncedSearch.trim())
      ) {
        return false;
      }
      return true;
    });
  }, [typeFilter, channelFilter, statusFilter, dateFrom, dateTo, normalizedSearch, debouncedSearch, sourceLogs]);

  const hasActiveFilters = Boolean(
    typeFilter !== 'All' || channelFilter !== 'All' || statusFilter !== 'All' || dateFrom || dateTo || search.trim(),
  );

  const handleResetFilters = () => {
    setTypeFilter('All');
    setChannelFilter('All');
    setStatusFilter('All');
    setDateFrom('');
    setDateTo('');
    setSearch('');
  };

  const handleExportCsv = () => {
    exportWhatsappLogsToCsv(filtered);
    toast.success(tManagerUi('toast_export_csv_success'), { id: 'manager-wa-logs-export-csv' });
  };

  const handleRefresh = () => {
    void refreshLogs();
  };

  const totalCount = sourceLogs.length;
  const deliveredCount = sourceLogs.filter((l) => l.status === 'Delivered').length;
  const sentCount = sourceLogs.filter((l) => l.status === 'Sent').length;
  const failedCount = sourceLogs.filter((l) => l.status === 'Failed').length;

  const handleResendLog = useCallback(
    (log: WaLog) => {
      void resendLog(log.id).catch(() => undefined);
    },
    [resendLog],
  );

  const colDefs = useMemo(
    () => buildLogColumns({ tManagerUi, onViewLog: setViewLog, onResendLog: handleResendLog, isResending }),
    [tManagerUi, handleResendLog, isResending],
  );

  if (isLoading && sourceLogs.length === 0) {
    return <ManagerCommunicationWhatsappLogsLoadingState />;
  }

  return (
    <div
      className="space-y-6 max-w-7xl mx-auto pb-12"
      data-route-view={_routeQuery.view}
      data-route-id={_routeQuery.id}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
              {tManagerUi('whatsapp_logs')}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
              <ShieldCheck size={13} aria-hidden="true" />
              <span>{tManagerUi('cost_protection_badge')}</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">{tManagerUi('page_subtitle')}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            title={tManagerUi('refresh_logs_title')}
            aria-label={tManagerUi('refresh_logs_title')}
          >
            <RotateCw size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover hover:border-border-focus motion-safe:transition-colors cursor-pointer"
            title={tManagerUi('export_csv_btn')}
          >
            <Download size={13} className="text-text-secondary" aria-hidden="true" />
            <span>{tManagerUi('export_csv_btn')}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover hover:border-border-focus motion-safe:transition-colors cursor-pointer"
            title={tManagerUi('print_audit_title')}
          >
            <Printer size={13} className="text-text-secondary" aria-hidden="true" />
            <span>{tManagerUi('print_btn')}</span>
          </button>
        </div>
      </div>

      <ManagerCommunicationWhatsappLogsKpis
        totalCount={totalCount}
        deliveredCount={deliveredCount}
        sentCount={sentCount}
        failedCount={failedCount}
        tManagerUi={tManagerUi}
      />

      <ManagerCommunicationWhatsappLogsFilterBar
        search={search}
        setSearch={setSearch}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        channelFilter={channelFilter}
        setChannelFilter={setChannelFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        dateFrom={dateFrom}
        setDateFrom={setDateFrom}
        dateTo={dateTo}
        setDateTo={setDateTo}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        tManagerUi={tManagerUi}
      />

      {errorKey && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-danger bg-danger-bg flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-xs text-danger-text font-medium">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{tErrors(errorKey)}</span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex min-h-11 items-center px-3.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            {tErrors('RETRY')}
          </button>
        </div>
      )}

      <ManagerCommunicationWhatsappLogsSectionErrorBoundary
        fallbackTitle={tErrors('MODULE_ERROR')}
        retryLabel={tErrors('RETRY')}
      >
        <div className="rounded-2xl bg-card overflow-hidden border border-border shadow-card">
          {filtered.length === 0 ? (
            <div role="status" aria-live="polite" className="p-8 text-center text-sm text-text-secondary">
              {tManagerUi('no_whatsapp_messages_found')}
            </div>
          ) : (
            <ManagerCommunicationWhatsappLogsNativeTable
              columns={colDefs}
              rows={filtered}
              getRowKey={(row) => row.id}
              labels={{
                previous: tManagerUi('previous_page'),
                next: tManagerUi('next_page'),
                rowsPerPage: tManagerUi('rows_per_page'),
                pageOf: (page, total) => tManagerUi('pagination_page_of', { page, total }),
                range: (start, end, total) => tManagerUi('pagination_showing', { start, end, total }),
                sortBy: (label, direction) => tManagerUi('sort_aria', { label, direction }),
                sortedAsc: tManagerUi('sort_asc'),
                sortedDesc: tManagerUi('sort_desc'),
                unsorted: tManagerUi('sort_unsorted'),
              }}
            />
          )}
        </div>
      </ManagerCommunicationWhatsappLogsSectionErrorBoundary>

      <ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialog
        log={viewLog}
        typeLabel={viewLog ? tManagerUi(viewLog.type) : tManagerUi('whatsapp')}
        statusLabel={viewLog ? tManagerUi(viewLog.status.toLowerCase()) : tManagerUi('sent')}
        typeClassName="bg-surface text-text-primary border-border"
        statusClassName={getStatusBadgeClass(viewLog?.status)}
        onClose={() => setViewLog(null)}
        labels={{
          close: tManagerUi('close'),
          messageDetails: tManagerUi('dialog_message_details'),
          logRecordId: tManagerUi('dialog_record_id', { id: viewLog?.id ?? '' }),
          to: tManagerUi('dialog_to'),
          student: tManagerUi('student'),
          sentAt: tManagerUi('sent_at'),
          messageContent: tManagerUi('message_content'),
          error: tManagerUi('dialog_error_reason'),
          copy: tManagerUi('copy_btn'),
          copyTitle: tManagerUi('copy_title'),
          copiedToast: tManagerUi('toast_copy_success'),
          copyFailedToast: tManagerUi('toast_copy_failed'),
          printMessage: tManagerUi('print_message_btn'),
          printTitle: tManagerUi('print_message_title'),
        }}
      />
    </div>
  );
}
