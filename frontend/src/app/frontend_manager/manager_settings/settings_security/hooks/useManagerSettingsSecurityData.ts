'use client';

import {
  fetchManagerSecuritySettings,
  revokeManagerSecuritySession,
  revokeOtherManagerSecuritySessions,
  updateManagerSecuritySettings,
} from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { MANAGER_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.query_keys';
import { EMPTY_MANAGER_PROFILE, EMPTY_TWO_FACTOR_CONFIG } from '@/app/frontend_manager/manager_settings/settings_security/constants/ManagerSettingsSecurityConstants';
import type { ManagerActiveSession, ManagerLoginHistoryEntry, ManagerProfileInfo, ManagerTwoFactorConfig } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { createIdempotencyKey } from '@/lib/api';
import { readBrowserStorageItem } from '@/lib/browserStorage';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: ManagerSettingsSecurityMain -> useManagerSettingsSecurityData (TanStack Query v5) -> settings_security API. */
export function useManagerSettingsSecurityData(libraryId?: string) {
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState<ManagerProfileInfo>(EMPTY_MANAGER_PROFILE);
  const [twoFactor, setTwoFactor] = useState<ManagerTwoFactorConfig>(EMPTY_TWO_FACTOR_CONFIG);
  const [activeSessions, setActiveSessions] = useState<ManagerActiveSession[]>([]);
  const [loginHistory, setLoginHistory] = useState<ManagerLoginHistoryEntry[]>([]);
  const mfaKeyRef = useRef<string | null>(null);
  const revokeKeyRef = useRef<string | null>(null);
  const logoutAllKeyRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      const stored = readBrowserStorageItem('user');
      if (stored.available && stored.value) {
        const parsed = JSON.parse(stored.value) as Record<string, unknown>;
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
      if (!res.success) throw new Error(res.message || 'Failed to load security settings');
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (query.data && typeof query.data === 'object') applySecurityData(query.data);
  }, [query.data, applySecurityData]);

  useEffect(() => {
    if (query.isError && query.error) {
      toast.error(query.error instanceof Error ? query.error.message : 'Failed to load security settings', { id: 'manager-security-fetch-error' });
    }
  }, [query.isError, query.error]);

  const mfaMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const key = mfaKeyRef.current ?? createIdempotencyKey();
      mfaKeyRef.current = key;
      const res = await updateManagerSecuritySettings({ mfaRequired: enabled }, key);
      if (!res.success) throw new Error(res.message || 'Failed to update security policy');
      return res.data;
    },
    onSuccess: () => {
      mfaKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
      toast.success('Security policy updated.', { id: 'manager-security-policy-updated' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update security policy', { id: 'manager-security-policy-error' });
    },
  });

  const updateTwoFactor = useCallback(async (next: ManagerTwoFactorConfig): Promise<boolean> => {
    if (next.enabled !== twoFactor.enabled) {
      try {
        mfaKeyRef.current = createIdempotencyKey();
        await mfaMutation.mutateAsync(next.enabled);
      } catch {
        return false;
      }
    }
    setTwoFactor(next);
    return true;
  }, [twoFactor.enabled, mfaMutation]);

  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const key = revokeKeyRef.current ?? createIdempotencyKey();
      revokeKeyRef.current = key;
      const res = await revokeManagerSecuritySession(sessionId, key);
      if (!res.success) throw new Error(res.message || 'Failed to revoke session');
      return res.data;
    },
    onSuccess: (_data, sessionId) => {
      revokeKeyRef.current = null;
      setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId));
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to revoke session', {
        id: 'manager-security-revoke-session-error',
      });
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      const key = logoutAllKeyRef.current ?? createIdempotencyKey();
      logoutAllKeyRef.current = key;
      const res = await revokeOtherManagerSecuritySessions(key);
      if (!res.success) throw new Error(res.message || 'Failed to terminate other sessions');
      return res.data;
    },
    onSuccess: () => {
      logoutAllKeyRef.current = null;
      setActiveSessions((prev) => prev.filter((s) => s.isCurrent));
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to terminate other sessions', {
        id: 'manager-security-logout-all-error',
      });
    },
  });

  const revokeSession = useCallback(async (sessionId: string): Promise<boolean> => {
    try {
      revokeKeyRef.current = createIdempotencyKey();
      await revokeSessionMutation.mutateAsync(sessionId);
      return true;
    } catch {
      return false;
    }
  }, [revokeSessionMutation]);

  const logoutAllOtherSessions = useCallback(async (): Promise<boolean> => {
    try {
      logoutAllKeyRef.current = createIdempotencyKey();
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
