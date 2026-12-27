'use client';
// RESPONSIBILITY: Accessible expandable system alert card with keyboard toggle, read action, and dismiss.

import type { SystemNotificationItem } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { Check, Clock, Eye, EyeOff, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type React from 'react';

interface ManagerCommunicationNotificationCenterAlertCardProps {
  notification: SystemNotificationItem;
  isSelected: boolean;
  onCardClick: (id: string) => void;
  onToggleRead: (id: string, isRead: boolean, e?: React.MouseEvent) => void;
  onDelete: (id: string, e?: React.MouseEvent) => void;
}

export function ManagerCommunicationNotificationCenterAlertCard({
  notification,
  isSelected,
  onCardClick,
  onToggleRead,
  onDelete,
}: ManagerCommunicationNotificationCenterAlertCardProps) {
  const tUi = useTranslations('manager.manager_notification_center.ui');

  return (
    <article
      className={`relative flex flex-col p-4 sm:p-5 rounded-2xl border motion-safe:transition-colors ${
        notification.borderClass
      } ${
        isSelected
          ? `${notification.activeFill} ${notification.activeGlowClass ?? ''}`
          : notification.isRead
            ? 'bg-card border-border opacity-80 hover:opacity-100 hover:border-border-focus'
            : 'bg-card border-border hover:border-border-focus shadow-card'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onCardClick(notification.id)}
          aria-expanded={isSelected}
          className="flex flex-1 items-start gap-3.5 min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-xl"
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${notification.iconBox}`}>
            <notification.icon size={18} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h4
                className={`text-sm sm:text-base ${
                  notification.isRead ? 'text-text-secondary font-medium' : 'text-text-primary font-bold'
                }`}
              >
                {notification.title}
              </h4>
              <span
                className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${notification.badgeClass}`}
              >
                {notification.tag}
              </span>
              {!notification.isRead && (
                <span
                  className="w-2 h-2 rounded-full bg-primary motion-safe:animate-pulse"
                  aria-label={tUi('unread_badge')}
                  title={tUi('unread_badge')}
                />
              )}
            </div>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">{notification.desc}</p>
          </div>
        </button>

        <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary font-medium">
            <Clock size={12} className="opacity-70" aria-hidden="true" />
            <span>{notification.time}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => onToggleRead(notification.id, !notification.isRead, e)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:border-border-focus hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
              title={notification.isRead ? tUi('mark_as_unread') : tUi('mark_as_read')}
              aria-label={notification.isRead ? tUi('mark_as_unread') : tUi('mark_as_read')}
            >
              {notification.isRead ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
            </button>

            {notification.tag !== 'Platform Notice' && (
              <button
                type="button"
                onClick={(e) => onDelete(notification.id, e)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-danger-text hover:border-danger hover:bg-danger-bg motion-safe:transition-colors cursor-pointer"
                title={tUi('dismiss_alert')}
                aria-label={tUi('dismiss_alert')}
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {isSelected && (
        <div className="mt-3.5 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-text-secondary">
            {tUi('status_label')}{' '}
            <strong className={notification.isRead ? 'text-text-secondary' : 'text-text-primary'}>
              {notification.isRead ? tUi('status_read') : tUi('status_active_unread')}
            </strong>
          </span>
          {!notification.isRead && (
            <button
              type="button"
              onClick={(e) => onToggleRead(notification.id, true, e)}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold px-3.5 rounded-lg bg-primary text-on-primary hover:opacity-95 cursor-pointer"
            >
              <Check size={13} aria-hidden="true" />
              <span>{tUi('mark_as_read')}</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}
