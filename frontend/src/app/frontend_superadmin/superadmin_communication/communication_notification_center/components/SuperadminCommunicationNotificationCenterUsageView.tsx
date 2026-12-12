'use client';
// RESPONSIBILITY: Display usage tracking, quota monitoring, and delivery rate analytics across Email, SMS, and WhatsApp with Cyber-Luxury styling.
// FLOW: SuperadminCommunicationNotificationCenterMain -> UsageView -> charts & quota meters.

import {
  BarChart3,
  Mail,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useSuperadminUsageAnalyticsQuery } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';

export function SuperadminCommunicationNotificationCenterUsageView() {
  const { data: usage, isLoading } = useSuperadminUsageAnalyticsQuery();

  if (isLoading || !usage) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-[#0c102b]/85 border border-indigo-500/20 flex items-center justify-center text-slate-600 dark:text-slate-400 text-sm shadow-xl">
        <RefreshCw className="w-5 h-5 motion-safe:animate-spin mr-2 text-indigo-600 dark:text-indigo-400" />
        <span>Loading usage and quota analytics…</span>
      </div>
    );
  }

  const channels = [
    {
      channel: 'Email',
      icon: Mail,
      data: usage.channels.email,
      cardBg: 'bg-gradient-to-br from-white dark:from-[#0c1333]/95 via-white dark:via-[#090e28]/90 to-slate-50 dark:to-[#12224d]/85 border-sky-500/30 hover:border-sky-400/50 shadow-slate-200/60 dark:shadow-sky-950/30',
      iconStyle: 'shadow-sky-500/20 bg-sky-500/20 border-sky-500/40 text-sky-400',
      badgeStyle: 'text-sky-700 dark:text-sky-300 bg-sky-500/15 border-sky-500/30',
      blurColor: 'bg-sky-500/15 group-hover:bg-sky-500/25',
      quotaColor: 'bg-gradient-to-r from-sky-500 to-indigo-500',
    },
    {
      channel: 'SMS',
      icon: MessageSquare,
      data: usage.channels.sms,
      cardBg: 'bg-gradient-to-br from-white dark:from-[#1c1408]/95 via-white dark:via-[#1c1408]/90 to-slate-50 dark:to-[#2c200c]/85 border-amber-500/30 hover:border-amber-400/50 shadow-slate-200/60 dark:shadow-amber-950/30',
      iconStyle: 'shadow-amber-500/20 bg-amber-500/20 border-amber-500/40 text-amber-400',
      badgeStyle: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
      blurColor: 'bg-amber-500/15 group-hover:bg-amber-500/25',
      quotaColor: 'bg-gradient-to-r from-amber-500 to-orange-500',
    },
    {
      channel: 'WhatsApp',
      icon: PhoneCall,
      data: usage.channels.whatsapp,
      cardBg: 'bg-gradient-to-br from-white dark:from-[#061e14]/95 via-white dark:via-[#061810]/90 to-slate-50 dark:to-[#0a2e1d]/85 border-emerald-500/30 hover:border-emerald-400/50 shadow-slate-200/60 dark:shadow-emerald-950/30',
      iconStyle: 'shadow-emerald-500/20 bg-emerald-500/20 border-emerald-500/40 text-emerald-400',
      badgeStyle: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
      blurColor: 'bg-emerald-500/15 group-hover:bg-emerald-500/25',
      quotaColor: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0c102b]/85 border border-indigo-500/20 shadow-xl backdrop-blur-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <BarChart3 className="w-4 h-4" />
            </div>
            <span>Communication Quota & Consumption Cockpit ({usage.period})</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Real-time delivery status, provider balance consumption, and monthly transmission quotas.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs text-slate-600 dark:text-slate-400">Overall Delivery Success:</span>
          <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-3 py-1 rounded-full border border-emerald-500/30 shadow-xs">
            {usage.overallDeliveryRate}%
          </span>
        </div>
      </div>

      {/* 3 Channel Quota Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {channels.map(({ channel, icon: Icon, data, cardBg, iconStyle, badgeStyle, blurColor, quotaColor }) => (
          <div
            key={channel}
            className={`group relative overflow-hidden p-5 rounded-2xl border shadow-xl backdrop-blur-md space-y-4 motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01] ${cardBg}`}
            data-testid={`quota-card-${channel.toLowerCase()}`}
          >
            <div className={`pointer-events-none absolute -right-6 -bottom-6 w-28 h-28 rounded-full blur-2xl motion-safe:transition-all motion-safe:duration-500 ${blurColor}`} />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 group-hover:scale-110 shadow-md ${iconStyle}`}>
                  <Icon className="w-5 h-5" strokeWidth={2.3} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{channel}</h3>
                  <p className="text-2xs text-slate-600 dark:text-slate-400">Monthly Transmission Quota</p>
                </div>
              </div>

              <span className={`text-xs font-bold px-2.5 py-1 rounded-full border shadow-xs ${badgeStyle}`}>
                {data.quotaUsedPercent}% used
              </span>
            </div>

            {/* Quota Progress Bar */}
            <div className="space-y-1.5 relative">
              <div className="h-2.5 w-full rounded-full bg-slate-50/80 dark:bg-slate-950/80 border border-indigo-500/20 overflow-hidden p-0.5">
                <div
                  className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(data.quotaUsedPercent)))} rounded-full ${quotaColor} shadow-sm motion-safe:transition-all motion-safe:duration-500`}
                />
              </div>
              <div className="flex items-center justify-between text-2xs text-slate-600 dark:text-slate-400">
                <span><strong className="text-slate-800 dark:text-slate-200">{data.sentCount.toLocaleString()}</strong> sent</span>
                <span>{data.monthlyQuota.toLocaleString()} quota</span>
              </div>
            </div>

            {/* Metrics Breakdown */}
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-indigo-500/20 text-xs relative">
              <div>
                <span className="text-2xs text-slate-600 dark:text-slate-400 block">Delivery Rate</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{data.deliverySuccessRate}%</span>
              </div>
              <div>
                <span className="text-2xs text-slate-600 dark:text-slate-400 block">Failed / Bounced</span>
                <span className="font-bold text-rose-600 dark:text-rose-400">{data.failedCount}</span>
              </div>
              <div className="col-span-2 pt-1.5 border-t border-indigo-500/10 flex items-center justify-between">
                <span className="text-2xs text-slate-600 dark:text-slate-400">Estimated Spend:</span>
                <span className="font-bold text-slate-900 dark:text-white text-xs">
                  ₹{(data.costInMinorUnits / 100).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Daily Volume Summary Table */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#0b0f28]/90 border border-indigo-500/20 shadow-xl backdrop-blur-md space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>7-Day Transmission Activity by Channel</span>
        </h3>

        <div className="w-full overflow-x-auto rounded-xl border border-indigo-500/20 bg-white dark:bg-[#0a0d24]/90">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-indigo-500/25 bg-slate-50/90 dark:bg-slate-950/90 text-2xs text-slate-600 dark:text-slate-400 uppercase tracking-wider font-bold whitespace-nowrap">
              <tr>
                <th className="px-3.5 py-2.5">Date</th>
                <th className="px-3.5 py-2.5">Email</th>
                <th className="px-3.5 py-2.5">SMS</th>
                <th className="px-3.5 py-2.5">WhatsApp</th>
                <th className="px-3.5 py-2.5">Daily Total</th>
                <th className="px-3.5 py-2.5 text-right">Failures</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-500/15">
              {usage.dailyVolume.map((day) => {
                const total = day.email + day.sms + day.whatsapp;
                return (
                  <tr key={day.date} className="hover:bg-indigo-950/20 motion-safe:transition-colors text-slate-800 dark:text-slate-200">
                    <td className="px-3.5 py-2.5 font-bold text-slate-900 dark:text-white">{day.date}</td>
                    <td className="px-3.5 py-2.5 text-sky-600 dark:text-sky-400 font-semibold">{day.email.toLocaleString()}</td>
                    <td className="px-3.5 py-2.5 text-emerald-600 dark:text-emerald-400 font-semibold">{day.sms.toLocaleString()}</td>
                    <td className="px-3.5 py-2.5 text-teal-600 dark:text-teal-400 font-semibold">{day.whatsapp.toLocaleString()}</td>
                    <td className="px-3.5 py-2.5 font-bold text-slate-900 dark:text-white">{total.toLocaleString()}</td>
                    <td className="px-3.5 py-2.5 text-right">
                      <span className="text-rose-600 dark:text-rose-400 font-bold">{day.failures}</span>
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
