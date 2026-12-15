'use client';

import { ADMIN_SETTINGS_PROFILE_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.query_keys';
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
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';

export function useAdminSettingsProfileRecord(enabled = true) {
  const profileQuery = useQuery({
    queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.detail(),
    placeholderData: keepPreviousData,
    enabled,
    queryFn: async () => {
      const res = await fetchAdminProfile();
      if (!res.success || !res.data || typeof res.data !== 'object') {
        if (!res.success) throw new Error(res.message || 'Failed to load profile');
        return null;
      }
      return res.data;
    },
  });

  return profileQuery.data ?? null;
}

export function useAdminSettingsProfileSubscription(enabled = true) {
  const subscriptionQuery = useQuery({
    queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.subscription(),
    placeholderData: keepPreviousData,
    enabled,
    queryFn: async (): Promise<AdminProfileSubscriptionSummary | null> => {
      const res = await fetchAdminProfileSubscription();
      if (!res.success) throw new Error(res.message || 'Failed to load subscription details');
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
  const queryClient = useQueryClient();
  const revokeKeysRef = useRef<Record<string, string>>({});

  const sessionsQuery = useQuery({
    queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.sessions(),
    placeholderData: keepPreviousData,
    enabled,
    queryFn: async (): Promise<readonly AdminProfileSessionRecord[]> => {
      const res = await fetchAdminProfileSessions();
      if (!res.success) throw new Error(res.message || 'Failed to load active sessions');
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (vars: { sessionId: string; idempotencyKey: string }) => {
      const res = await revokeAdminProfileSession(vars.sessionId, vars.idempotencyKey);
      if (!res.success) throw new Error(res.message || 'Failed to revoke session');
      return vars.sessionId;
    },
    onSuccess: async (sessionId) => {
      delete revokeKeysRef.current[sessionId];
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.sessions() });
    },
  });

  const revokeSession = useCallback(
    async (sessionId: string) => {
      const key = revokeKeysRef.current[sessionId] ?? (revokeKeysRef.current[sessionId] = createIdempotencyKey());
      return revokeMutation.mutateAsync({ sessionId, idempotencyKey: key });
    },
    [revokeMutation],
  );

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
  const historyQuery = useQuery({
    queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.history(),
    placeholderData: keepPreviousData,
    enabled,
    queryFn: async (): Promise<readonly AdminProfileLoginHistoryRecord[]> => {
      const res = await fetchAdminProfileLoginHistory();
      if (!res.success) throw new Error(res.message || 'Failed to load login history');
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
