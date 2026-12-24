'use client';
// RESPONSIBILITY: Overview view for Notification Center showing KPI metrics, filters, and feed in Cyber-Luxury theme.
// FLOW: SuperadminCommunicationNotificationCenterMain -> Overview -> list & actions.

import { useMemo, useState } from 'react';
import { AlertTriangle, Building2, CheckCircle2, Clock, Globe, HelpCircle, Mail, MessageSquare, PhoneCall, RefreshCw, Send, ShieldAlert, Megaphone } from 'lucide-react';
import { useSuperadminCommunicationNotificationCenterStore } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/state/useSuperadminCommunicationNotificationCenterStore';
import {
  useSuperadminNotificationsQuery,
  useSuperadminUsageAnalyticsQuery,
  useRetryNotificationMutation,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';
import {
  NOTIFICATION_PRIORITY_CONFIG,
  NOTIFICATION_STATUS_CONFIG,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/constants/SuperadminCommunicationNotificationCenterNotificationConstants';
import type { NotificationRecord } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';
import { SuperadminCommunicationNotificationCenterListSkeleton } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/components/SuperadminCommunicationNotificationCenterListSkeleton';
import { SuperadminCommunicationNotificationCenterEmptyState } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/components/SuperadminCommunicationNotificationCenterEmptyState';
import { SuperadminCommunicationNotificationCenterOverviewKpis } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/components/SuperadminCommunicationNotificationCenterOverviewKpis';
import { SuperadminCommunicationNotificationCenterOverviewFilters } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/components/SuperadminCommunicationNotificationCenterOverviewFilters';
import { createIdempotencyKey } from '@/lib/api';

export function SuperadminCommunicationNotificationCenterOverview() {
  const {
    targetScopeFilter,
    setTargetScopeFilter,
    channelFilter,
    setChannelFilter,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    searchQuery,
    setSearchQuery,
    setSelectedNotification,
    resetFilters,
  } = useSuperadminCommunicationNotificationCenterStore();

  const { data: notifications, isLoading, isError, refetch } = useSuperadminNotificationsQuery();
  const { data: usage } = useSuperadminUsageAnalyticsQuery();
  const retryMutation = useRetryNotificationMutation();
  const [retryingId, setRetryingId] = useState<string | null>(null);

  // Client-side filtering
  const filteredNotifications = useMemo(() => {
    if (!notifications) return [];
    return notifications.filter((n) => {
      if (targetScopeFilter !== 'ALL' && n.targetScope !== targetScopeFilter) return false;
      if (channelFilter !== 'ALL' && !n.channels.includes(channelFilter)) return false;
      if (statusFilter !== 'ALL' && n.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && n.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = n.title.toLowerCase().includes(q);
        const matchMsg = n.message.toLowerCase().includes(q);
        const matchRecip = n.targetRecipient.name.toLowerCase().includes(q);
        const matchAcc = n.targetAccount?.name.toLowerCase().includes(q) ?? false;
        if (!matchTitle && !matchMsg && !matchRecip && !matchAcc) return false;
      }
      return true;
    });
  }, [notifications, targetScopeFilter, channelFilter, statusFilter, categoryFilter, searchQuery]);

  const handleRetry = async (notification: NotificationRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    setRetryingId(notification.id);
    const idempotencyKey = createIdempotencyKey();
    try {
      await retryMutation.mutateAsync({ id: notification.id, idempotencyKey });
    } catch {
      // Error surfaced via mutation onError toast
    } finally {
      setRetryingId(null);
    }
  };

  if (isLoading) {
    return <SuperadminCommunicationNotificationCenterListSkeleton />;
  }

  if (isError) {
    return (
      <div className="p-6 rounded-2xl bg-danger-bg border border-border text-center space-y-3" role="alert">
        <p className="text-sm font-semibold text-danger-text">Failed to load notifications feed</p>
        <button
          type="button"
          onClick={() => { void refetch(); }}
          className="inline-flex min-h-11 items-center px-4 py-2 rounded-xl bg-surface border border-border text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-all"
        >
          Retry Fetch
        </button>
      </div>
    );
  }

  const failedCount = notifications?.filter((n) => n.status === 'FAILED' || n.status === 'BOUNCED').length ?? 0;

  return (
    <div className="space-y-6">
      {/* 4 Metric Cards */}
      <SuperadminCommunicationNotificationCenterOverviewKpis
        usage={usage}
        failedCount={failedCount}
      />

      {/* Filter and Search Bar */}
      <SuperadminCommunicationNotificationCenterOverviewFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        targetScopeFilter={targetScopeFilter}
        setTargetScopeFilter={setTargetScopeFilter}
        channelFilter={channelFilter}
        setChannelFilter={setChannelFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        resetFilters={resetFilters}
      />

      {/* Notification Activity Feed */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            Activity Feed ({filteredNotifications.length})
          </h3>
          <span className="text-xs text-text-secondary">Click card to inspect timeline and technical diagnostics</span>
        </div>

        {filteredNotifications.length === 0 ? (
          <SuperadminCommunicationNotificationCenterEmptyState />
        ) : (
          <div className="space-y-3">
            {filteredNotifications.map((n) => {
              const statusCfg = NOTIFICATION_STATUS_CONFIG[n.status] ?? NOTIFICATION_STATUS_CONFIG.SENT;
              const priorityCfg = NOTIFICATION_PRIORITY_CONFIG[n.priority] ?? NOTIFICATION_PRIORITY_CONFIG.NORMAL;
              const isRetrying = retryingId === n.id;

              return (
                <div
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedNotification(n)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedNotification(n);
                    }
                  }}
                  className="p-4 sm:p-5 rounded-2xl bg-card border border-border hover:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4 group"
                  data-testid={`notif-card-${n.id}`}
                >
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div className="p-3 rounded-xl bg-surface border border-border shrink-0 text-text-primary group-hover:bg-primary-subtle group-hover:border-border-focus motion-safe:transition-colors">
                      {n.category === 'ADMIN_INVITATION' && <Send className="w-4 h-4 text-info-text" />}
                      {n.category === 'MAINTENANCE_ALERT' && <Clock className="w-4 h-4 text-warning-text" />}
                      {n.category === 'SYSTEM_OUTAGE_NOTIFICATION' && <AlertTriangle className="w-4 h-4 text-danger-text" />}
                      {n.category === 'SECURITY_ALERT' && <ShieldAlert className="w-4 h-4 text-purple-text" />}
                      {n.category === 'WELCOME_MESSAGE' && <Send className="w-4 h-4 text-success-text" />}
                      {n.category === 'SUBSCRIPTION_EXPIRY_REMINDER' && <Clock className="w-4 h-4 text-warning-text" />}
                      {n.category === 'PAYMENT_REMINDER' && <Clock className="w-4 h-4 text-info-text" />}
                      {n.category === 'FAILED_PAYMENT_NOTIFICATION' && <AlertTriangle className="w-4 h-4 text-danger-text" />}
                      {n.category === 'BRANCH_CREATION_CONFIRMATION' && <CheckCircle2 className="w-4 h-4 text-success-text" />}
                      {n.category === 'PRODUCT_ANNOUNCEMENT' && <Megaphone className="w-4 h-4 text-purple-text" />}
                      {!['ADMIN_INVITATION', 'MAINTENANCE_ALERT', 'SYSTEM_OUTAGE_NOTIFICATION', 'SECURITY_ALERT', 'WELCOME_MESSAGE', 'SUBSCRIPTION_EXPIRY_REMINDER', 'PAYMENT_REMINDER', 'FAILED_PAYMENT_NOTIFICATION', 'BRANCH_CREATION_CONFIRMATION', 'PRODUCT_ANNOUNCEMENT'].includes(n.category) && (
                        <HelpCircle className="w-4 h-4 text-text-secondary" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm sm:text-base text-text-primary group-hover:text-primary-text motion-safe:transition-colors truncate">
                          {n.title}
                        </span>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${priorityCfg.badgeClass}`}>
                          {priorityCfg.label}
                        </span>
                        {n.targetScope === 'GLOBAL' ? (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-info-bg text-info-text border border-border flex items-center gap-1 font-semibold">
                            <Globe className="w-3 h-3" /> Global Broadcast
                          </span>
                        ) : (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-bg text-purple-text border border-border flex items-center gap-1 font-semibold">
                            <Building2 className="w-3 h-3" /> {n.targetAccount?.name ?? 'Account-Specific'}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-text-secondary line-clamp-2 mt-1 leading-relaxed">
                        {n.message}
                      </p>

                      <div className="flex items-center gap-3 text-xs text-text-secondary mt-2 flex-wrap">
                        <span>To: <strong className="text-text-primary font-semibold">{n.targetRecipient.name}</strong></span>
                        <span className="text-border">•</span>
                        <div className="flex items-center gap-1.5">
                          {n.channels.includes('EMAIL') && <span title="Email"><Mail className="w-3.5 h-3.5 text-info-text" /></span>}
                          {n.channels.includes('SMS') && <span title="SMS"><MessageSquare className="w-3.5 h-3.5 text-success-text" /></span>}
                          {n.channels.includes('WHATSAPP') && <span title="WhatsApp"><PhoneCall className="w-3.5 h-3.5 text-primary-text" /></span>}
                        </div>
                        <span className="text-border">•</span>
                        <span>{new Date(n.createdAt).toLocaleDateString()} {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  </div>

                  {/* Status badge & retry button */}
                  <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                    <span className={`text-xs px-3 py-1 rounded-full font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}>
                      {statusCfg.label}
                    </span>

                    {(n.status === 'FAILED' || n.status === 'BOUNCED') && (
                      <button
                        type="button"
                        onClick={(e) => { void handleRetry(n, e); }}
                        disabled={isRetrying}
                        className="min-h-11 px-3.5 py-2 rounded-xl bg-danger hover:opacity-90 text-on-danger font-semibold text-xs shadow-sm motion-safe:active:scale-95 motion-safe:transition-all flex items-center gap-1.5 cursor-pointer"
                        title={n.failureReason ?? 'Retry transmission'}
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'motion-safe:animate-spin' : ''}`} />
                        <span>{isRetrying ? 'Retrying…' : 'Retry'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
