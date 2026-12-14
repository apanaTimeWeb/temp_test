'use client';

import { History,KeyRound,MonitorSmartphone,Shield } from 'lucide-react';
import React from 'react';
import type { ManagerSecurityTab } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';

interface ManagerSettingsSecurityTabsProps {
  activeTab: ManagerSecurityTab;
  onTabChange: (tab: ManagerSecurityTab) => void;
  activeSessionsCount: number;
  is2faEnabled: boolean;
}

export function ManagerSettingsSecurityTabs({
  activeTab,
  onTabChange,
  activeSessionsCount,
  is2faEnabled,
}: ManagerSettingsSecurityTabsProps) {
  const tabs: Array<{
    id: ManagerSecurityTab;
    label: string;
    icon: React.ElementType;
    badge?: string | number;
    badgeVariant?: 'success' | 'warning' | 'neutral';
  }> = [
    {
      id: 'password',
      label: 'Password',
      icon: KeyRound,
    },
    {
      id: '2fa',
      label: 'Two-Factor (2FA)',
      icon: Shield,
      badge: is2faEnabled ? 'ON' : 'OFF',
      badgeVariant: is2faEnabled ? 'success' : 'warning',
    },
    {
      id: 'sessions',
      label: 'Active Sessions',
      icon: MonitorSmartphone,
      badge: activeSessionsCount,
      badgeVariant: 'neutral',
    },
    {
      id: 'history',
      label: 'Login Activity',
      icon: History,
    },
  ];

  return (
    <div className="mgr-sec-tabs-surface border-b px-3 sm:px-5">
      <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto no-scrollbar" aria-label="Security Tabs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`group inline-flex items-center gap-2 border-b-2 py-3 px-3 text-xs sm:text-sm font-semibold motion-safe:transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-primary text-text-primary'
                  : 'border-transparent text-text-secondary hover:border-border hover:text-text-primary'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon
                size={16}
                className={`motion-safe:transition-colors ${
                  isActive ? 'text-text-primary' : 'text-text-secondary group-hover:text-text-primary'
                }`}
              />
              <span>{tab.label}</span>

              {tab.badge !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-micro font-bold ${
                    tab.badgeVariant === 'success'
                      ? 'bg-success-bg text-success'
                      : tab.badgeVariant === 'warning'
                      ? 'bg-warning-bg text-warning'
                      : 'bg-primary-subtle text-text-primary'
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
