'use client';
// RESPONSIBILITY: Secondary navigation tabs for Notification Center with Cyber-Luxury styling and badge indicators.
// FLOW: User tab click -> state/useSuperadminCommunicationNotificationCenterStore -> active view.

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import {
  BellRing,
  FileText,
  History,
  BarChart3,
  Wallet,
} from 'lucide-react';
import {
  useSuperadminCommunicationNotificationCenterStore,
  type NotificationCenterTab,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/state/useSuperadminCommunicationNotificationCenterStore';
import {
  useSuperadminNotificationsQuery,
  useSuperadminTemplatesQuery,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';

interface TabItem {
  id: NotificationCenterTab;
  label: string;
  icon: typeof BellRing;
  badge?: string | number;
  badgeClass?: string;
}

export function SuperadminCommunicationNotificationCenterTabs() {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  const { activeTab, setActiveTab } = useSuperadminCommunicationNotificationCenterStore();
  const { data: notifications } = useSuperadminNotificationsQuery();
  const { data: templates } = useSuperadminTemplatesQuery();

  // Sync tab with URL search param on mount & change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedTab = params.get('tab');
    if (!requestedTab) return;

    if (requestedTab === 'email' || requestedTab === 'sms') {
      if (activeTab !== 'templates') setActiveTab('templates');
    } else if (requestedTab === 'payment-reminders') {
      if (activeTab !== 'overview') setActiveTab('overview');
    } else {
      const validTabs: NotificationCenterTab[] = ['overview', 'templates', 'logs', 'usage', 'wallet'];
      if (validTabs.includes(requestedTab as NotificationCenterTab) && requestedTab !== activeTab) {
        setActiveTab(requestedTab as NotificationCenterTab);
      }
    }
  }, [setActiveTab, activeTab]);

  const handleTabChange = (tab: NotificationCenterTab) => {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    if (tab === 'overview') {
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('tab', tab);
    }
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  };

  const failedCount = notifications?.filter((n) => n.status === 'FAILED' || n.status === 'BOUNCED').length ?? 0;

  const tabs: TabItem[] = [
    { id: 'overview', label: t('TAB_OVERVIEW'), icon: BellRing },
    {
      id: 'templates',
      label: t('TAB_TEMPLATES'),
      icon: FileText,
      badge: templates?.length ? String(templates.length) : undefined,
    },
    {
      id: 'logs',
      label: t('TAB_LOGS'),
      icon: History,
      badge: failedCount > 0 ? t('TAB_FAILED_BADGE', { count: failedCount }) : undefined,
      badgeClass: 'bg-danger-bg text-danger-text border border-border',
    },
    { id: 'usage', label: t('TAB_USAGE'), icon: BarChart3 },
    { id: 'wallet', label: t('TAB_WALLET'), icon: Wallet, badge: t('TAB_ESCROW_BADGE') },
  ];

  return (
    <div className="w-full overflow-x-auto pb-1">
      <nav
        aria-label={t('TABS_ARIA')}
        className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-card border border-border shadow-card min-w-max"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold motion-safe:transition-all cursor-pointer ${
                isActive
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
              data-testid={`notif-tab-${tab.id}`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-on-primary' : 'text-text-secondary'}`} aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                    tab.badgeClass ?? 'bg-primary-subtle text-primary-text border border-border'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
