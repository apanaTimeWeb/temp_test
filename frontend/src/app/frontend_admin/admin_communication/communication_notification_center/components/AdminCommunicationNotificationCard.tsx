'use client';
// RESPONSIBILITY: Renders a single notification row with category badge, priority pill, and mark-read action.

import type { AdminCommunicationNotification } from '@/app/frontend_admin/admin_communication/communication_notification_center/types/AdminCommunicationNotificationCenterTypes';
import { isSafeAdminNotificationLink } from '@/app/frontend_admin/admin_communication/communication_notification_center/utils/AdminCommunicationNotificationCenterUtils';
import {
  Armchair,
  ArrowUpRight,
  Bell,
  Building2,
  CalendarDays,
  Check,
  Clock,
  IndianRupee,
  Loader2,
  PhoneCall,
  Trash2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

const CATEGORY_ICON_CONFIG = {
  Finance: { box: 'border-success bg-success-bg text-success-text', Icon: IndianRupee, labelKey: 'FILTER_FINANCE' },
  CRM: { box: 'border-info bg-info-bg text-info-text', Icon: PhoneCall, labelKey: 'FILTER_CRM' },
  Operations: { box: 'border-warning bg-warning-bg text-warning-text', Icon: Armchair, labelKey: 'FILTER_OPERATIONS' },
  Attendance: { box: 'border-purple-text bg-purple-bg text-purple-text', Icon: CalendarDays, labelKey: 'FILTER_ATTENDANCE' },
  General: { box: 'border-border bg-surface text-text-secondary', Icon: Bell, labelKey: 'FILTER_GENERAL' },
  'Platform Notice': { box: 'border-info bg-info-bg text-info-text', Icon: Bell, labelKey: 'FILTER_PLATFORM_NOTICE' },
} as const;

export function AdminCommunicationNotificationCard({
  notification: n,
  isMarking = false,
  onMarkRead,
  onDismiss,
}: {
  notification: AdminCommunicationNotification;
  isMarking?: boolean;
  onMarkRead: (id: string) => void;
  onDismiss?: (id: string) => void;
}) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const matchedCfg = CATEGORY_ICON_CONFIG[n.category as keyof typeof CATEGORY_ICON_CONFIG];
  const cfg = matchedCfg ?? { box: 'border-primary bg-info-bg text-primary-text', Icon: Bell, labelKey: null };
  const Icon = cfg.Icon;
  const titleLabel = n.titleText ?? (n.titleKey ? t(n.titleKey) : '—');
  const categoryLabel = cfg.labelKey ? t(cfg.labelKey) : n.category;
  const dismissAriaLabel = titleLabel && titleLabel !== '—'
    ? `${t('NOTIFICATION_DISMISS_TITLE')}: ${titleLabel}`
    : t('NOTIFICATION_DISMISS_TITLE');

  return (
    <div
      className={`group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-4 rounded-xl border motion-safe:transition-all motion-safe:duration-200 ${
        !n.read ? 'border-info bg-card shadow-sm hover:border-primary' : 'border-border bg-surface opacity-85 hover:opacity-100 hover:bg-card'
      }`}
    >
      {!n.read && <div aria-hidden="true" className="absolute start-0 top-3 bottom-3 w-1 rounded-e-full bg-primary" />}

      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1 ps-1">
        <div className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 shadow-card ${cfg.box}`}>
          <Icon size={18} strokeWidth={2.2} aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 break-words text-sm font-bold text-text-primary">{titleLabel}</span>
            <span
              data-testid={`admin_communication-notification-priority-${n.id}`}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold border ${
                n.priority === 'High' || n.priority === 'Urgent'
                  ? 'border-danger bg-danger-bg text-danger-text'
                  : n.priority === 'Low'
                    ? 'border-border bg-surface text-text-secondary'
                    : 'border-warning bg-warning-bg text-warning-text'
              }`}
            >
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${n.priority === 'High' || n.priority === 'Urgent' ? 'bg-danger motion-safe:animate-pulse' : n.priority === 'Low' ? 'bg-text-secondary' : 'bg-warning'}`} />
              <span>{n.priority === 'Urgent' ? t('PRIORITY_URGENT') : n.priority === 'High' ? t('PRIORITY_HIGH') : n.priority === 'Low' ? t('PRIORITY_LOW') : t('PRIORITY_MEDIUM')}</span>
            </span>
            <span className="inline-flex items-center text-xs font-medium text-text-secondary bg-surface border border-border px-2 py-0.5 rounded-full">{categoryLabel}</span>
            {!n.read && (
              <span data-testid={`admin_communication-notification-new-${n.id}`} className="inline-flex items-center gap-1 rounded-full border border-info bg-info-bg px-2 py-0.5 text-xs font-bold text-info-text">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary motion-safe:animate-ping" />
                {t('NOTIFICATION_CENTER_NEW')}
              </span>
            )}
            {n.branch && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary border border-border bg-surface px-2 py-0.5 rounded-full">
                <Building2 size={10} aria-hidden="true" className="text-text-secondary" />
                <span>{n.branch}</span>
              </span>
            )}
          </div>
          <p className="break-words text-xs text-text-secondary leading-relaxed pe-2">{n.descriptionText ?? (n.descriptionKey ? t(n.descriptionKey) : '—')}</p>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
        <div className="flex items-center gap-1.5 text-xs text-text-secondary">
          <Clock size={12} aria-hidden="true" className="text-text-secondary" />
          <span className="font-mono text-xs">{n.timeText ?? (n.timeKey ? t(n.timeKey) : '—')}</span>
        </div>
        {isSafeAdminNotificationLink(n.link) && (
          <Link
            href={n.link}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            title={t('NOTIFICATION_CENTER_GO_TO_PAGE')}
          >
            <span>{t('NOTIFICATION_OPEN_LINK')}</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        )}
        <button
          type="button"
          onClick={() => onMarkRead(n.id)}
          disabled={isMarking}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all shadow-card cursor-pointer disabled:cursor-default disabled:opacity-60 ${
            !n.read ? 'border-info bg-info-bg text-info-text hover:border-primary' : 'border-border bg-surface text-text-secondary hover:border-primary hover:text-text-primary'
          }`}
          title={!n.read ? t('NOTIFICATION_MARK_READ_TITLE') : (typeof t.has === 'function' && t.has('NOTIFICATION_MARK_UNREAD_TITLE') ? t('NOTIFICATION_MARK_UNREAD_TITLE') : 'Mark as unread')}
        >
          {isMarking ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
          <span>{!n.read ? t('NOTIFICATION_MARK_READ') : (typeof t.has === 'function' && t.has('NOTIFICATION_MARK_UNREAD') ? t('NOTIFICATION_MARK_UNREAD') : 'Mark Unread')}</span>
        </button>
        {onDismiss && (
          <button
            type="button"
            onClick={() => onDismiss(n.id)}
            data-testid={`admin_communication-notification-dismiss-${n.id}`}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-danger-text hover:bg-danger-bg hover:border-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
            title={dismissAriaLabel}
            aria-label={dismissAriaLabel}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
