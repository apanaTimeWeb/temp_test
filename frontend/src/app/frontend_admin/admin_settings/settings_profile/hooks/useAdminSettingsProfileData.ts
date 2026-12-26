'use client';

import {
  ADMIN_SETTINGS_PROFILE_QUERY_KEYS,
  buildSettingsProfileScopeKey,
  type AdminSettingsProfileQueryScope,
} from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.query_keys';
import {
  fetchAdminProfile,
  fetchAdminProfileLoginHistory,
  fetchAdminProfileSessions,
  fetchAdminProfileSubscription,
  revokeAdminProfileSession,
} from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.api';
import type {
  AdminProfileLoginHistoryRecord,
  AdminProfileSessionRecord,
  AdminProfileSubscriptionSummary,
} from '@/app/frontend_admin/admin_settings/settings_profile/types/AdminSettingsProfileTypes';
import { toProfileApiError } from '@/app/frontend_admin/admin_settings/settings_profile/utils/resolveAdminSettingsProfileErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef } from 'react';

function useProfileScope(): { scope: AdminSettingsProfileQueryScope; scopeKey: string; canKeep: boolean } {
  const user = getCurrentUser?.('admin') ?? null;
  const role = typeof user?.role === 'string' && user.role ? user.role : 'admin';
  const libraryId = typeof user?.tenantId === 'string' ? user.tenantId : null;
  const userId = typeof user?.id === 'string' ? user.id : null;
  const scope = useMemo(() => ({ role, libraryId, branchId: 'all', userId }), [role, libraryId, userId]);
  const scopeKey = buildSettingsProfileScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);
  const canKeep = prevScopeRef.current === scopeKey;
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);
  return { scope, scopeKey, canKeep };
}

export function useAdminSettingsProfileQuery(enabled = true) {
  const { scope, canKeep } = useProfileScope();
  const profileQuery = useQuery({
    queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.detail(scope),
    placeholderData: (prev) => (canKeep ? prev : undefined),
    enabled,
    queryFn: async () => {
      const res = await fetchAdminProfile();
      if (!res.success || !res.data || typeof res.data !== 'object') {
        if (!res.success) throw toProfileApiError(res, 'Failed to load profile');
        return null;
      }
      return res.data;
    },
  });
  return { profile: profileQuery.data ?? null, isLoading: profileQuery.isPending, isError: profileQuery.isError, error: profileQuery.error, reload: profileQuery.refetch };
}

export function useAdminSettingsProfileRecord(enabled = true) {
  return useAdminSettingsProfileQuery(enabled).profile;
}

export function useAdminSettingsProfileSubscription(enabled = true) {
  const { scope, canKeep } = useProfileScope();
  const subscriptionQuery = useQuery({
    queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.subscription(scope),
    placeholderData: (prev) => (canKeep ? prev : undefined),
    enabled,
    queryFn: async (): Promise<AdminProfileSubscriptionSummary | null> => {
      const res = await fetchAdminProfileSubscription();
      if (!res.success) throw toProfileApiError(res, 'Failed to load subscription details');
      return res.data ?? null;
    },
  });
  return {
    subscription: subscriptionQuery.data ?? null,
    isLoading: subscriptionQuery.isPending,
    isError: subscriptionQuery.isError,
    error: subscriptionQuery.error,
    reload: subscriptionQuery.refetch,
  };
}

export function useAdminSettingsProfileSessions(enabled = true) {
  const { scope, canKeep } = useProfileScope();
  const queryClient = useQueryClient();
  const revokeKeysRef = useRef<Record<string, string>>({});

  const sessionsQuery = useQuery({
    queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.sessions(scope),
    placeholderData: (prev) => (canKeep ? prev : undefined),
    enabled,
    queryFn: async (): Promise<readonly AdminProfileSessionRecord[]> => {
      const res = await fetchAdminProfileSessions();
      if (!res.success) throw toProfileApiError(res, 'Failed to load active sessions');
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (vars: { sessionId: string; idempotencyKey: string }) => {
      const res = await revokeAdminProfileSession(vars.sessionId, vars.idempotencyKey);
      if (!res.success) throw toProfileApiError(res, 'Failed to revoke session');
      return vars.sessionId;
    },
    onSuccess: async (sessionId) => {
      delete revokeKeysRef.current[sessionId];
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.sessionsRoot() });
    },
  });

  const revokeSession = useCallback(async (sessionId: string) => {
    if (revokeMutation.isPending) return sessionId;
    const key = revokeKeysRef.current[sessionId] ?? (revokeKeysRef.current[sessionId] = createIdempotencyKey());
    return revokeMutation.mutateAsync({ sessionId, idempotencyKey: key });
  }, [revokeMutation]);

  return {
    sessions: sessionsQuery.data ?? [],
    isLoading: sessionsQuery.isPending,
    isError: sessionsQuery.isError,
    error: sessionsQuery.error,
    reload: sessionsQuery.refetch,
    isRevoking: revokeMutation.isPending,
    revokeSession,
  };
}

export function useAdminSettingsProfileHistory(enabled = true) {
  const { scope, canKeep } = useProfileScope();
  const historyQuery = useQuery({
    queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.history(scope),
    placeholderData: (prev) => (canKeep ? prev : undefined),
    enabled,
    queryFn: async (): Promise<readonly AdminProfileLoginHistoryRecord[]> => {
      const res = await fetchAdminProfileLoginHistory();
      if (!res.success) throw toProfileApiError(res, 'Failed to load login history');
      return Array.isArray(res.data) ? res.data : [];
    },
  });
  return {
    history: historyQuery.data ?? [],
    isLoading: historyQuery.isPending,
    isError: historyQuery.isError,
    error: historyQuery.error,
    reload: historyQuery.refetch,
  };
}
