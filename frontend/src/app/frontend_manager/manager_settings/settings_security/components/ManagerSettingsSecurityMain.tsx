'use client';

import {
  fetchManagerSecuritySettings,
  updateManagerSecuritySettings,
} from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { readBrowserStorageItem } from '@/lib/browserStorage';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { ShieldCheck } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { ManagerSettingsSecurityActiveSessionsPanel } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityActiveSessionsPanel';
import { ManagerSettingsSecurityHeader } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityHeader';
import { ManagerSettingsSecurityLoginHistoryPanel } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityLoginHistoryPanel';
import { ManagerSettingsSecurityPasswordForm } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityPasswordForm';
import '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityStyles.css';
import { ManagerSettingsSecurityTabs } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityTabs';
import { ManagerSettingsSecurityTwoFactorPanel } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityTwoFactorPanel';
import {
  INITIAL_ACTIVE_SESSIONS,
  INITIAL_LOGIN_HISTORY,
  INITIAL_MANAGER_PROFILE,
  INITIAL_TWO_FACTOR_CONFIG,
} from '@/app/frontend_manager/manager_settings/settings_security/constants/ManagerSettingsSecurityConstants';
import type {
  ManagerActiveSession,
  ManagerSecurityTab,
  ManagerTwoFactorConfig,
} from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';

interface ManagerSettingsSecurityMainProps {
  initialTab?: ManagerSecurityTab;
}

export function ManagerSettingsSecurityMain({ initialTab }: ManagerSettingsSecurityMainProps) {
  const searchParams = useSearchParams();

  const tabFromQuery = searchParams?.get('tab') as ManagerSecurityTab | null;
  const validTabs: ManagerSecurityTab[] = ['password', '2fa', 'sessions', 'history'];

  const initialResolvedTab: ManagerSecurityTab =
    initialTab && validTabs.includes(initialTab)
      ? initialTab
      : tabFromQuery && validTabs.includes(tabFromQuery)
      ? tabFromQuery
      : 'password';

  const isDemoMode = isFrontendDemoModeEnabled();
  const [activeTab, setActiveTab] = useState<ManagerSecurityTab>(initialResolvedTab);
  const [profile, setProfile] = useState(INITIAL_MANAGER_PROFILE);
  useEffect(() => {
    if (isDemoMode) return;
    try {
      const stored = readBrowserStorageItem('user');
      if (stored.available && stored.value) {
        const parsed = JSON.parse(stored.value) as {
          displayName?: unknown;
          name?: unknown;
          email?: unknown;
          branchName?: unknown;
          libraryName?: unknown;
        };
        const resolvedName =
          typeof parsed?.displayName === 'string' && parsed.displayName.trim()
            ? parsed.displayName.trim()
            : typeof parsed?.name === 'string' && parsed.name.trim()
              ? parsed.name.trim()
              : '';
        const resolvedEmail = typeof parsed?.email === 'string' && parsed.email.trim() ? parsed.email.trim() : '';
        const resolvedBranch =
          typeof parsed?.branchName === 'string' && parsed.branchName.trim()
            ? parsed.branchName.trim()
            : typeof parsed?.libraryName === 'string' && parsed.libraryName.trim()
              ? parsed.libraryName.trim()
              : '';
        setProfile((prev) => ({
          ...prev,
          ...(resolvedName ? { name: resolvedName } : {}),
          ...(resolvedEmail ? { email: resolvedEmail } : {}),
          ...(resolvedBranch ? { branchName: resolvedBranch } : {}),
        }));
      }
    } catch {
      // safe fallback
    }
  }, [isDemoMode]);
  const [twoFactor, setTwoFactor] = useState<ManagerTwoFactorConfig>(INITIAL_TWO_FACTOR_CONFIG);
  const [activeSessions, setActiveSessions] = useState<ManagerActiveSession[]>(() => (isDemoMode ? INITIAL_ACTIVE_SESSIONS : []));
  const [loginHistory, setLoginHistory] = useState(() => (isDemoMode ? INITIAL_LOGIN_HISTORY : []));

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerSecuritySettings()
      .then((res) => {
        if (!active || !res.success || !res.data || typeof res.data !== 'object') return;
        const d = res.data as Record<string, unknown>;
        if (typeof d.mfaRequired === 'boolean') {
          setTwoFactor((prev) => ({ ...prev, enabled: Boolean(d.mfaRequired) }));
        }
        if (Array.isArray(d.activeSessions)) {
          setActiveSessions(d.activeSessions as ManagerActiveSession[]);
        }
        if (Array.isArray(d.loginHistory)) {
          setLoginHistory(d.loginHistory as typeof INITIAL_LOGIN_HISTORY);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const handleUpdateTwoFactor = async (next: ManagerTwoFactorConfig) => {
    if (!isDemoMode && next.enabled !== twoFactor.enabled) {
      try {
        await updateManagerSecuritySettings({ mfaRequired: next.enabled });
        toast.success('Security policy updated.');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update security policy');
        return;
      }
    }
    setTwoFactor(next);
  };

  useEffect(() => {
    if (tabFromQuery && validTabs.includes(tabFromQuery)) {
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

  const handleRevokeSession = (sessionId: string) => {
    setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId));
  };

  const handleLogoutAllOtherSessions = () => {
    setActiveSessions((prev) => prev.filter((s) => s.isCurrent));
  };

  return (
    <div className="mgr-page-animate pb-8 space-y-4 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-primary flex items-center gap-2.5 tracking-tight">
            <ShieldCheck className="text-indigo-600 dark:text-indigo-400 shrink-0" size={24} />
            <span>Security & Authentication</span>
          </h1>
          <p className="text-xs text-secondary mt-0.5">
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

      {/* Main Tabbed Container */}
      <div className="rounded-2xl border border-indigo-500/20 bg-card shadow-card overflow-hidden">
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
