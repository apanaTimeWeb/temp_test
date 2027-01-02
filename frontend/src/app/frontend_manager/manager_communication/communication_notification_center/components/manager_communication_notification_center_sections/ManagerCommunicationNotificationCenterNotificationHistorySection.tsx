'use client';
// RESPONSIBILITY: Render notification history table with debounced search, filters, safe CSV export, and resend.

import { ManagerCommunicationNotificationCenterLoadingState } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/ManagerCommunicationNotificationCenterLoadingState';
import { useNotificationHistoryColumns } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterHistoryColumns';
import { ManagerCommunicationNotificationCenterHistoryInspectModal } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterHistoryInspectModal';
import { ManagerCommunicationNotificationCenterHistoryToolbar } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterHistoryToolbar';
import ManagerCommunicationNotificationCenterNativeTable from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_table_parts/ManagerCommunicationNotificationCenterNativeTable';
import { MANAGER_NOTIFICATION_CENTER_LIMITS } from '@/app/frontend_manager/manager_communication/communication_notification_center/constants/ManagerCommunicationNotificationCenterConstants';
import { useManagerNotificationCenterDebounce } from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterDebounce';
import {
  useManagerNotificationHistoryData,
  useManagerSendNotificationMutation,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterQueries';
import type { ManagerCommunicationNotificationCenterNotificationHistoryRow } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { exportNotificationHistoryCsv } from '@/app/frontend_manager/manager_communication/communication_notification_center/utils/ManagerCommunicationNotificationCenterHelpers';
import { AlertCircle, AlertTriangle, Download, Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type React from 'react';
import { useCallback, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export function ManagerCommunicationNotificationCenterNotificationHistorySection() {
  const tUi = useTranslations('manager.manager_notification_center.ui');
  const tErrors = useTranslations('manager.manager_notification_center.errors');
  const { historyRows: historySource, isTruncated, totalCount, isLoading, isError, errorKey, errorMessage, refetch } = useManagerNotificationHistoryData();
  const resendMutation = useManagerSendNotificationMutation();

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useManagerNotificationCenterDebounce(
    searchQuery,
    MANAGER_NOTIFICATION_CENTER_LIMITS.DEBOUNCE_MS,
  );
  const [channelFilter, setChannelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [inspectingRow, setInspectingRow] =
    useState<ManagerCommunicationNotificationCenterNotificationHistoryRow | null>(null);

  const filteredHistory = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return historySource.filter((h) => {
      const matchChannel = channelFilter === 'all' || h.channel.toLowerCase() === channelFilter.toLowerCase();
      const matchStatus = statusFilter === 'all' || h.status.toLowerCase() === statusFilter.toLowerCase();
      const matchType = typeFilter === 'all' || h.type.toLowerCase() === typeFilter.toLowerCase();
      const matchQ =
        !q ||
        h.recipient.toLowerCase().includes(q) ||
        h.type.toLowerCase().includes(q) ||
        h.channel.toLowerCase().includes(q) ||
        h.status.toLowerCase().includes(q);
      return matchChannel && matchStatus && matchType && matchQ;
    });
  }, [debouncedSearch, channelFilter, statusFilter, typeFilter, historySource]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || channelFilter !== 'all' || statusFilter !== 'all' || typeFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setChannelFilter('all');
    setStatusFilter('all');
    setTypeFilter('all');
    toast.info(tUi('toast_filters_reset'), { id: 'manager-notif-history-reset' });
  };

  const handleExportCsv = () => {
    exportNotificationHistoryCsv(filteredHistory);
    toast.success(tUi('toast_history_exported'), { id: 'manager-notif-history-export' });
  };

  const handleResend = useCallback(
    async (row: ManagerCommunicationNotificationCenterNotificationHistoryRow, e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (row.channel === 'In-App') {
        toast.info(tUi('toast_inapp_resend_blocked'), {
          id: `manager-notif-resend-inapp-${row.id}`,
        });
        return;
      }
      try {
        const channel = row.channel;
        await resendMutation.mutateAsync({
          ...(row.branchId ? { branchId: row.branchId } : {}),
          recipient: row.recipient,
          type: row.type,
          channel,
          message: row.message || `${row.type} - ${row.recipient}`,
        });
        toast.success(tUi('toast_notification_resent', { recipient: row.recipient, channel }), {
          id: `manager-notif-resend-${row.id}`,
        });
      } catch {
        // Localized error toast handled by mutation onError
      }
    },
    [resendMutation, tUi],
  );

  const columnDefs = useNotificationHistoryColumns({
    onInspectRow: setInspectingRow,
    onResend: handleResend,
  });

  if (isLoading && historySource.length === 0) {
    return <ManagerCommunicationNotificationCenterLoadingState />;
  }

  return (
    <div className="h-full flex flex-col space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-text-primary">{tUi('notification_history')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{tUi('log_of_all_manual_and_automated_alerts_sent')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 min-h-11 px-3.5 py-2 rounded-xl font-semibold text-text-primary bg-card border border-border hover:bg-surface-hover hover:border-border-focus cursor-pointer text-xs sm:text-sm"
            title={tUi('print_history_title')}
          >
            <Printer size={14} className="text-text-secondary" aria-hidden="true" />
            <span>{tUi('print_report_btn')}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 min-h-11 px-3.5 py-2 rounded-xl font-semibold text-text-primary bg-card border border-border hover:bg-surface-hover hover:border-border-focus cursor-pointer text-xs sm:text-sm"
            title={tUi('export_csv_title')}
          >
            <Download size={14} className="text-text-secondary" aria-hidden="true" />
            <span>{tUi('export_csv_btn')}</span>
          </button>
        </div>
      </div>

      <ManagerCommunicationNotificationCenterHistoryToolbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        channelFilter={channelFilter}
        setChannelFilter={setChannelFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
      />

      {isTruncated && (
        <div
          role="status"
          aria-live="polite"
          data-testid="manager-notification-history-truncated-banner"
          className="p-3 rounded-xl border border-warning bg-warning-bg flex items-center gap-2 text-xs text-warning-text font-medium"
        >
          <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
          <span>{tUi('truncated_history_banner', { loaded: historySource.length, total: totalCount })}</span>
        </div>
      )}

      {isError ? (
        <div
          role="alert"
          className="p-4 rounded-xl border border-danger bg-danger-bg flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-xs text-danger-text font-medium">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMessage || tErrors(errorKey ?? 'LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center px-3.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            {tErrors('RETRY')}
          </button>
        </div>
      ) : (
        <div className="flex-1 w-full min-h-[22rem] overflow-x-auto rounded-xl border border-border bg-card">
          <ManagerCommunicationNotificationCenterNativeTable
            getRowKey={(row) => row.id}
            rows={filteredHistory}
            columns={columnDefs}
            labels={{
              previous: tUi('previous_page'),
              next: tUi('next_page'),
              rowsPerPage: tUi('rows_per_page'),
              pageOf: (page, total) => tUi('pagination_page_of', { page, total }),
              range: (start, end, total) => tUi('pagination_showing', { start, end, total }),
              sortBy: (label, direction) => tUi('sort_aria', { label, direction }),
              sortedAsc: tUi('sort_asc'),
              sortedDesc: tUi('sort_desc'),
              unsorted: tUi('sort_unsorted'),
            }}
          />
        </div>
      )}

      {inspectingRow && (
        <ManagerCommunicationNotificationCenterHistoryInspectModal
          row={inspectingRow}
          onClose={() => setInspectingRow(null)}
          onResend={handleResend}
        />
      )}
    </div>
  );
}
