'use client';

import { ManagerCommunicationNotificationCenterLoadingState } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/ManagerCommunicationNotificationCenterLoadingState';
import '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_styles/ManagerCommunicationNotificationCenterManager_notification_center.css';
import { ManagerCommunicationNotificationCenterAlertCard } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterAlertCard';
import { useManagerMyNotificationsData } from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterData';
import { AlertCircle, CheckCheck, CheckCircle2, Filter } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useState } from 'react';

export function ManagerCommunicationNotificationCenterMyNotificationsSection() {
  const tManagerUi = useTranslations('manager.manager_notification_center.ui');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(null);
  const {
    notificationList,
    toggleRead,
    markAllRead,
    dismissNotification,
    isLoading,
    isError,
    error,
    refetch,
  } = useManagerMyNotificationsData();

  if (isLoading && notificationList.length === 0) {
    return <ManagerCommunicationNotificationCenterLoadingState />;
  }

  const unreadCount = notificationList.filter((n) => !n.isRead).length;

  const handleToggleRead = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    void toggleRead(id);
  };

  const handleMarkAllRead = () => {
    void markAllRead();
  };

  const handleDeleteNotification = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    dismissNotification(id);
    if (selectedNotificationId === id) {
      setSelectedNotificationId(null);
    }
  };

  const filteredNotifications = notificationList.filter((item) => {
    if (activeCategory === 'unread') return !item.isRead;
    if (activeCategory === 'all') return true;
    return item.category === activeCategory;
  });

  const CATEGORY_CHIPS = [
    { id: 'all', label: 'All Alerts', count: notificationList.length, activeClass: 'mnc-chip--indigo-sm', badgeBorderClass: 'border-primary' },
    { id: 'unread', label: 'Unread', count: unreadCount, activeClass: 'mnc-chip--indigo', badgeBorderClass: 'border-primary' },
    { id: 'admissions', label: 'Admissions', activeClass: 'mnc-chip--emerald', badgeBorderClass: 'border-success' },
    { id: 'maintenance', label: 'Maintenance', activeClass: 'mnc-chip--amber', badgeBorderClass: 'border-warning' },
    { id: 'security', label: 'Security', activeClass: 'mnc-chip--rose', badgeBorderClass: 'border-danger' },
  ];

  return (
    <div className="motion-safe:transition-all motion-safe:duration-base space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-text-primary flex items-center gap-2">
            <span>{tManagerUi('my_system_notifications')}</span>
            {unreadCount > 0 && (
              <span className="text-micro font-extrabold uppercase px-2 py-0.5 rounded-full bg-primary-soft text-text-primary border border-primary motion-safe:animate-pulse">
                {unreadCount} New
              </span>
            )}
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Operational alerts, automated reminders, and system broadcast feeds. Click any box to inspect.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border border-primary bg-primary-soft text-text-primary hover:bg-primary-soft motion-safe:transition-all cursor-pointer"
            >
              <CheckCheck size={14} />
              <span>Mark all as read</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-xs text-text-secondary font-medium shrink-0 flex items-center gap-1 mr-1">
          <Filter size={12} />
          <span>Filter:</span>
        </span>
        {CATEGORY_CHIPS.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold motion-safe:transition-all cursor-pointer border ${isSelected ? `${cat.activeClass} font-bold` : 'bg-card border-border text-text-secondary hover:text-text-primary hover:bg-card hover:border-border-focus'
                }`}
            >
              <span>{cat.label}</span>
              {typeof cat.count === 'number' && (
                <span
                  className={`text-micro px-1.5 py-0.2 rounded-full border ${isSelected ? `bg-card text-text-primary ${cat.badgeBorderClass}` : 'bg-surface border-border text-text-secondary'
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
        {isError ? (
          <div className="p-4 rounded-xl border border-danger-border bg-danger-bg/60 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-danger-text">
              <AlertCircle size={16} />
              <span>{error instanceof Error ? error.message : 'Unable to load system notifications.'}</span>
            </div>
            <button
              type="button"
              onClick={() => void refetch()}
              className="px-3 py-1 rounded-lg border border-border bg-card text-xs font-semibold text-primary hover:bg-surface-hover cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-dashed border-border bg-card">
            <CheckCircle2 size={32} className="mx-auto text-success mb-2 opacity-80" />
            <h4 className="text-sm font-bold text-text-primary">No notifications found</h4>
            <p className="text-xs text-text-secondary mt-1">You are all caught up on system broadcasts.</p>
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
