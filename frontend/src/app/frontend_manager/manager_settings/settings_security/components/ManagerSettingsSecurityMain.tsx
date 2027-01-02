'use client';

import { ManagerSettingsSecurityActiveSessionsPanel } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityActiveSessionsPanel';
import { ManagerSettingsSecurityErrorBoundary } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityErrorBoundary';
import { ManagerSettingsSecurityHeader } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityHeader';
import { ManagerSettingsSecurityLoadingState } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityLoadingState';
import { ManagerSettingsSecurityLoginHistoryPanel } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityLoginHistoryPanel';
import { ManagerSettingsSecurityPasswordForm } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityPasswordForm';
import { ManagerSettingsSecurityPolicyAlertsCard } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityPolicyAlertsCard';
import '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityStyles.css';
import { ManagerSettingsSecurityTabs } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityTabs';
import { ManagerSettingsSecurityTwoFactorPanel } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityTwoFactorPanel';
import { useManagerSettingsSecurityData } from '@/app/frontend_manager/manager_settings/settings_security/hooks/useManagerSettingsSecurityData';
import {
  SecurityApiError,
  resolveSafeSecurityErrorMessage,
  resolveSecurityErrorKey,
} from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityFormatting';
import type { ManagerSecurityTab } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

const VALID_SECURITY_TABS: ManagerSecurityTab[] = ['password', '2fa', 'sessions', 'history'];

interface ManagerSettingsSecurityMainProps {
  initialTab?: ManagerSecurityTab;
}

function ManagerSettingsSecurityContent({ initialTab }: ManagerSettingsSecurityMainProps) {
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const tErr = useTranslations('manager.manager_settings_security.errors');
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
    profile, twoFactor, backupCodes, clearBackupCodes, orgMfaRequired, policy, passwordPolicy, recentAlerts, activeSessions, activeSessionsTotal, loginHistory, loginHistoryTotal,
    historyPage, setHistoryPage, historyLimit, sessionPage, setSessionPage, sessionLimit,
    isLoading, isError, error, refetch,
    isSettingUpMfa, isVerifyingMfa, isDisablingMfa,
    startMfaSetup, verifyAndEnableMfa, disableMfa,
    revokeSession, logoutAllOtherSessions,
  } = useManagerSettingsSecurityData();

  useEffect(() => {
    if (tabFromQuery && VALID_SECURITY_TABS.includes(tabFromQuery)) setActiveTab(tabFromQuery);
  }, [tabFromQuery]);

  const handleTabChange = (tab: ManagerSecurityTab) => {
    setActiveTab(tab);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    } catch { /* SSR or test runner */ }
  };

  if (isLoading && !policy && activeSessions.length === 0 && loginHistory.length === 0) {
    return <ManagerSettingsSecurityLoadingState />;
  }

  const totalSessionsDisplay = activeSessionsTotal > activeSessions.length ? activeSessionsTotal : activeSessions.length;

  return (
    <div data-testid="manager_settings_security-page" className="mgr-page-animate pb-8 space-y-4 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-text-primary flex items-center gap-2.5 tracking-tight">
            <ShieldCheck className="text-text-primary shrink-0" size={24} />
            <span>{tUi('title')}</span>
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">{tUi('subtitle')}</p>
        </div>
      </div>

      <ManagerSettingsSecurityHeader
        profile={profile}
        twoFactor={twoFactor}
        orgMfaRequired={orgMfaRequired}
        activeSessions={activeSessions}
        activeSessionsTotal={totalSessionsDisplay}
      />

      {isError && (
        <div
          role="alert"
          data-testid="manager_settings_security-error-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <span>
            {resolveSafeSecurityErrorMessage(
              error instanceof SecurityApiError ? error.message : undefined,
              error instanceof SecurityApiError ? error.statusCode : undefined,
              error instanceof SecurityApiError ? error.errorCode : undefined,
              tErr(resolveSecurityErrorKey(error)),
            )}
          </span>
          <button
            type="button"
            data-testid="manager_settings_security-btn-retry"
            onClick={() => void refetch()}
            className="min-h-11 rounded-lg border border-danger bg-card px-3 py-1 font-semibold text-danger-text hover:opacity-90 cursor-pointer"
          >
            {tErr('RETRY')}
          </button>
        </div>
      )}

      <ManagerSettingsSecurityPolicyAlertsCard policy={policy} recentAlerts={recentAlerts} />

      <div className="rounded-2xl border border-primary bg-card shadow-card overflow-hidden">
        <ManagerSettingsSecurityTabs
          activeTab={activeTab}
          onTabChange={handleTabChange}
          activeSessionsCount={totalSessionsDisplay}
          is2faEnabled={twoFactor.enabled}
        />

        <div className="p-4 sm:p-6">
          {activeTab === 'password' && <ManagerSettingsSecurityPasswordForm passwordPolicy={passwordPolicy} />}

          {activeTab === '2fa' && (
            <ManagerSettingsSecurityTwoFactorPanel
              twoFactor={twoFactor}
              backupCodes={backupCodes}
              onClearBackupCodes={clearBackupCodes}
              isSettingUpMfa={isSettingUpMfa}
              isVerifyingMfa={isVerifyingMfa}
              isDisablingMfa={isDisablingMfa}
              onStartSetup={startMfaSetup}
              onVerifyAndEnable={verifyAndEnableMfa}
              onDisable={disableMfa}
            />
          )}

          {activeTab === 'sessions' && (
            <ManagerSettingsSecurityActiveSessionsPanel
              sessions={activeSessions}
              totalCount={totalSessionsDisplay}
              serverPage={sessionPage}
              serverLimit={sessionLimit}
              onServerPageChange={setSessionPage}
              onRevokeSession={revokeSession}
              onLogoutAllOtherSessions={logoutAllOtherSessions}
            />
          )}

          {activeTab === 'history' && (
            <ManagerSettingsSecurityLoginHistoryPanel
              history={loginHistory}
              serverTotal={loginHistoryTotal}
              serverPage={historyPage}
              serverLimit={historyLimit}
              onServerPageChange={setHistoryPage}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function ManagerSettingsSecurityMain(props: ManagerSettingsSecurityMainProps) {
  return (
    <ManagerSettingsSecurityErrorBoundary>
      <ManagerSettingsSecurityContent initialTab={props.initialTab} />
    </ManagerSettingsSecurityErrorBoundary>
  );
}
