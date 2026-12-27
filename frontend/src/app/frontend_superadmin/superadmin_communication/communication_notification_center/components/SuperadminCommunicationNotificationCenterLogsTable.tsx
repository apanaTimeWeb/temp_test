'use client';

import { SuperadminCommunicationNotificationCenterPagination } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/components/SuperadminCommunicationNotificationCenterPagination';
// RESPONSIBILITY: Delivery tracking table with delivery status, failure reasons, and 1-click retry with Cyber-Luxury styling.
// FLOW: SuperadminCommunicationNotificationCenterMain -> LogsTable -> Detail drawer / Retry mutation.

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  AlertTriangle,
  CheckCheck,
  Clock,
  Eye,
  Mail,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  useSuperadminNotificationsQuery,
  useRetryNotificationMutation,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';
import { useSuperadminCommunicationNotificationCenterStore } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/state/useSuperadminCommunicationNotificationCenterStore';
import {
  NOTIFICATION_STATUS_CONFIG,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/constants/SuperadminCommunicationNotificationCenterNotificationConstants';
import type { NotificationRecord } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';
import { createIdempotencyKey } from '@/lib/api';

function toLocalIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dt = new Date(trimmed);
  if (Number.isNaN(dt.getTime())) return null;
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function SuperadminCommunicationNotificationCenterLogsTable() {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  const { data: notifications, isLoading, isError, refetch } = useSuperadminNotificationsQuery();
  const { setSelectedNotification } = useSuperadminCommunicationNotificationCenterStore();
  const retryMutation = useRetryNotificationMutation();
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const filteredLogs = useMemo(() => {
    if (!notifications) return [];
    return notifications.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (channelFilter !== 'ALL' && !item.channels.includes(channelFilter as never)) return false;
      if (debouncedSearch.trim()) {
        const q = debouncedSearch.toLowerCase();
        const m1 = item.title.toLowerCase().includes(q);
        const m2 = item.targetRecipient.name.toLowerCase().includes(q);
        const m3 = item.targetAccount?.name.toLowerCase().includes(q) ?? false;
        const m4 = item.failureReason?.toLowerCase().includes(q) ?? false;
        if (!m1 && !m2 && !m3 && !m4) return false;
      }
      if (dateFrom || dateTo) {
        const d = toLocalIsoDate(item.createdAt);
        if (!d) return false;
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
      }
      return true;
    });
  }, [notifications, statusFilter, channelFilter, debouncedSearch, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);

  const paginatedLogs = useMemo(() => {
    return filteredLogs.slice(safePage * pageSize, (safePage + 1) * pageSize);
  }, [filteredLogs, safePage, pageSize]);

  const handleRetry = async (record: NotificationRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    setRetryingId(record.id);
    const idempotencyKey = createIdempotencyKey();
    try {
      await retryMutation.mutateAsync({ id: record.id, idempotencyKey });
    } catch {
      // Error surfaced via mutation onError toast
    } finally {
      setRetryingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 rounded-2xl bg-card border border-border flex items-center justify-center text-text-secondary text-sm shadow-card">
        <RefreshCw className="w-5 h-5 motion-safe:animate-spin mr-2 text-primary-text" aria-hidden="true" />
        <span>{t('LOGS_LOADING')}</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 rounded-2xl bg-danger-bg border border-border text-center space-y-3" role="alert">
        <p className="text-sm font-semibold text-danger-text">{t('LOGS_LOAD_ERROR')}</p>
        <button
          type="button"
          onClick={() => { void refetch(); }}
          className="inline-flex min-h-11 items-center px-4 py-2 rounded-xl bg-surface border border-border text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-all"
        >
          {t('LOGS_RETRY_FETCH')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search & Filter Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl bg-card border border-border shadow-card">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            id="notif-logs-search"
            name="logsSearch"
            maxLength={250}
            type="text"
            aria-label="Search delivery logs"
            placeholder="Search delivery logs by recipient, library, or failure reason..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-11 w-full pl-10 pr-4 py-2.5 rounded-xl bg-input border border-border text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring motion-safe:transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            id="notif-logs-status"
            name="logsStatusFilter"
            aria-label="Filter delivery logs by status"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
            className="min-h-11 px-3 py-2 rounded-xl bg-input border border-border text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="DELIVERED">Delivered</option>
            <option value="SENT">Sent</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
            <option value="BOUNCED">Bounced</option>
          </select>

          <select
            id="notif-logs-channel"
            name="logsChannelFilter"
            aria-label="Filter delivery logs by channel"
            value={channelFilter}
            onChange={(e) => { setChannelFilter(e.target.value); setPage(0); }}
            className="min-h-11 px-3 py-2 rounded-xl bg-input border border-border text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring cursor-pointer"
          >
            <option value="ALL">All Channels</option>
            <option value="EMAIL">Email</option>
            <option value="SMS">SMS</option>
            <option value="WHATSAPP">WhatsApp</option>
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>From</span>
            <input type="date" id="notif-logs-date-from" data-testid="notif-logs-date-from" aria-label="Filter delivery logs date from" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(0); }} className="min-h-11 rounded-xl border border-border bg-input px-2.5 py-2 text-xs font-mono text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring" />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>To</span>
            <input type="date" id="notif-logs-date-to" data-testid="notif-logs-date-to" aria-label="Filter delivery logs date to" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(0); }} className="min-h-11 rounded-xl border border-border bg-input px-2.5 py-2 text-xs font-mono text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring" />
          </label>
          {(dateFrom || dateTo) && (
            <button type="button" data-testid="notif-logs-clear-dates" onClick={() => { setDateFrom(''); setDateTo(''); setPage(0); }} className="min-h-11 rounded-xl border border-border bg-surface-highlight px-2.5 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
              Clear Dates
            </button>
          )}
        </div>
      </div>

      {/* Table Container */}
      <div className="w-full overflow-x-auto rounded-2xl bg-card border border-border shadow-card">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-border bg-surface text-xs uppercase tracking-wider text-text-secondary whitespace-nowrap">
            <tr>
              <th scope="col" className="px-4 py-3.5 font-bold">{t('LOGS_COL_RECIPIENT')}</th>
              <th scope="col" className="px-4 py-3.5 font-bold">{t('LOGS_COL_CATEGORY')}</th>
              <th scope="col" className="px-4 py-3.5 font-bold">{t('LOGS_COL_CHANNELS')}</th>
              <th scope="col" className="px-4 py-3.5 font-bold">{t('LOGS_COL_STATUS')}</th>
              <th scope="col" className="px-4 py-3.5 font-bold">{t('LOGS_COL_DIAGNOSTICS')}</th>
              <th scope="col" className="px-4 py-3.5 font-bold">{t('LOGS_COL_TIMESTAMP')}</th>
              <th scope="col" className="px-4 py-3.5 text-right font-bold">{t('LOGS_COL_ACTIONS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedLogs.map((log) => {
              const statusCfg = NOTIFICATION_STATUS_CONFIG[log.status] ?? NOTIFICATION_STATUS_CONFIG.PENDING;
              const isFailed = log.status === 'FAILED' || log.status === 'BOUNCED';
              const isRetrying = retryingId === log.id;

              return (
                <tr
                  key={log.id}
                  onClick={() => setSelectedNotification(log)}
                  className="hover:bg-surface-hover motion-safe:transition-colors cursor-pointer text-text-primary"
                  data-testid={`log-row-${log.id}`}
                >
                  {/* Recipient & Target */}
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-text-primary text-xs sm:text-sm">{log.targetRecipient.name}</p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {log.targetScope === 'GLOBAL' ? (
                        <span className="text-info-text font-semibold">Global Broadcast</span>
                      ) : (
                        <span className="text-purple-text font-semibold">
                          {log.targetAccount?.name ?? 'Specific Account'}
                        </span>
                      )}
                    </p>
                  </td>

                  {/* Category */}
                  <td className="px-4 py-3.5">
                    <span className="text-xs font-semibold text-text-secondary">
                      {log.category.replace(/_/g, ' ')}
                    </span>
                  </td>

                  {/* Channels */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      {log.channels.map((ch) => (
                        <span
                          key={ch}
                          className="p-1 rounded-md bg-surface border border-border text-text-secondary"
                          title={ch}
                        >
                          {ch === 'EMAIL' && <Mail className="w-3.5 h-3.5 text-info-text" />}
                          {ch === 'SMS' && <MessageSquare className="w-3.5 h-3.5 text-success-text" />}
                          {ch === 'WHATSAPP' && <PhoneCall className="w-3.5 h-3.5 text-primary-text" />}
                        </span>
                      ))}
                    </div>
                  </td>

                  {/* Status Badge */}
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                    >
                      {log.status === 'DELIVERED' && <CheckCheck className="w-3 h-3" />}
                      {log.status === 'SENT' && <Send className="w-3 h-3" />}
                      {log.status === 'PENDING' && <Clock className="w-3 h-3" />}
                      {log.status === 'FAILED' && <AlertTriangle className="w-3 h-3" />}
                      {log.status === 'BOUNCED' && <ShieldAlert className="w-3 h-3" />}
                      <span>{statusCfg.label}</span>
                    </span>
                  </td>

                  {/* Failure Diagnostics */}
                  <td className="px-4 py-3.5 max-w-xs">
                    {isFailed && log.failureReason ? (
                      <div className="text-xs text-danger-text leading-tight">
                        <span className="font-bold text-danger-text">Reason:</span> {log.failureReason}
                        <p className="text-xs text-text-secondary mt-0.5">Retries: {log.retryCount}/{log.maxRetries}</p>
                      </div>
                    ) : (
                      <span className="text-text-secondary text-xs">—</span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 text-xs text-text-secondary whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      {isFailed && (
                        <button type="button" disabled={isRetrying} onClick={(e) => { void handleRetry(log, e); }} className="min-h-11 px-3 py-1.5 rounded-xl bg-danger hover:opacity-90 text-on-danger text-xs font-semibold motion-safe:transition-all flex items-center gap-1.5 cursor-pointer shadow-sm motion-safe:active:scale-95 min-w-20 justify-center" data-testid={`table-retry-btn-${log.id}`}>
                          <RefreshCw className={`w-3 h-3 ${isRetrying ? 'motion-safe:animate-spin' : ''}`} /><span>{isRetrying ? 'Retrying…' : 'Retry'}</span>
                        </button>
                      )}
                      <button type="button" onClick={() => setSelectedNotification(log)} className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-xl text-text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer" title="View Full Timeline" aria-label="View Full Timeline"><Eye className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <SuperadminCommunicationNotificationCenterPagination page={safePage} pageSize={pageSize} totalItems={filteredLogs.length} onPageChange={setPage} onPageSizeChange={(nextSize) => { setPageSize(nextSize); setPage(0); }} itemLabel="notifications" />
      </div>
    </div>
  );
}
