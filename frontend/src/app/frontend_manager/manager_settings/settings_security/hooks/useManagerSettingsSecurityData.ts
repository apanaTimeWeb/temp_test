'use client';

import { fetchManagerSecuritySettings } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { MANAGER_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.query_keys';
import { EMPTY_MANAGER_PROFILE, EMPTY_TWO_FACTOR_CONFIG } from '@/app/frontend_manager/manager_settings/settings_security/constants/ManagerSettingsSecurityConstants';
import { useManagerSettingsSecurityMutations } from '@/app/frontend_manager/manager_settings/settings_security/hooks/useManagerSettingsSecurityMutations';
import { SecurityApiError, resolveSecurityErrorKey } from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityFormatting';
import type { ManagerActiveSession, ManagerLoginHistoryEntry, ManagerProfileInfo, ManagerTwoFactorConfig } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: ManagerSettingsSecurityMain -> useManagerSettingsSecurityData (TanStack Query v5) -> settings_security API. */
export function useManagerSettingsSecurityData(libraryId?: string) {
  const tErr = useTranslations('manager.manager_settings_security.errors');
  const [profile, setProfile] = useState<ManagerProfileInfo>(EMPTY_MANAGER_PROFILE);
  const [twoFactor, setTwoFactor] = useState<ManagerTwoFactorConfig>(EMPTY_TWO_FACTOR_CONFIG);
  const [activeSessions, setActiveSessions] = useState<ManagerActiveSession[]>([]);
  const [loginHistory, setLoginHistory] = useState<ManagerLoginHistoryEntry[]>([]);

  useEffect(() => {
    try {
      const parsed = getCurrentUser('manager');
      if (parsed) {
        const name = typeof parsed?.displayName === 'string' && parsed.displayName.trim() ? parsed.displayName.trim() : typeof parsed?.name === 'string' && parsed.name.trim() ? parsed.name.trim() : '';
        const email = typeof parsed?.email === 'string' && parsed.email.trim() ? parsed.email.trim() : '';
        const branchName = typeof parsed?.branchName === 'string' && parsed.branchName.trim() ? parsed.branchName.trim() : typeof parsed?.libraryName === 'string' && parsed.libraryName.trim() ? parsed.libraryName.trim() : '';
        setProfile((prev) => ({ ...prev, ...(name ? { name } : {}), ...(email ? { email } : {}), ...(branchName ? { branchName } : {}) }));
      }
    } catch { /* safe fallback */ }
  }, []);

  const applySecurityData = useCallback((d: Record<string, unknown>) => {
    const policy = d.policy && typeof d.policy === 'object' ? (d.policy as Record<string, unknown>) : null;
    const mfaRequired =
      typeof d.mfaRequired === 'boolean'
        ? d.mfaRequired
        : typeof policy?.mfaRequired === 'boolean'
          ? policy.mfaRequired
          : undefined;
    if (d.profile && typeof d.profile === 'object') setProfile((prev) => ({ ...prev, ...(d.profile as Partial<ManagerProfileInfo>) }));
    if (typeof mfaRequired === 'boolean') setTwoFactor((prev) => ({ ...prev, enabled: Boolean(mfaRequired) }));
    if (d.twoFactor && typeof d.twoFactor === 'object') setTwoFactor((prev) => ({ ...prev, ...(d.twoFactor as Partial<ManagerTwoFactorConfig>) }));
    if (Array.isArray(d.activeSessions)) setActiveSessions(d.activeSessions as ManagerActiveSession[]);
    if (Array.isArray(d.loginHistory)) setLoginHistory(d.loginHistory as ManagerLoginHistoryEntry[]);
  }, []);

  const query = useQuery({
    queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.detail(libraryId),
    queryFn: async () => {
      const res = await fetchManagerSecuritySettings();
      if (!res.success) {
        logger.warn('Security settings fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError('Failed to load security settings', res.statusCode, res.errorCode);
      }
      return res.data;
    },
  });

  useEffect(() => {
    if (query.data && typeof query.data === 'object') applySecurityData(query.data);
  }, [query.data, applySecurityData]);

  useEffect(() => {
    if (query.isError) {
      toast.error(tErr(resolveSecurityErrorKey(query.error)), { id: 'manager-security-fetch-error' });
    }
  }, [query.isError, query.error, tErr]);

  const { mfaMutation, revokeSessionMutation, logoutAllMutation } = useManagerSettingsSecurityMutations(
    useCallback((sessionId: string) => setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId)), []),
    useCallback(() => setActiveSessions((prev) => prev.filter((s) => s.isCurrent)), []),
  );

  const updateTwoFactor = useCallback(async (next: ManagerTwoFactorConfig): Promise<boolean> => {
    if (next.enabled !== twoFactor.enabled) {
      if (mfaMutation.isPending) return false;
      try {
        await mfaMutation.mutateAsync(next.enabled);
      } catch {
        return false;
      }
    }
    setTwoFactor(next);
    return true;
  }, [twoFactor.enabled, mfaMutation]);

  const revokeSession = useCallback(async (sessionId: string): Promise<boolean> => {
    if (revokeSessionMutation.isPending) return false;
    try {
      await revokeSessionMutation.mutateAsync(sessionId);
      return true;
    } catch {
      return false;
    }
  }, [revokeSessionMutation]);

  const logoutAllOtherSessions = useCallback(async (): Promise<boolean> => {
    if (logoutAllMutation.isPending) return false;
    try {
      await logoutAllMutation.mutateAsync();
      return true;
    } catch {
      return false;
    }
  }, [logoutAllMutation]);

  return {
    profile,
    twoFactor,
    activeSessions,
    loginHistory,
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    isRevokingSession: revokeSessionMutation.isPending,
    isLoggingOutOthers: logoutAllMutation.isPending,
    updateTwoFactor,
    revokeSession,
    logoutAllOtherSessions,
  };
}
