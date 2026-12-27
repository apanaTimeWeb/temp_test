'use client';

import AdminCommunicationWhatsappLogsFilterBar from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsFilterBar';
import AdminCommunicationWhatsappLogsKpis from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsKpis';
import AdminCommunicationWhatsappLogsMobileCards from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsMobileCards';
import { buildAdminCommunicationWhatsappLogColumns } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsTableColumns';
import AdminCommunicationWhatsappLogsViewModal from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsViewModal';
import { useAdminCommunicationWhatsappLogsData } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/hooks/useAdminCommunicationWhatsappLogsData';
import type { AdminCommunicationWhatsappLog } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/types/AdminCommunicationWhatsappLogsTypes';
import {
  exportWhatsappLogsToCsv,
  exportWhatsappLogsToExcel,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/utils/adminCommunicationWhatsappLogsExports';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { DataGrid } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { AlertCircle, AlertTriangle, CheckCircle2, Download, FileSpreadsheet, MessageSquare, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export function AdminCommunicationWhatsappLogsPage() {
  const t = useTranslations('ADMIN_COMMUNICATION');

  const [typeFilter, setTypeFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('typeFilter', 'All');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('statusFilter', 'All');
  const [dispatchModeFilter, setDispatchModeFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('dispatchModeFilter', 'All');
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('search', '');
  const [searchInput, setSearchInput] = useState(search);
  const [dateFrom, setDateFrom] = useAdminApplicationInfrastructureUrlQueryState<string>('dateFrom', '');
  const [dateTo, setDateTo] = useAdminApplicationInfrastructureUrlQueryState<string>('dateTo', '');
  const [urlTablePage, setUrlTablePage] = useAdminApplicationInfrastructureUrlQueryState<string>('tablePage', '0');

  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' } | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const [viewLog, setViewLog] = useState<AdminCommunicationWhatsappLog | null>(null);

  useEffect(() => () => { if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current); }, []);

  const showToast = useCallback((message: string, variant: 'success' | 'error' = 'success') => {
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    setToast({ message, variant });
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimeoutRef.current = null;
    }, 3000);
  }, []);

  const handleRetrySuccess = useCallback((id: string) => {
    setViewLog((prev) => (prev?.id === id ? { ...prev, status: 'Sent', error: '' } : prev));
  }, []);

  const { logs, summary, isLoading, isError, isRetrying, errorMessage, refetch, selectedBranch, isAllBranches, handleRetry } =
    useAdminCommunicationWhatsappLogsData(showToast, handleRetrySuccess, {
      status: statusFilter,
      messageType: typeFilter,
      dispatchMode: dispatchModeFilter,
      dateFrom,
      dateTo,
      search,
    });

  const urlTablePage0 = Math.max(0, parseInt(urlTablePage || '0', 10) || 0);
  const setUrlTablePage0 = useCallback((p: number) => setUrlTablePage(String(p)), [setUrlTablePage]);

  useEffect(() => {
    if (searchInput === search) return;
    const handler = setTimeout(() => {
      setSearch(searchInput);
      setUrlTablePage0(0);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput, search, setSearch, setUrlTablePage0]);

  const branchFilteredLogs = useMemo(() => {
    if (isAllBranches || !selectedBranch) return logs;
    const selectedName = selectedBranch.name.trim().toLowerCase();
    return logs.filter((l) =>
      l.branchId ? l.branchId === selectedBranch.id : l.branch?.trim().toLowerCase() === selectedName,
    );
  }, [isAllBranches, selectedBranch, logs]);

  const visibleLogs = branchFilteredLogs;

  const totalPages = Math.max(1, Math.ceil(visibleLogs.length / 10));
  useEffect(() => {
    if (!isLoading && urlTablePage0 >= totalPages) {
      setUrlTablePage0(0);
    }
  }, [isLoading, urlTablePage0, totalPages, setUrlTablePage0]);

  const copyToClipboard = (text: string) => {
    const translator = t as ((key: string) => string) & { has?: (key: string) => boolean };
    const copyFailedMsg = typeof translator.has === 'function' && translator.has('WHATSAPP_COPY_FAILED')
      ? translator('WHATSAPP_COPY_FAILED')
      : 'Failed to copy message text to clipboard.';
    if (!navigator?.clipboard?.writeText) {
      showToast(copyFailedMsg, 'error');
      return;
    }
    void navigator.clipboard
      .writeText(text)
      .then(() => showToast(t('WHATSAPP_COPIED_TOAST'), 'success'))
      .catch(() => showToast(copyFailedMsg, 'error'));
  };

  const handleExportCsv = () => {
    if (visibleLogs.length === 0) { showToast(t('WHATSAPP_NO_EXPORT')); return; }
    exportWhatsappLogsToCsv(visibleLogs);
    showToast(t('WHATSAPP_EXPORT_CSV_TOAST', { count: visibleLogs.length }));
  };

  const handleExportExcel = () => {
    if (visibleLogs.length === 0) { showToast(t('WHATSAPP_NO_EXPORT')); return; }
    exportWhatsappLogsToExcel(visibleLogs);
    showToast(t('WHATSAPP_EXPORT_EXCEL_TOAST', { count: visibleLogs.length }));
  };

  const hasActiveFilters = typeFilter !== 'All' || statusFilter !== 'All' || dispatchModeFilter !== 'All' || search !== '' || dateFrom !== '' || dateTo !== '';
  const clearAllFilters = () => {
    setTypeFilter('All'); setStatusFilter('All'); setDispatchModeFilter('All');
    setSearch(''); setSearchInput(''); setDateFrom(''); setDateTo(''); setUrlTablePage0(0);
  };

  const colDefs = useMemo(
    () => buildAdminCommunicationWhatsappLogColumns(t, setViewLog, handleRetry),
    [t, handleRetry]
  );

  return (
    <div className="min-h-screen space-y-6">
      {isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage || t('WHATSAPP_LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            data-testid="admin_communication-whatsapp-retry-load"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('WHATSAPP_RETRY_BTN')}</span>
          </button>
        </div>
      )}

      {toast && (
        <div
          data-testid="admin_communication-whatsapp-toast"
          className={`fixed bottom-6 end-6 z-50 rounded-xl border bg-card px-4 py-3 text-xs font-bold shadow-toast flex items-center gap-2 ${toast.variant === 'error' ? 'border-danger text-danger-text' : 'border-success text-text-primary'}`}
          role={toast.variant === 'error' ? 'alert' : 'status'}
          aria-live={toast.variant === 'error' ? 'assertive' : 'polite'}
        >
          {toast.variant === 'error' ? (
            <AlertCircle size={16} className="text-danger-text shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 size={16} className="text-success-text shrink-0" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <AdminCommunicationWhatsappLogsViewModal viewLog={viewLog} isRetrying={isRetrying} onClose={() => setViewLog(null)} onCopy={copyToClipboard} onRetry={handleRetry} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary flex flex-wrap items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-success-bg border border-success flex items-center justify-center text-success-text">
              <MessageSquare size={18} />
            </div>
            <span>{t('WHATSAPP_LOGS_TITLE')}</span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-success-text bg-success-bg border border-success px-2.5 py-0.5 rounded-full">
              <ShieldCheck size={12} />
              {t('WHATSAPP_LIVE_BADGE')}
            </span>
          </h1>
          <p className="mt-0.5 text-xs text-text-secondary">
            {t('WHATSAPP_LOGS_SUBTITLE')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="admin_communication-export-csv-btn"
            onClick={handleExportCsv}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer shadow-card"
          >
            <Download size={14} className="text-text-secondary" />
            <span>{t('WHATSAPP_EXPORT_CSV')}</span>
          </button>
          <button
            type="button"
            data-testid="admin_communication-export-excel-btn"
            onClick={handleExportExcel}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer shadow-card"
          >
            <FileSpreadsheet size={14} />
            <span>{t('WHATSAPP_EXPORT_EXCEL')}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-medium text-success-text">
        <ShieldCheck className="h-4 w-4 text-success-text shrink-0" />
        <span><strong>{t('WHATSAPP_COST_PROTECTION_TITLE')}</strong> {t('WHATSAPP_COST_PROTECTION_DESC')}</span>
      </div>

      <AdminCommunicationWhatsappLogsKpis visibleLogs={visibleLogs} summary={summary} />

      <AdminCommunicationWhatsappLogsFilterBar
        visibleLogs={visibleLogs}
        statusFilter={statusFilter}
        setStatusFilter={(val) => { setStatusFilter(val); setUrlTablePage0(0); }}
        typeFilter={typeFilter}
        setTypeFilter={(val) => { setTypeFilter(val); setUrlTablePage0(0); }}
        dispatchModeFilter={dispatchModeFilter}
        setDispatchModeFilter={(val) => { setDispatchModeFilter(val); setUrlTablePage0(0); }}
        dateFrom={dateFrom}
        setDateFrom={(val) => { setDateFrom(val); setUrlTablePage0(0); }}
        dateTo={dateTo}
        setDateTo={(val) => { setDateTo(val); setUrlTablePage0(0); }}
        searchInput={searchInput}
        setSearchInput={setSearchInput}
        hasActiveFilters={hasActiveFilters}
        clearAllFilters={clearAllFilters}
      />

      <div className="overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-xl">
        {isLoading && visibleLogs.length === 0 ? (
          <div data-testid="admin_communication-whatsapp-loading" role="status" aria-busy="true" aria-label={t('WHATSAPP_LOADING_ARIA')} className="h-48 w-full rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
        ) : visibleLogs.length === 0 ? (
          <div data-testid="admin_communication-page-state-011" className="gap-3 py-16 flex flex-col items-center justify-center text-center">
            <div data-testid="admin_communication-page-state-012" aria-hidden="true" className="text-4xl p-4 rounded-2xl bg-surface border border-border mb-2">
              📱
            </div>
            <p data-testid="admin_communication-page-state-013" className="text-base font-bold text-text-primary max-w-sm">
              {t('WHATSAPP_LOGS_EMPTY_LIVE')}
            </p>
            <p className="text-xs text-text-secondary">{t('WHATSAPP_EMPTY_HINT')}</p>
            {hasActiveFilters && (
              <button
                type="button"
                data-testid="admin_communication-whatsapp-empty-reset"
                onClick={clearAllFilters}
                className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>{t('WHATSAPP_RESET_FILTERS')}</span>
              </button>
            )}
          </div>
        ) : (
          <>
            <AdminCommunicationWhatsappLogsMobileCards
              logs={visibleLogs.slice(urlTablePage0 * 10, (urlTablePage0 + 1) * 10)}
              isRetrying={isRetrying}
              onView={setViewLog}
              onRetry={handleRetry}
            />
            {totalPages > 1 && (
              <div className="mt-3 flex items-center justify-between pt-3 border-t border-border md:hidden">
                <span className="text-xs text-text-secondary tabular-nums">{urlTablePage0 + 1} / {totalPages}</span>
                <div className="flex items-center gap-2">
                  <button type="button" data-testid="admin_communication-whatsapp-mobile-prev" disabled={urlTablePage0 <= 0} onClick={() => setUrlTablePage0(Math.max(0, urlTablePage0 - 1))} aria-label={typeof t.has === 'function' && t.has('WHATSAPP_PREV_PAGE') ? t('WHATSAPP_PREV_PAGE') : 'Previous page'} className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 cursor-pointer">‹</button>
                  <button type="button" data-testid="admin_communication-whatsapp-mobile-next" disabled={urlTablePage0 + 1 >= totalPages} onClick={() => setUrlTablePage0(Math.min(totalPages - 1, urlTablePage0 + 1))} aria-label={typeof t.has === 'function' && t.has('WHATSAPP_NEXT_PAGE') ? t('WHATSAPP_NEXT_PAGE') : 'Next page'} className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 cursor-pointer">›</button>
                </div>
              </div>
            )}
            <div className="hidden md:block min-w-0 overflow-x-auto rounded-xl border border-border bg-surface">
              <DataGrid rowData={visibleLogs} columnDefs={colDefs} rowHeight={48} pagination={true} pageSize={10} page={urlTablePage0} onPageChange={setUrlTablePage0} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
export default AdminCommunicationWhatsappLogsPage;
