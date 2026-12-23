// RESPONSIBILITY: TanStack Query v5 hook managing per-user security detail & mutations inside users_directory (<=150L).
// FLOW: SuperadminUsersDirectorySecurityModal -> useSuperadminUsersDirectorySecurity -> security API -> backend controller.

import { useCallback, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory.query_keys';
import {
  fetchDirectoryUserSecurity,
  forcePasswordResetDirectoryUser,
  lockDirectoryUser,
  resetDirectoryUserMfa,
  revokeAllDirectoryUserSessions,
  revokeDirectoryUserSession,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/api/superadmin_users_directory_security.api';

const TOAST_PREFIX = 'superadmin:superadmin_users:users_directory:security';

export function useSuperadminUsersDirectorySecurity(userId: string | null) {
  const queryClient = useQueryClient();
  const keysRef = useRef<Map<string, string>>(new Map());
  const getKey = useCallback((slot: string) => {
    const existing = keysRef.current.get(slot);
    if (existing) return existing;
    const next = createIdempotencyKey();
    keysRef.current.set(slot, next);
    return next;
  }, []);
  const clearKey = useCallback((slot: string) => { keysRef.current.delete(slot); }, []);

  const detailQueryKey = userId ? ([...SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS.all, 'security', userId] as const) : (['disabled'] as const);
  const securityQuery = useQuery({
    queryKey: detailQueryKey,
    queryFn: () => fetchDirectoryUserSecurity(userId!),
    enabled: Boolean(userId),
  });

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS.all });
  }, [queryClient]);

  const lockMutation = useMutation({
    mutationFn: async (input: { locked: boolean; reason?: string }) => {
      const slot = `lock:${userId}:${input.locked}:${input.reason ?? ''}`;
      const res = await lockDirectoryUser(userId!, input, getKey(slot));
      clearKey(slot);
      return res;
    },
    onSuccess: async (_d, vars) => {
      toast.success(vars.locked ? 'Account locked and active sessions revoked.' : 'Account unlocked successfully.', { id: `${TOAST_PREFIX}:lock` });
      await refresh();
    },
    onError: () => toast.error('Failed to update account lock status.', { id: `${TOAST_PREFIX}:lock_err` }),
  });

  const pwdResetMutation = useMutation({
    mutationFn: async () => {
      const slot = `pwd-reset:${userId}`;
      const res = await forcePasswordResetDirectoryUser(userId!, getKey(slot));
      clearKey(slot);
      return res;
    },
    onSuccess: async (res) => {
      toast.success(res.message, { id: `${TOAST_PREFIX}:pwd` });
      await refresh();
    },
    onError: () => toast.error('Failed to mark account for password reset.', { id: `${TOAST_PREFIX}:pwd_err` }),
  });

  const mfaResetMutation = useMutation({
    mutationFn: async () => {
      const slot = `mfa-reset:${userId}`;
      const res = await resetDirectoryUserMfa(userId!, getKey(slot));
      clearKey(slot);
      return res;
    },
    onSuccess: async () => {
      toast.success('MFA enrollment reset in database.', { id: `${TOAST_PREFIX}:mfa` });
      await refresh();
    },
    onError: () => toast.error('Failed to reset MFA enrollment.', { id: `${TOAST_PREFIX}:mfa_err` }),
  });

  const revokeOneMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const slot = `revoke:${userId}:${sessionId}`;
      const res = await revokeDirectoryUserSession(userId!, sessionId, getKey(slot));
      clearKey(slot);
      return res;
    },
    onSuccess: async () => {
      toast.success('Session revoked.', { id: `${TOAST_PREFIX}:rev1` });
      await refresh();
    },
    onError: () => toast.error('Failed to revoke session.', { id: `${TOAST_PREFIX}:rev1_err` }),
  });

  const revokeAllMutation = useMutation({
    mutationFn: async () => {
      const slot = `revoke-all:${userId}`;
      const res = await revokeAllDirectoryUserSessions(userId!, getKey(slot));
      clearKey(slot);
      return res;
    },
    onSuccess: async () => {
      toast.success('All active sessions revoked.', { id: `${TOAST_PREFIX}:reva` });
      await refresh();
    },
    onError: () => toast.error('Failed to revoke active sessions.', { id: `${TOAST_PREFIX}:reva_err` }),
  });

  return {
    detail: securityQuery.data,
    isLoading: securityQuery.isLoading,
    isError: securityQuery.isError,
    refetch: securityQuery.refetch,
    toggleLock: lockMutation.mutateAsync,
    forcePasswordReset: pwdResetMutation.mutateAsync,
    resetMfa: mfaResetMutation.mutateAsync,
    revokeSession: revokeOneMutation.mutateAsync,
    revokeAllSessions: revokeAllMutation.mutateAsync,
    isBusy: lockMutation.isPending || pwdResetMutation.isPending || mfaResetMutation.isPending || revokeOneMutation.isPending || revokeAllMutation.isPending,
  };
}
