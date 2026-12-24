'use client';
// RESPONSIBILITY: Superadmin Notification Center Header with platform quick stats and dispatch CTA in Cyber-Luxury theme.
// FLOW: SuperadminCommunicationNotificationCenterMain -> Header -> Compose modal trigger.

import { useQueryClient } from '@tanstack/react-query';
import { Bell, Mail, MessageSquare, PhoneCall, PlusCircle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSuperadminCommunicationNotificationCenterStore } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/state/useSuperadminCommunicationNotificationCenterStore';
import { useSuperadminUsageAnalyticsQuery } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';
import { SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.query_keys';

export function SuperadminCommunicationNotificationCenterHeader() {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  const queryClient = useQueryClient();
  const { setIsComposeOpen } = useSuperadminCommunicationNotificationCenterStore();
  const { data: usage, isFetching } = useSuperadminUsageAnalyticsQuery();

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-card border border-border shadow-card">
      <div className="flex items-start gap-4">
        <div className="p-3 rounded-2xl bg-primary-subtle border border-border text-primary-text mt-0.5 shrink-0">
          <Bell className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">
              {t('HEADER_TITLE')}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-border shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
              {t('HEADER_BADGE')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-text-secondary mt-1 max-w-2xl leading-relaxed">
            {t('HEADER_SUBTITLE')}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap shrink-0">
        {/* Quick channel statistics pills */}
        <div className="hidden xl:flex items-center gap-3 px-4 py-2 rounded-xl bg-surface border border-border text-xs text-text-secondary tabular-nums">
          <span className="flex items-center gap-1.5 text-info-text font-semibold" title={t('HEADER_EMAIL_TITLE')}>
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{(usage?.channels.email.sentCount ?? 0).toLocaleString()}</span>
          </span>
          <span className="text-border">|</span>
          <span className="flex items-center gap-1.5 text-success-text font-semibold" title={t('HEADER_SMS_TITLE')}>
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{(usage?.channels.sms.sentCount ?? 0).toLocaleString()}</span>
          </span>
          <span className="text-border">|</span>
          <span className="flex items-center gap-1.5 text-primary-text font-semibold" title={t('HEADER_WA_TITLE')}>
            <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{(usage?.channels.whatsapp.sentCount ?? 0).toLocaleString()}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => { void queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.all }); }}
          disabled={isFetching}
          className="inline-flex min-h-11 items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-surface hover:bg-surface-hover text-text-primary border border-border font-semibold text-xs sm:text-sm motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer disabled:opacity-60"
          data-testid="superadmin-notif-refresh-btn"
          title={t('HEADER_REFRESH_TITLE')}
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
          <span>{isFetching ? t('HEADER_REFRESHING') : t('HEADER_REFRESH')}</span>
        </button>

        <button
          type="button"
          onClick={() => setIsComposeOpen(true)}
          className="inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs sm:text-sm motion-safe:active:scale-95 motion-safe:transition-all shadow-sm cursor-pointer min-w-36"
          data-testid="superadmin-notif-compose-btn"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>{t('HEADER_NEW_NOTIFICATION')}</span>
        </button>
      </div>
    </div>
  );
}
