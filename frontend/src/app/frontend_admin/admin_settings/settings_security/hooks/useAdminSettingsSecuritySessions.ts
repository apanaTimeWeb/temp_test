'use client';
// DATA FLOW: AdminSecurityPage / AdminSecurityDeviceSessionsPanel -> useAdminSecuritySessions -> admin_settings_security.api.

import { ADMIN_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.query_keys';
import {
  fetchAdminSecuritySessions,
  revokeAdminSecuritySession,
  revokeOtherAdminSecuritySessions,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api';
import type { AdminSecuritySessionRecord } from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';

export function useAdminSecuritySessions() {
  const queryClient = useQueryClient();
  const revokeSingleKeysRef = useRef<Record<string, string>>({});
  const revokeAllKeyRef = useRef<string | null>(null);

  const sessionsQuery = useQuery({
    queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.sessions(),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<readonly AdminSecuritySessionRecord[]> => {
      const res = await fetchAdminSecuritySessions();
      if (!res.success) throw new Error(res.message || 'Failed to load active sessions');
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  const revokeOneMutation = useMutation({
    mutationFn: async (vars: { sessionId: string; idempotencyKey: string }) => {
      const res = await revokeAdminSecuritySession(vars.sessionId, vars.idempotencyKey);
      if (!res.success) throw new Error(res.message || 'Failed to revoke session');
      return vars.sessionId;
    },
    onSuccess: async (sessionId) => {
      delete revokeSingleKeysRef.current[sessionId];
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.sessions() });
    },
  });

  const revokeManyMutation = useMutation({
    mutationFn: async (vars: { scope: 'other' | 'all'; idempotencyKey: string }) => {
      const res = await revokeOtherAdminSecuritySessions(vars.idempotencyKey, vars.scope);
      if (!res.success) throw new Error(res.message || 'Failed to terminate sessions');
      return res.data;
    },
    onSuccess: async () => {
      revokeAllKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.sessions() });
    },
  });

  const revokeSession = useCallback(
    async (sessionId: string) => {
      const key = revokeSingleKeysRef.current[sessionId] ?? (revokeSingleKeysRef.current[sessionId] = createIdempotencyKey());
      return revokeOneMutation.mutateAsync({ sessionId, idempotencyKey: key });
    },
    [revokeOneMutation],
  );

  const revokeSessions = useCallback(
    async (scope: 'other' | 'all') => {
      const key = revokeAllKeyRef.current ?? (revokeAllKeyRef.current = createIdempotencyKey());
      return revokeManyMutation.mutateAsync({ scope, idempotencyKey: key });
    },
    [revokeManyMutation],
  );

  return {
    sessions: sessionsQuery.data ?? [],
    isLoading: sessionsQuery.isPending,
    isError: sessionsQuery.isError,
    error: sessionsQuery.error,
    reload: sessionsQuery.refetch,
    isRevoking: revokeOneMutation.isPending || revokeManyMutation.isPending,
    revokeSession,
    revokeSessions,
  };
}
