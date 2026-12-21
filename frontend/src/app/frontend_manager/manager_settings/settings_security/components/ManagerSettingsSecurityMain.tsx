'use client';

import { ManagerSettingsSecurityActiveSessionsPanel } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityActiveSessionsPanel';
import { ManagerSettingsSecurityHeader } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityHeader';
import { ManagerSettingsSecurityLoginHistoryPanel } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityLoginHistoryPanel';
import { ManagerSettingsSecurityPasswordForm } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityPasswordForm';
import '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityStyles.css';
import { ManagerSettingsSecurityTabs } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityTabs';
import { ManagerSettingsSecurityTwoFactorPanel } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityTwoFactorPanel';
import { useManagerSettingsSecurityData } from '@/app/frontend_manager/manager_settings/settings_security/hooks/useManagerSettingsSecurityData';
import type { ManagerSecurityTab } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { ShieldCheck } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

const VALID_SECURITY_TABS: ManagerSecurityTab[] = ['password', '2fa', 'sessions', 'history'];

interface ManagerSettingsSecurityMainProps {
  initialTab?: ManagerSecurityTab;
}

export function ManagerSettingsSecurityMain({ initialTab }: ManagerSettingsSecurityMainProps) {
  const searchParams = useSearchParams();

  const tabFromQuery = searchParams?.get('tab') as ManagerSecurityTab | null;

  const initialResolvedTab: ManagerSecurityTab =
    initialTab && VALID_SECURITY_TABS.includes(initialTab)
      ? initialTab
      : tabFromQuery && VALID_SECURITY_TABS.includes(tabFromQuery)
      ? tabFromQuery
      : 'password';

  const [activeTab, setActiveTab] = useState<ManagerSecurityTab>(initialResolvedTab);
  const {
    profile,
    twoFactor,
    activeSessions,
    loginHistory,
    isError,
    refetch,
    updateTwoFactor: handleUpdateTwoFactor,
    revokeSession: handleRevokeSession,
    logoutAllOtherSessions: handleLogoutAllOtherSessions,
  } = useManagerSettingsSecurityData();

  useEffect(() => {
    if (tabFromQuery && VALID_SECURITY_TABS.includes(tabFromQuery)) {
      setActiveTab(tabFromQuery);
    }
  }, [tabFromQuery]);

  const handleTabChange = (tab: ManagerSecurityTab) => {
    setActiveTab(tab);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // In SSR or test runners
    }
  };

  return (
    <div className="mgr-page-animate pb-8 space-y-4 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary flex items-center gap-2.5 tracking-tight">
            <ShieldCheck className="text-text-primary shrink-0" size={24} />
            <span>Security & Authentication</span>
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Manage manager password, two-factor authentication, and monitor active device sessions.
          </p>
        </div>
      </div>

      {/* Hero Badge */}
      <ManagerSettingsSecurityHeader
        profile={profile}
        twoFactor={twoFactor}
        activeSessions={activeSessions}
      />

      {isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-bg px-4 py-3 text-xs text-danger"
        >
          <span>Unable to load security settings. Please retry.</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-lg border border-danger/40 bg-card px-3 py-1 font-semibold text-danger hover:opacity-90"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Tabbed Container */}
      <div className="rounded-2xl border border-primary bg-card shadow-card overflow-hidden">
        {/* Tabs */}
        <ManagerSettingsSecurityTabs
          activeTab={activeTab}
          onTabChange={handleTabChange}
          activeSessionsCount={activeSessions.length}
          is2faEnabled={twoFactor.enabled}
        />

        {/* Tab Body */}
        <div className="p-4 sm:p-6">
          {activeTab === 'password' && <ManagerSettingsSecurityPasswordForm />}

          {activeTab === '2fa' && (
            <ManagerSettingsSecurityTwoFactorPanel
              twoFactor={twoFactor}
              onUpdateTwoFactor={handleUpdateTwoFactor}
            />
          )}

          {activeTab === 'sessions' && (
            <ManagerSettingsSecurityActiveSessionsPanel
              sessions={activeSessions}
              onRevokeSession={handleRevokeSession}
              onLogoutAllOtherSessions={handleLogoutAllOtherSessions}
            />
          )}

          {activeTab === 'history' && (
            <ManagerSettingsSecurityLoginHistoryPanel history={loginHistory} />
          )}
        </div>
      </div>
    </div>
  );
}
