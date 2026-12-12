'use client';

import '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_styles/ManagerCommunicationNotificationCenterManager_notification_center.css';
import { ManagerCommunicationNotificationCenterAlertCard } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterAlertCard';
import { useManagerMyNotificationsData } from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterData';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { CheckCheck, CheckCircle2, Filter } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useState } from 'react';

export function ManagerCommunicationNotificationCenterMyNotificationsSection() {
  const tManagerUi = useTranslations('manager.manager_notification_center.ui');
  const isDemoMode = isFrontendDemoModeEnabled();
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(isDemoMode ? 'notif-1' : null);
  const { notificationList, toggleRead, markAllRead, dismissNotification } = useManagerMyNotificationsData(isDemoMode);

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
    { id: 'all', label: 'All Alerts', count: notificationList.length, activeClass: 'mnc-chip--indigo-sm', badgeBorderClass: 'border-indigo-500' },
    { id: 'unread', label: 'Unread', count: unreadCount, activeClass: 'mnc-chip--indigo', badgeBorderClass: 'border-indigo-500' },
    { id: 'admissions', label: 'Admissions', activeClass: 'mnc-chip--emerald', badgeBorderClass: 'border-emerald-500' },
    { id: 'maintenance', label: 'Maintenance', activeClass: 'mnc-chip--amber', badgeBorderClass: 'border-amber-500' },
    { id: 'security', label: 'Security', activeClass: 'mnc-chip--rose', badgeBorderClass: 'border-rose-500' },
  ];

  return (
    <div className="motion-safe:transition-all motion-safe:duration-base space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-primary flex items-center gap-2">
            <span>{tManagerUi('my_system_notifications')}</span>
            {unreadCount > 0 && (
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 motion-safe:animate-pulse">
                {unreadCount} New
              </span>
            )}
          </h2>
          <p className="text-xs text-secondary mt-0.5">
            Operational alerts, automated reminders, and system broadcast feeds. Click any box to inspect.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 motion-safe:transition-all cursor-pointer"
            >
              <CheckCheck size={14} />
              <span>Mark all as read</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-xs text-secondary font-medium shrink-0 flex items-center gap-1 mr-1">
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold motion-safe:transition-all cursor-pointer border ${isSelected ? `${cat.activeClass} font-bold` : 'bg-card border-border text-secondary hover:text-primary hover:bg-card hover:border-border-focus'
                }`}
            >
              <span>{cat.label}</span>
              {typeof cat.count === 'number' && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full border ${isSelected ? `bg-white/40 dark:bg-slate-900/40 text-slate-900 dark:text-white ${cat.badgeBorderClass}` : 'bg-surface border-border text-secondary'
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
        {filteredNotifications.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-dashed border-border bg-card">
            <CheckCircle2 size={32} className="mx-auto text-emerald-600 dark:text-emerald-400 mb-2 opacity-80" />
            <h4 className="text-sm font-bold text-primary">No notifications found</h4>
            <p className="text-xs text-secondary mt-1">You are all caught up on system broadcasts.</p>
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
