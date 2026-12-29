'use client';
// RESPONSIBILITY: Display usage tracking, quota monitoring, and delivery rate analytics across Email, SMS, and WhatsApp with Cyber-Luxury styling.
// FLOW: SuperadminCommunicationNotificationCenterMain -> UsageView -> charts & quota meters.

import { useTranslations } from 'next-intl';
import {
  BarChart3,
  Mail,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useSuperadminUsageAnalyticsQuery } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';
import { superadminCommunicationNotificationCenterFormatCurrency } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/utils/SuperadminCommunicationNotificationCenterFormatCurrency';

export function SuperadminCommunicationNotificationCenterUsageView() {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  const { data: usage, isLoading, isError, refetch } = useSuperadminUsageAnalyticsQuery();

  if (isError) {
    return (
      <div className="p-6 rounded-2xl bg-danger-bg border border-border text-center space-y-3" role="alert">
        <p className="text-sm font-semibold text-danger-text">{t('USAGE_LOAD_ERROR')}</p>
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

  if (isLoading || !usage) {
    return (
      <div className="p-8 rounded-2xl bg-card border border-border flex items-center justify-center text-text-secondary text-sm shadow-card">
        <RefreshCw className="w-5 h-5 motion-safe:animate-spin mr-2 text-primary-text" aria-hidden="true" />
        <span>{t('USAGE_LOADING')}</span>
      </div>
    );
  }

  const channels = [
    {
      channel: 'Email',
      icon: Mail,
      data: usage.channels.email,
      iconStyle: 'bg-info-bg border-border text-info-text',
      badgeStyle: 'text-info-text bg-info-bg border-border',
      quotaColor: 'bg-info',
    },
    {
      channel: 'SMS',
      icon: MessageSquare,
      data: usage.channels.sms,
      iconStyle: 'bg-warning-bg border-border text-warning-text',
      badgeStyle: 'text-warning-text bg-warning-bg border-border',
      quotaColor: 'bg-warning',
    },
    {
      channel: 'WhatsApp',
      icon: PhoneCall,
      data: usage.channels.whatsapp,
      iconStyle: 'bg-success-bg border-border text-success-text',
      badgeStyle: 'text-success-text bg-success-bg border-border',
      quotaColor: 'bg-success',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl sm:rounded-3xl bg-card border border-border shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-text-primary flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary-subtle border border-border text-primary-text">
              <BarChart3 className="w-4 h-4" />
            </div>
            <span>Communication Quota & Consumption Cockpit ({usage.period})</span>
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            Real-time delivery status, provider balance consumption, and monthly transmission quotas.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs text-text-secondary">Overall Delivery Success:</span>
          <span className="text-sm font-bold text-success-text bg-success-bg px-3 py-1 rounded-full border border-border shadow-xs">
            {usage.overallDeliveryRate}%
          </span>
        </div>
      </div>

      {/* 3 Channel Quota Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {channels.map(({ channel, icon: Icon, data, iconStyle, badgeStyle, quotaColor }) => (
          <div
            key={channel}
            className="group relative overflow-hidden p-5 rounded-2xl border border-border bg-card shadow-card space-y-4 motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]"
            data-testid={`quota-card-${channel.toLowerCase()}`}
          >
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 ${iconStyle}`}>
                  <Icon className="w-5 h-5" strokeWidth={2.3} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text-primary">{channel}</h3>
                  <p className="text-xs text-text-secondary">Monthly Transmission Quota</p>
                </div>
              </div>

              <span className={`text-xs font-bold px-2.5 py-1 rounded-full border shadow-xs ${badgeStyle}`}>
                {data.quotaUsedPercent}% used
              </span>
            </div>

            {/* Quota Progress Bar */}
            <div className="space-y-1.5 relative">
              <div
                role="progressbar"
                aria-label={`${channel} quota usage`}
                aria-valuenow={Math.max(0, Math.min(100, Math.round(data.quotaUsedPercent)))}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2.5 w-full rounded-full bg-surface border border-border overflow-hidden p-0.5"
              >
                <div
                  style={{ width: `${Math.max(0, Math.min(100, Math.round(data.quotaUsedPercent)))}%` }}
                  className={`h-full rounded-full ${quotaColor} motion-safe:transition-all motion-safe:duration-500`}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-text-secondary">
                <span><strong className="text-text-primary">{data.sentCount.toLocaleString()}</strong> sent</span>
                <span>{data.monthlyQuota.toLocaleString()} quota</span>
              </div>
            </div>

            {/* Metrics Breakdown */}
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-border text-xs relative">
              <div>
                <span className="text-xs text-text-secondary block">Delivery Rate</span>
                <span className="font-bold text-success-text">{data.deliverySuccessRate}%</span>
              </div>
              <div>
                <span className="text-xs text-text-secondary block">Failed / Bounced</span>
                <span className="font-bold text-danger-text">{data.failedCount}</span>
              </div>
              <div className="col-span-2 pt-1.5 border-t border-border flex items-center justify-between">
                <span className="text-xs text-text-secondary">Estimated Spend:</span>
                <span className="font-bold text-text-primary text-xs">
                  {superadminCommunicationNotificationCenterFormatCurrency(data.costInMinorUnits)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Daily Volume Summary Table */}
      <div className="p-5 rounded-2xl bg-card border border-border shadow-card space-y-4">
        <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-primary-text" />
          <span>7-Day Transmission Activity by Channel</span>
        </h3>

        <div className="w-full overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-card text-xs text-text-secondary uppercase tracking-wider font-bold whitespace-nowrap">
              <tr>
                <th scope="col" className="px-3.5 py-2.5">{t('USAGE_COL_DATE')}</th>
                <th scope="col" className="px-3.5 py-2.5">{t('USAGE_COL_EMAIL')}</th>
                <th scope="col" className="px-3.5 py-2.5">{t('USAGE_COL_SMS')}</th>
                <th scope="col" className="px-3.5 py-2.5">{t('USAGE_COL_WHATSAPP')}</th>
                <th scope="col" className="px-3.5 py-2.5">{t('USAGE_COL_TOTAL')}</th>
                <th scope="col" className="px-3.5 py-2.5 text-right">{t('USAGE_COL_FAILURES')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {usage.dailyVolume.map((day) => {
                const total = day.email + day.sms + day.whatsapp;
                return (
                  <tr key={day.date} className="hover:bg-surface-hover motion-safe:transition-colors text-text-primary">
                    <td className="px-3.5 py-2.5 font-bold text-text-primary">{day.date}</td>
                    <td className="px-3.5 py-2.5 text-info-text font-semibold">{day.email.toLocaleString()}</td>
                    <td className="px-3.5 py-2.5 text-success-text font-semibold">{day.sms.toLocaleString()}</td>
                    <td className="px-3.5 py-2.5 text-primary-text font-semibold">{day.whatsapp.toLocaleString()}</td>
                    <td className="px-3.5 py-2.5 font-bold text-text-primary">{total.toLocaleString()}</td>
                    <td className="px-3.5 py-2.5 text-right">
                      <span className="text-danger-text font-bold">{day.failures}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
