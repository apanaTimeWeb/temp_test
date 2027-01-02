'use client';

import { fetchManagerSecuritySettings } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { MANAGER_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.query_keys';
import { EMPTY_MANAGER_PROFILE, EMPTY_TWO_FACTOR_CONFIG } from '@/app/frontend_manager/manager_settings/settings_security/constants/ManagerSettingsSecurityConstants';
import { useManagerSettingsSecurityMutations } from '@/app/frontend_manager/manager_settings/settings_security/hooks/useManagerSettingsSecurityMutations';
import type { ManagerSettingsSecurityPayload } from '@/app/frontend_manager/manager_settings/settings_security/schemas/ManagerSettingsSecurityApiSchema';
import {
  SecurityApiError, resolveSafeSecurityErrorMessage, resolveSecurityErrorKey,
} from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityFormatting';
import type {
  ManagerActiveSession, ManagerLoginHistoryEntry, ManagerPasswordPolicyRule,
  ManagerProfileInfo, ManagerSecurityAlertItem, ManagerSecurityPolicyInfo, ManagerTwoFactorConfig,
} from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { toast } from '@/lib/toast';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

const PAGE_LIMIT = 50;

/** DATA FLOW: ManagerSettingsSecurityMain -> useManagerSettingsSecurityData (TanStack Query v5) -> settings_security API. */
export function useManagerSettingsSecurityData(libraryId?: string) {
  const tErr = useTranslations('manager.manager_settings_security.errors');
  const [profile, setProfile] = useState<ManagerProfileInfo>(EMPTY_MANAGER_PROFILE);
  const [twoFactor, setTwoFactor] = useState<ManagerTwoFactorConfig>(EMPTY_TWO_FACTOR_CONFIG);
  const [orgMfaRequired, setOrgMfaRequired] = useState(false);
  const [policy, setPolicy] = useState<ManagerSecurityPolicyInfo | null>(null);
  const [passwordPolicy, setPasswordPolicy] = useState<ManagerPasswordPolicyRule | null>(null);
  const [recentAlerts, setRecentAlerts] = useState<ManagerSecurityAlertItem[]>([]);
  const [activeSessions, setActiveSessions] = useState<ManagerActiveSession[]>([]);
  const [activeSessionsTotal, setActiveSessionsTotal] = useState(0);
  const [loginHistory, setLoginHistory] = useState<ManagerLoginHistoryEntry[]>([]);
  const [loginHistoryTotal, setLoginHistoryTotal] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [sessionPage, setSessionPage] = useState(1);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [scope, setScope] = useState<{ libraryId?: string; branchId: string | null; userId: string; role: string }>({
    libraryId, branchId: null, userId: 'active-manager', role: 'manager',
  });

  useEffect(() => {
    try {
      const parsed = getCurrentUser('manager');
      if (!parsed) return;
      const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
      const name = str(parsed.displayName) || str(parsed.name);
      const email = str(parsed.email);
      const branchName = str(parsed.branchName) || str(parsed.libraryName);
      setProfile((prev) => ({ ...prev, ...(name ? { name } : {}), ...(email ? { email } : {}), ...(branchName ? { branchName } : {}) }));
      setScope({
        libraryId: libraryId ?? (str(parsed.libraryId) || undefined),
        branchId: str(parsed.branchId) || null,
        userId: str(parsed.id) || 'active-manager',
        role: str(parsed.role) || 'manager',
      });
    } catch { /* safe fallback */ }
  }, [libraryId]);

  const applySecurityData = useCallback((d: ManagerSettingsSecurityPayload) => {
    if (d.profile) setProfile((prev) => ({ ...prev, ...d.profile }));
    if (typeof d.mfaRequired === 'boolean') setOrgMfaRequired(d.mfaRequired);
    else if (d.policy) setOrgMfaRequired(d.policy.mfaRequired);
    if (d.policy) setPolicy(d.policy);
    if (d.passwordPolicy) setPasswordPolicy(d.passwordPolicy);
    if (Array.isArray(d.recentAlerts)) setRecentAlerts(d.recentAlerts);
    if (d.twoFactor) {
      const next = d.twoFactor;
      setTwoFactor((prev) => ({
        ...prev, ...next,
        secretKey: !next.enabled && prev.secretKey ? prev.secretKey : next.secretKey,
        qrPayload: !next.enabled && prev.qrPayload ? prev.qrPayload : next.qrPayload,
      }));
    }
    if (Array.isArray(d.activeSessions)) {
      setActiveSessions(d.activeSessions);
      setActiveSessionsTotal(d.activeSessionsTotal ?? d.activeSessions.length);
    }
    if (Array.isArray(d.loginHistory)) {
      setLoginHistory(d.loginHistory);
      setLoginHistoryTotal(d.loginHistoryTotal ?? d.loginHistory.length);
    }
  }, []);

  const query = useQuery({
    queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.detail(scope.libraryId, scope.branchId, scope.userId, scope.role, historyPage, PAGE_LIMIT, sessionPage, PAGE_LIMIT),
    queryFn: async () => {
      const res = await fetchManagerSecuritySettings({ page: historyPage, limit: PAGE_LIMIT, sessionPage, sessionLimit: PAGE_LIMIT });
      if (!res.success) {
        logger.warn('Security settings fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError(res.message ?? '', res.statusCode, res.errorCode);
      }
      return res.data;
    },
  });

  useEffect(() => { if (query.data) applySecurityData(query.data); }, [query.data, applySecurityData]);
  useEffect(() => {
    if (!query.isError) return;
    const e = query.error instanceof SecurityApiError ? query.error : undefined;
    const fallback = tErr(resolveSecurityErrorKey(query.error));
    toast.error(resolveSafeSecurityErrorMessage(e?.message, e?.statusCode, e?.errorCode, fallback), { id: 'manager-security-fetch-error' });
  }, [query.isError, query.error, tErr]);

  const { setupMfaMutation, verifyMfaMutation, disableMfaMutation, revokeSessionMutation, logoutAllMutation } =
    useManagerSettingsSecurityMutations(
      useCallback((sessionId: string) => setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId)), []),
      useCallback(() => setActiveSessions((prev) => prev.filter((s) => s.isCurrent)), []),
    );

  const startMfaSetup = useCallback(async () => {
    if (setupMfaMutation.isPending) return null;
    try { const d = await setupMfaMutation.mutateAsync(); setTwoFactor((p) => ({ ...p, secretKey: d.secretKey, qrPayload: d.qrPayload })); return d; } catch { return null; }
  }, [setupMfaMutation]);
  const verifyAndEnableMfa = useCallback(async (totpCode: string) => {
    if (verifyMfaMutation.isPending) return false;
    try {
      const d = await verifyMfaMutation.mutateAsync(totpCode);
      setBackupCodes(Array.isArray(d.backupCodes) ? d.backupCodes : []);
      setTwoFactor((p) => ({ ...p, enabled: true, secretKey: '', qrPayload: '', backupCodesRemaining: d.backupCodes?.length ?? p.backupCodesRemaining }));
      return true;
    } catch { return false; }
  }, [verifyMfaMutation]);
  const disableMfa = useCallback(async (totpCode?: string) => {
    if (disableMfaMutation.isPending) return false;
    try { await disableMfaMutation.mutateAsync(totpCode); setBackupCodes([]); setTwoFactor((p) => ({ ...p, enabled: false, secretKey: '', qrPayload: '', backupCodesRemaining: 0, lastVerified: undefined })); return true; } catch { return false; }
  }, [disableMfaMutation]);

  const clearBackupCodes = useCallback(() => setBackupCodes([]), []);
  const revokeSession = useCallback(async (sessionId: string) => {
    if (revokeSessionMutation.isPending) return false;
    try { await revokeSessionMutation.mutateAsync(sessionId); return true; } catch { return false; }
  }, [revokeSessionMutation]);
  const logoutAllOtherSessions = useCallback(async () => {
    if (logoutAllMutation.isPending) return false;
    try { await logoutAllMutation.mutateAsync(); return true; } catch { return false; }
  }, [logoutAllMutation]);

  return {
    profile, twoFactor, backupCodes, clearBackupCodes, orgMfaRequired, policy, passwordPolicy, recentAlerts,
    activeSessions, activeSessionsTotal, loginHistory, loginHistoryTotal, historyPage, setHistoryPage,
    historyLimit: PAGE_LIMIT, sessionPage, setSessionPage, sessionLimit: PAGE_LIMIT,
    isLoading: query.isPending, isError: query.isError, error: query.error, refetch: query.refetch,
    isSettingUpMfa: setupMfaMutation.isPending, isVerifyingMfa: verifyMfaMutation.isPending,
    isDisablingMfa: disableMfaMutation.isPending, isRevokingSession: revokeSessionMutation.isPending,
    isLoggingOutOthers: logoutAllMutation.isPending, startMfaSetup, verifyAndEnableMfa, disableMfa, revokeSession, logoutAllOtherSessions,
  };
}
