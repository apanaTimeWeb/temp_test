'use client';

import { ManagerCommunicationNotificationCenterLoadingState } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/ManagerCommunicationNotificationCenterLoadingState';
import { useNotificationHistoryColumns } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterHistoryColumns';
import { ManagerCommunicationNotificationCenterHistoryInspectModal } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterHistoryInspectModal';
import { ManagerCommunicationNotificationCenterHistoryToolbar } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterHistoryToolbar';
import ManagerCommunicationNotificationCenterNativeTable from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_table_parts/ManagerCommunicationNotificationCenterNativeTable';
import {
  useManagerNotificationHistoryData,
  useManagerSendNotificationMutation,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterData';
import type { ManagerCommunicationNotificationCenterNotificationHistoryRow } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { AlertCircle, Download, Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';

export function ManagerCommunicationNotificationCenterNotificationHistorySection() {
  const tManagerUi = useTranslations('manager.manager_notification_center.ui');
  const { historyRows: historySource, isLoading, isError, error, refetch } = useManagerNotificationHistoryData();
  const resendMutation = useManagerSendNotificationMutation();
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [inspectingRow, setInspectingRow] = useState<ManagerCommunicationNotificationCenterNotificationHistoryRow | null>(null);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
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
  }, [searchQuery, channelFilter, statusFilter, typeFilter, historySource]);

  const hasActiveFilters = searchQuery.trim() !== '' || channelFilter !== 'all' || statusFilter !== 'all' || typeFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setChannelFilter('all');
    setStatusFilter('all');
    setTypeFilter('all');
    toast.info('Filters reset to default', { id: 'manager-notif-history-reset' });
  };

  const handleExportCsv = () => {
    const escapeCsvCell = (value: unknown): string => {
      const text = String(value ?? '');
      const safeText = /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replace(/"/g, '""')}"`;
    };
    const headers = ['Recipient', 'Type', 'Channel', 'Date', 'Status'].map(escapeCsvCell).join(',') + '\n';
    const rows = filteredHistory.map((h) => [h.recipient, h.type, h.channel, h.date, h.status].map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([`\uFEFF${headers}${rows}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `notification_history_${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('Notification history exported to CSV successfully', { id: 'manager-notif-history-export' });
  };

  const handleResend = useCallback(
    async (row: ManagerCommunicationNotificationCenterNotificationHistoryRow, e?: React.MouseEvent) => {
      e?.stopPropagation();
      try {
        await resendMutation.mutateAsync({
          recipient: row.recipient,
          type: row.type,
          channel: row.channel,
          message: row.message || `${row.type} notification resent to ${row.recipient}`,
        });
        toast.success(`Resent notification to ${row.recipient} via ${row.channel}!`, {
          id: `manager-notif-resend-${row.id}`,
        });
      } catch {
        // Error toast handled by mutation
      }
    },
    [resendMutation],
  );

  const columnDefs = useNotificationHistoryColumns({
    onInspectRow: setInspectingRow,
    onResend: handleResend,
  });

  if (isLoading && historySource.length === 0) {
    return <ManagerCommunicationNotificationCenterLoadingState />;
  }

  return (
    <div className="motion-safe:transition-all motion-safe:duration-base h-full flex flex-col space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-text-primary">{tManagerUi('notification_history')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{tManagerUi('log_of_all_manual_and_automated_alerts_sent')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
          <button
            type="button"
            onClick={() => window.print()}
            className="mgr-btn-outline inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold py-2 px-3.5 rounded-xl border border-border bg-card hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            title="Print notification history"
          >
            <Printer size={13} className="text-text-secondary" />
            <span>Print Report</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="mgr-btn-outline inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold py-2 px-3.5 rounded-xl border border-border bg-card hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            title="Export Notification History CSV"
          >
            <Download size={13} className="text-text-secondary" />
            <span>Export CSV</span>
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

      {isError ? (
        <div className="p-4 rounded-xl border border-danger-border bg-danger-bg/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-danger-text">
            <AlertCircle size={16} />
            <span>{error instanceof Error ? error.message : 'Unable to load notification history.'}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="px-3 py-1 rounded-lg border border-border bg-card text-xs font-semibold text-primary hover:bg-surface-hover cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="flex-1 w-full min-h-[22rem] overflow-x-auto rounded-xl border border-border bg-card">
          <ManagerCommunicationNotificationCenterNativeTable
            getRowKey={(row) => row.id}
            rows={filteredHistory}
            columns={columnDefs}
            labels={{ previous: tManagerUi('previous_page'), next: tManagerUi('next_page') }}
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
