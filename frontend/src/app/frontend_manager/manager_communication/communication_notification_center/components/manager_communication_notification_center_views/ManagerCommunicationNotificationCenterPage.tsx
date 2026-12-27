'use client';
// RESPONSIBILITY: Top-level notification center workspace with localized tabs, flyer modal, and error boundaries.

import { ManagerCommunicationNotificationCenterNotificationDraftForm } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_forms/ManagerCommunicationNotificationCenterNotificationDraftForm';
import { ManagerCommunicationNotificationCenterFlyerModal } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerModal';
import { ManagerCommunicationNotificationCenterHubNav } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_views/ManagerCommunicationNotificationCenterHubNav';
import { ManagerCommunicationNotificationCenterMyNotificationsSection } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterMyNotificationsSection';
import { ManagerCommunicationNotificationCenterNotificationHistorySection } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterNotificationHistorySection';
import { ManagerCommunicationNotificationCenterSectionErrorBoundary } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_sections/ManagerCommunicationNotificationCenterSectionErrorBoundary';
import { useManagerMyNotificationsData } from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterData';
import type { ManagerCommunicationNotificationCenterMainProps } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterMainTypes';
import { Bell, History, Printer, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

type ActiveTabId = 'my_notifications' | 'member_notifications' | 'notification_history';

export default function ManagerCommunicationNotificationCenterPage({
  view,
  id,
}: ManagerCommunicationNotificationCenterMainProps) {
  const tUi = useTranslations('manager.manager_notification_center.ui');
  const tErrors = useTranslations('manager.manager_notification_center.errors');
  const [activeTab, setActiveTab] = useState<ActiveTabId>('my_notifications');
  const [isFlyerModalOpen, setIsFlyerModalOpen] = useState(false);
  const { unreadCount, isLoading: isInboxLoading, isError: isInboxError } = useManagerMyNotificationsData();

  const unreadBadge = isInboxError ? '—' : isInboxLoading && unreadCount === 0 ? '…' : String(unreadCount);

  const tabs: Array<{
    id: ActiveTabId;
    labelKey: string;
    icon: typeof Bell;
    badge: string;
    activeClass: string;
    activeIcon: string;
    badgeActiveClass: string;
  }> = [
    {
      id: 'my_notifications',
      labelKey: 'tab_my_notifications',
      icon: Bell,
      badge: unreadBadge,
      activeClass: 'bg-surface border-border-focus text-text-primary',
      activeIcon: 'text-text-primary',
      badgeActiveClass: 'bg-primary border-primary text-on-primary',
    },
    {
      id: 'member_notifications',
      labelKey: 'tab_member_notifications',
      icon: Send,
      badge: tUi('tab_badge_compose'),
      activeClass: 'bg-success-bg border-success text-success-text',
      activeIcon: 'text-success-text',
      badgeActiveClass: 'bg-card border-success text-success-text',
    },
    {
      id: 'notification_history',
      labelKey: 'tab_notification_history',
      icon: History,
      badge: tUi('tab_badge_logs'),
      activeClass: 'bg-info-bg border-info text-info-text',
      activeIcon: 'text-info-text',
      badgeActiveClass: 'bg-card border-info text-info-text',
    },
  ];

  return (
    <div
      className="relative pb-12 space-y-6 max-w-7xl mx-auto"
      data-route-view={view}
      data-route-id={id}
    >
      <ManagerCommunicationNotificationCenterHubNav />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-surface border border-border text-text-primary flex items-center justify-center shrink-0">
              <Bell size={20} aria-hidden="true" />
            </span>
            <span>{tUi('notification_center')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            {tUi('review_notification_history_and_compose_alerts')}
          </p>
        </div>

        {activeTab !== 'member_notifications' && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setIsFlyerModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-xl font-semibold text-on-primary bg-primary border border-primary hover:opacity-90 cursor-pointer text-xs sm:text-sm shadow-card"
              title={tUi('open_flyer_generator_title')}
            >
              <Printer size={15} aria-hidden="true" />
              <span>{tUi('print_noticeboard_flyer_btn')}</span>
            </button>
          </div>
        )}
      </div>

      <div
        role="tablist"
        aria-label={tUi('notification_center')}
        className="flex items-center gap-2.5 overflow-x-auto pb-2 border-b border-border"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`group inline-flex min-h-11 items-center gap-2.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap motion-safe:transition-colors cursor-pointer border ${
                isActive
                  ? `${tab.activeClass} font-bold`
                  : 'bg-card border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover hover:border-border-focus'
              }`}
            >
              <tab.icon
                size={16}
                aria-hidden="true"
                className={
                  isActive
                    ? tab.activeIcon
                    : 'text-text-secondary group-hover:text-text-primary motion-safe:transition-colors'
                }
              />
              <span>{tUi(tab.labelKey)}</span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full border motion-safe:transition-colors ${
                  isActive
                    ? tab.badgeActiveClass
                    : 'bg-surface border-border text-text-secondary group-hover:text-text-primary'
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      <div className="bg-card rounded-2xl p-4 sm:p-6 min-h-96 w-full shadow-card border border-border">
        <ManagerCommunicationNotificationCenterSectionErrorBoundary
          key={activeTab}
          fallbackTitle={tErrors('MODULE_ERROR')}
          retryLabel={tErrors('RETRY')}
        >
          {activeTab === 'my_notifications' && (
            <ManagerCommunicationNotificationCenterMyNotificationsSection />
          )}
          {activeTab === 'member_notifications' && (
            <ManagerCommunicationNotificationCenterNotificationDraftForm />
          )}
          {activeTab === 'notification_history' && (
            <ManagerCommunicationNotificationCenterNotificationHistorySection />
          )}
        </ManagerCommunicationNotificationCenterSectionErrorBoundary>
      </div>

      <ManagerCommunicationNotificationCenterFlyerModal
        isOpen={isFlyerModalOpen}
        onClose={() => setIsFlyerModalOpen(false)}
      />
    </div>
  );
}
