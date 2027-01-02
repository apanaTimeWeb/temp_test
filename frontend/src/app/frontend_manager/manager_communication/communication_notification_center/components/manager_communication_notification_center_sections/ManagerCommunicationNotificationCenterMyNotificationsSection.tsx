'use client';
// RESPONSIBILITY: Render manager system alerts feed with category filters, mark-all-read, dismiss, and safe errors.

import { ManagerCommunicationNotificationCenterLoadingState } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/ManagerCommunicationNotificationCenterLoadingState';
import { ManagerCommunicationNotificationCenterAlertCard } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterAlertCard';
import { useManagerMyNotificationsData } from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterData';
import { resolveNotificationCenterErrorMessage } from '@/app/frontend_manager/manager_communication/communication_notification_center/utils/ManagerCommunicationNotificationCenterHelpers';
import { AlertCircle, AlertTriangle, CheckCheck, CheckCircle2, Filter } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type React from 'react';
import { useState } from 'react';

export function ManagerCommunicationNotificationCenterMyNotificationsSection() {
  const tUi = useTranslations('manager.manager_notification_center.ui');
  const tErrors = useTranslations('manager.manager_notification_center.errors');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);
  const {
    notificationList,
    isTruncated,
    totalCount,
    toggleRead,
    markAllRead,
    dismissNotification,
    isLoading,
    isError,
    isMutating,
    errorKey,
    errorMessage,
    refetch,
  } = useManagerMyNotificationsData();

  if (isLoading && notificationList.length === 0) {
    return <ManagerCommunicationNotificationCenterLoadingState />;
  }

  const unreadCount = notificationList.filter((n) => !n.isRead).length;

  const handleToggleRead = (id: string, isRead: boolean, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActionErrorMessage(null);
    void (async () => {
      try {
        await toggleRead(id, isRead);
      } catch (err) {
        setActionErrorMessage(resolveNotificationCenterErrorMessage(err, tErrors, 'UPDATE_FAILED'));
      }
    })();
  };

  const handleMarkAllRead = () => {
    setActionErrorMessage(null);
    void (async () => {
      try {
        await markAllRead();
      } catch (err) {
        setActionErrorMessage(resolveNotificationCenterErrorMessage(err, tErrors, 'CLEAR_FAILED'));
      }
    })();
  };

  const handleDeleteNotification = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActionErrorMessage(null);
    void (async () => {
      try {
        await dismissNotification(id);
        setSelectedNotificationId((prev) => (prev === id ? null : prev));
      } catch (err) {
        setActionErrorMessage(resolveNotificationCenterErrorMessage(err, tErrors, 'DISMISS_FAILED'));
      }
    })();
  };

  const filteredNotifications = notificationList.filter((item) => {
    if (activeCategory === 'unread') return !item.isRead;
    if (activeCategory === 'all') return true;
    return item.category === activeCategory;
  });

  const categoryChips = [
    { id: 'all', label: tUi('chip_all_alerts'), count: notificationList.length, activeClass: 'bg-surface border-border-focus text-text-primary', badgeBorderClass: 'border-border-focus' },
    { id: 'unread', label: tUi('chip_unread'), count: unreadCount, activeClass: 'bg-surface border-border-focus text-text-primary', badgeBorderClass: 'border-border-focus' },
    { id: 'admissions', label: tUi('chip_admissions'), activeClass: 'bg-success-bg border-success text-success-text', badgeBorderClass: 'border-success' },
    { id: 'maintenance', label: tUi('chip_maintenance'), activeClass: 'bg-warning-bg border-warning text-warning-text', badgeBorderClass: 'border-warning' },
    { id: 'security', label: tUi('chip_security'), activeClass: 'bg-danger-bg border-danger text-danger-text', badgeBorderClass: 'border-danger' },
    { id: 'general', label: tUi('general_tag'), activeClass: 'bg-info-bg border-info text-info-text', badgeBorderClass: 'border-info' },
  ];

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-text-primary flex flex-wrap items-center gap-2">
            <span>{tUi('my_system_notifications')}</span>
            {unreadCount > 0 && (
              <span className="text-xs font-extrabold uppercase px-2 py-0.5 rounded-full bg-surface text-text-primary border border-border-focus motion-safe:animate-pulse">
                {tUi('unread_count_badge', { count: unreadCount })}
              </span>
            )}
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">{tUi('my_notifications_subtitle')}</p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={isMutating}
            onClick={handleMarkAllRead}
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold px-3.5 rounded-xl border border-border-focus bg-surface text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-55 self-start sm:self-auto"
          >
            <CheckCheck size={14} aria-hidden="true" />
            <span>{tUi('mark_all_as_read')}</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-xs text-text-secondary font-medium shrink-0 flex items-center gap-1 mr-1">
          <Filter size={12} aria-hidden="true" />
          <span>{tUi('filter_label')}</span>
        </span>
        {categoryChips.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex min-h-11 items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap motion-safe:transition-colors cursor-pointer border ${
                isSelected
                  ? `${cat.activeClass} font-bold`
                  : 'bg-card border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover hover:border-border-focus'
              }`}
            >
              <span>{cat.label}</span>
              {typeof cat.count === 'number' && (
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full border ${
                    isSelected
                      ? `bg-card text-text-primary ${cat.badgeBorderClass}`
                      : 'bg-surface border-border text-text-secondary'
                  }`}
                >
                  {cat.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {isTruncated && (
          <div
            role="status"
            aria-live="polite"
            data-testid="manager-notifications-truncated-banner"
            className="p-3 rounded-xl border border-warning bg-warning-bg flex items-center gap-2 text-xs text-warning-text font-medium"
          >
            <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
            <span>{tUi('truncated_history_banner', { loaded: notificationList.length, total: totalCount })}</span>
          </div>
        )}
        {actionErrorMessage && (
          <div
            role="alert"
            className="p-3 rounded-xl border border-danger bg-danger-bg flex items-center gap-2 text-xs text-danger-text font-medium"
          >
            <AlertCircle size={15} aria-hidden="true" />
            <span>{actionErrorMessage}</span>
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
        ) : filteredNotifications.length === 0 ? (
          <div
            role="status"
            aria-live="polite"
            data-testid="manager-notifications-empty-state"
            className="p-8 text-center rounded-2xl border border-dashed border-border bg-card"
          >
            <CheckCircle2 size={32} className="mx-auto text-success-text mb-2" aria-hidden="true" />
            <h4 className="text-sm font-bold text-text-primary">{tUi('empty_notifications_title')}</h4>
            <p className="text-xs text-text-secondary mt-1">{tUi('empty_notifications_desc')}</p>
          </div>
        ) : (
          filteredNotifications.map((notification) => (
            <ManagerCommunicationNotificationCenterAlertCard
              key={notification.id}
              notification={notification}
              isSelected={selectedNotificationId === notification.id}
              onCardClick={(id) => setSelectedNotificationId(id === selectedNotificationId ? null : id)}
              onToggleRead={handleToggleRead}
              onDelete={handleDeleteNotification}
            />
          ))
        )}
      </div>
    </div>
  );
}
