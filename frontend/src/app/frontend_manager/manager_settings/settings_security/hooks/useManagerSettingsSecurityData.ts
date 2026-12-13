'use client';

import {
  fetchManagerSecuritySettings,
  updateManagerSecuritySettings,
} from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import {
  EMPTY_MANAGER_PROFILE,
  EMPTY_TWO_FACTOR_CONFIG,
} from '@/app/frontend_manager/manager_settings/settings_security/constants/ManagerSettingsSecurityConstants';
import type {
  ManagerActiveSession,
  ManagerLoginHistoryEntry,
  ManagerProfileInfo,
  ManagerTwoFactorConfig,
} from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { readBrowserStorageItem } from '@/lib/browserStorage';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: ManagerSettingsSecurityMain -> useManagerSettingsSecurityData -> settings_security API. */
export function useManagerSettingsSecurityData() {
  const [profile, setProfile] = useState<ManagerProfileInfo>(EMPTY_MANAGER_PROFILE);
  const [twoFactor, setTwoFactor] = useState<ManagerTwoFactorConfig>(EMPTY_TWO_FACTOR_CONFIG);
  const [activeSessions, setActiveSessions] = useState<ManagerActiveSession[]>([]);
  const [loginHistory, setLoginHistory] = useState<ManagerLoginHistoryEntry[]>([]);

  useEffect(() => {
    try {
      const stored = readBrowserStorageItem('user');
      if (stored.available && stored.value) {
        const parsed = JSON.parse(stored.value) as Record<string, unknown>;
        const name =
          typeof parsed?.displayName === 'string' && parsed.displayName.trim()
            ? parsed.displayName.trim()
            : typeof parsed?.name === 'string' && parsed.name.trim()
              ? parsed.name.trim()
              : '';
        const email = typeof parsed?.email === 'string' && parsed.email.trim() ? parsed.email.trim() : '';
        const branchName =
          typeof parsed?.branchName === 'string' && parsed.branchName.trim()
            ? parsed.branchName.trim()
            : typeof parsed?.libraryName === 'string' && parsed.libraryName.trim()
              ? parsed.libraryName.trim()
              : '';
        setProfile((prev) => ({
          ...prev,
          ...(name ? { name } : {}),
          ...(email ? { email } : {}),
          ...(branchName ? { branchName } : {}),
        }));
      }
    } catch {
      // safe fallback
    }
  }, []);

  const applySecurityData = useCallback((d: Record<string, unknown>) => {
    if (d.profile && typeof d.profile === 'object') {
      setProfile((prev) => ({ ...prev, ...(d.profile as Partial<ManagerProfileInfo>) }));
    }
    if (typeof d.mfaRequired === 'boolean') {
      setTwoFactor((prev) => ({ ...prev, enabled: Boolean(d.mfaRequired) }));
    }
    if (d.twoFactor && typeof d.twoFactor === 'object') {
      setTwoFactor((prev) => ({ ...prev, ...(d.twoFactor as Partial<ManagerTwoFactorConfig>) }));
    }
    if (Array.isArray(d.activeSessions)) {
      setActiveSessions(d.activeSessions as ManagerActiveSession[]);
    }
    if (Array.isArray(d.loginHistory)) {
      setLoginHistory(d.loginHistory as ManagerLoginHistoryEntry[]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchManagerSecuritySettings()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.error || 'Failed to load security settings', { id: 'manager-security-fetch-error' });
          return;
        }
        if (res.data && typeof res.data === 'object') {
          applySecurityData(res.data);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load security settings', { id: 'manager-security-fetch-error' });
        }
      });
    return () => {
      active = false;
    };
  }, [applySecurityData]);

  const updateTwoFactor = useCallback(
    async (next: ManagerTwoFactorConfig) => {
      if (next.enabled !== twoFactor.enabled) {
        try {
          const res = await updateManagerSecuritySettings({ mfaRequired: next.enabled });
          if (!res.success) {
            toast.error(res.error || 'Failed to update security policy', { id: 'manager-security-policy-error' });
            return;
          }
          const fresh = await fetchManagerSecuritySettings();
          if (fresh.success && fresh.data && typeof fresh.data === 'object') {
            applySecurityData(fresh.data);
          }
          toast.success('Security policy updated.', { id: 'manager-security-policy-updated' });
        } catch (err) {
          toast.error(err instanceof Error ? err.message : 'Failed to update security policy', { id: 'manager-security-policy-error' });
          return;
        }
      }
      setTwoFactor(next);
    },
    [twoFactor.enabled, applySecurityData],
  );

  const revokeSession = useCallback((sessionId: string) => {
    setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId));
  }, []);

  const logoutAllOtherSessions = useCallback(() => {
    setActiveSessions((prev) => prev.filter((s) => s.isCurrent));
  }, []);

  return { profile, twoFactor, activeSessions, loginHistory, updateTwoFactor, revokeSession, logoutAllOtherSessions };
}
