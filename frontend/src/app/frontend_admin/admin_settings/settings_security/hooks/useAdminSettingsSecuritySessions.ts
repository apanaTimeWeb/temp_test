'use client';
// DATA FLOW: AdminSecurityPage / AdminSecurityDeviceSessionsPanel -> useAdminSecuritySessions -> admin_settings_security.api.

import {
  ADMIN_SETTINGS_SECURITY_QUERY_KEYS,
  buildSettingsSecurityScopeKey,
  readAdminSecurityQueryScope,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.query_keys';
import {
  fetchAdminSecuritySessions,
  revokeAdminSecuritySession,
  revokeOtherAdminSecuritySessions,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api';
import type { AdminSecuritySessionRecord } from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { toSecurityApiError } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';

export function useAdminSecuritySessions() {
  const scope = readAdminSecurityQueryScope();
  const scopeKey = buildSettingsSecurityScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);
  const canKeep = prevScopeRef.current === scopeKey;
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);

  const queryClient = useQueryClient();
  const revokeSingleKeysRef = useRef<Record<string, string>>({});
  const revokeAllKeyRef = useRef<{ sig: string; key: string } | null>(null);

  const sessionsQuery = useQuery({
    queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.sessions(scope),
    placeholderData: (prev) => (canKeep ? prev : undefined),
    queryFn: async (): Promise<readonly AdminSecuritySessionRecord[]> => {
      const res = await fetchAdminSecuritySessions();
      if (!res.success) throw toSecurityApiError(res, 'Failed to load active sessions');
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  const revokeOneMutation = useMutation({
    mutationFn: async (vars: { sessionId: string; idempotencyKey: string }) => {
      const res = await revokeAdminSecuritySession(vars.sessionId, vars.idempotencyKey);
      if (!res.success) throw toSecurityApiError(res, 'Failed to revoke session');
      return vars.sessionId;
    },
    onSuccess: async (sessionId) => {
      delete revokeSingleKeysRef.current[sessionId];
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.sessionsRoot() }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'settings', 'profile'] }),
      ]);
    },
  });

  const revokeManyMutation = useMutation({
    mutationFn: async (vars: { scope: 'other' | 'all'; idempotencyKey: string }) => {
      const res = await revokeOtherAdminSecuritySessions(vars.idempotencyKey, vars.scope);
      if (!res.success) throw toSecurityApiError(res, 'Failed to terminate sessions');
      return res.data;
    },
    onSuccess: async () => {
      revokeAllKeyRef.current = null;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.sessionsRoot() }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'settings', 'profile'] }),
      ]);
    },
  });

  const isRevoking = revokeOneMutation.isPending || revokeManyMutation.isPending;

  const revokeSession = useCallback(
    async (sessionId: string) => {
      if (isRevoking) return sessionId;
      const key = revokeSingleKeysRef.current[sessionId] ?? (revokeSingleKeysRef.current[sessionId] = createIdempotencyKey());
      return revokeOneMutation.mutateAsync({ sessionId, idempotencyKey: key });
    },
    [isRevoking, revokeOneMutation],
  );

  const revokeSessions = useCallback(
    async (targetScope: 'other' | 'all') => {
      if (isRevoking) return undefined;
      const sig = JSON.stringify({ op: 'REVOKE_ALL', scope: targetScope });
      if (revokeAllKeyRef.current?.sig !== sig) revokeAllKeyRef.current = { sig, key: createIdempotencyKey() };
      return revokeManyMutation.mutateAsync({ scope: targetScope, idempotencyKey: revokeAllKeyRef.current.key });
    },
    [isRevoking, revokeManyMutation],
  );

  return {
    sessions: sessionsQuery.data ?? [],
    isLoading: sessionsQuery.isPending,
    isError: sessionsQuery.isError,
    error: sessionsQuery.error,
    reload: sessionsQuery.refetch,
    isRevoking,
    revokeSession,
    revokeSessions,
  };
}
