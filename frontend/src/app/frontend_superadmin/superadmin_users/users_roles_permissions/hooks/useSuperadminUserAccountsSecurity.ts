'use client';

import { useState, useCallback, useEffect, useRef, useContext } from 'react';
import {
  QueryClient,
  QueryClientContext,
  keepPreviousData,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.query_keys';
import {
  fetchSecurityAccountUsers,
  lockSecurityAccount,
  grantSecurityTempElevation,
  triggerSecurityPasswordReset,
  resetSecurityUserMfa,
  revokeSecurityUserSession,
  revokeAllSecurityUserSessions,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api';
import type { UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import {
  buildLockAuditLogEntry,
  mapSecurityUserAccount,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminUserSecurityMappers';

const FALLBACK_QUERY_CLIENT = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

export interface SecurityAccountsSummary {
  totalAccounts: number;
  lockedAccounts: number;
  mfaEnabledCount: number;
}

function extractUsersPage(res: unknown): {
  items: UserSecurityAccount[];
  total: number;
  summary?: SecurityAccountsSummary;
} {
  const payload =
    res && typeof res === 'object' && 'data' in res && (res as { data?: unknown }).data
      ? (res as { data: unknown }).data
      : res;
  const rawArr = extractSuperadminArray(res) ?? [];
  const items = rawArr.map(mapSecurityUserAccount);
  let total = items.length;
  let summary: SecurityAccountsSummary | undefined;
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const obj = payload as Record<string, unknown>;
    if (typeof obj.total === 'number') total = obj.total;
    if (obj.summary && typeof obj.summary === 'object') {
      const s = obj.summary as Record<string, unknown>;
      summary = {
        totalAccounts: Number(s.totalAccounts ?? total),
        lockedAccounts: Number(s.lockedAccounts ?? 0),
        mfaEnabledCount: Number(s.mfaEnabledCount ?? 0),
      };
    }
  }
  return { items, total, summary };
}

export function useSuperadminUserAccountsSecurity(
  initialAccounts: UserSecurityAccount[] = [],
) {
  const hostQueryClient = useContext(QueryClientContext);
  const queryClient = hostQueryClient ?? FALLBACK_QUERY_CLIENT;
  const isInitialSeeded = initialAccounts.length > 0;

  const [userAccounts, setUserAccounts] = useState<UserSecurityAccount[]>(initialAccounts);
  const [userAccountsSearch, setUserAccountsSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [userAccountsStatus, setUserAccountsStatus] = useState<'all' | 'active' | 'locked'>('all');
  const [userAccountsPage, setUserAccountsPage] = useState(0);
  const [userAccountsPageSize, setUserAccountsPageSize] = useState(10);
  const [totalUserAccounts, setTotalUserAccounts] = useState(initialAccounts.length);
  const [userAccountsSummary, setUserAccountsSummary] = useState<SecurityAccountsSummary | undefined>(undefined);
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(userAccountsSearch.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [userAccountsSearch]);

  const queryFilters = {
    search: debouncedSearch,
    status: userAccountsStatus,
    page: userAccountsPage + 1,
    limit: userAccountsPageSize,
  } as const;

  const usersQuery = useQuery(
    {
      queryKey: SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.usersList(queryFilters),
      enabled: !isInitialSeeded,
      placeholderData: keepPreviousData,
      queryFn: async () => {
        const res = await fetchSecurityAccountUsers(queryFilters);
        if (!res.success) {
          throw new Error(res.message || 'Failed to load user security accounts');
        }
        return extractUsersPage(res);
      },
    },
    queryClient,
  );

  useEffect(() => {
    if (isInitialSeeded || !usersQuery.data) return;
    setUserAccounts(usersQuery.data.items);
    setTotalUserAccounts(usersQuery.data.total);
    if (usersQuery.data.summary) {
      setUserAccountsSummary(usersQuery.data.summary);
    }
  }, [isInitialSeeded, usersQuery.data]);

  useEffect(() => {
    if (usersQuery.isError && usersQuery.error) {
      toast.error(
        usersQuery.error instanceof Error ? usersQuery.error.message : 'Failed to load user security accounts',
        { id: 'superadmin:users_roles_permissions:users-load-error' },
      );
    }
  }, [usersQuery.isError, usersQuery.error]);

  const getKey = useCallback((intent: string) => {
    if (!idempotencyKeysRef.current[intent]) idempotencyKeysRef.current[intent] = createIdempotencyKey();
    return idempotencyKeysRef.current[intent];
  }, []);

  const invalidateUsers = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.usersLists(),
    });
  }, [queryClient]);

  const lockMutation = useMutation(
    {
      mutationFn: async (vars: {
        userId: string;
        locked: boolean;
        reason: string;
        key: string;
      }) => lockSecurityAccount({ userId: vars.userId, locked: vars.locked, reason: vars.reason }, vars.key),
    },
    queryClient,
  );

  const elevationMutation = useMutation(
    {
      mutationFn: async (vars: {
        userId: string;
        elevatedRole: string;
        durationHours: number;
        justification: string;
        key: string;
      }) => grantSecurityTempElevation({
        userId: vars.userId,
        elevatedRole: vars.elevatedRole,
        durationHours: vars.durationHours,
        justification: vars.justification,
      }, vars.key),
    },
    queryClient,
  );

  const passwordResetMutation = useMutation(
    {
      mutationFn: async (vars: { userId: string; key: string }) =>
        triggerSecurityPasswordReset({ userId: vars.userId }, vars.key),
    },
    queryClient,
  );

  const mfaResetMutation = useMutation(
    {
      mutationFn: async (vars: { userId: string; key: string }) =>
        resetSecurityUserMfa({ userId: vars.userId }, vars.key),
    },
    queryClient,
  );

  const revokeSessionMutation = useMutation(
    {
      mutationFn: async (vars: { userId: string; sessionId: string; key: string }) =>
        revokeSecurityUserSession({ userId: vars.userId, sessionId: vars.sessionId }, vars.key),
    },
    queryClient,
  );

  const revokeAllSessionsMutation = useMutation(
    {
      mutationFn: async (vars: { userId: string; key: string }) =>
        revokeAllSecurityUserSessions({ userId: vars.userId }, vars.key),
    },
    queryClient,
  );

  // User Account Security Controls: Lock / Unlock
  const toggleAccountLock = useCallback((userId: string, reason?: string) => {
    const previousAccounts = userAccounts;
    const target = userAccounts.find((u) => u.id === userId);
    const nextLocked = target ? !target.isLocked : true;
    const lockReason = reason?.trim() && reason.trim().length >= 5
      ? reason.trim()
      : nextLocked
        ? 'Security precaution by SuperAdmin'
        : 'Account unlocked by SuperAdmin';

    setUserAccounts((prev) => prev.map((u) => {
      if (u.id !== userId) return u;
      const newLoginLog = buildLockAuditLogEntry(nextLocked, reason);
      return {
        ...u,
        isLocked: nextLocked,
        activeSessions: nextLocked ? [] : u.activeSessions,
        loginHistory: [newLoginLog, ...u.loginHistory],
      };
    }));

    void lockMutation
      .mutateAsync({
        userId,
        locked: nextLocked,
        reason: lockReason,
        key: getKey(`lock:${userId}:${nextLocked}`),
      })
      .then((res) => {
        if (!res.success) {
          setUserAccounts(previousAccounts);
          toast.error(res.message || 'Failed to sync account lock with server', {
            id: 'superadmin:superadmin_users:roles_permissions:lock_error',
          });
          return;
        }
        invalidateUsers();
      })
      .catch((err) => {
        setUserAccounts(previousAccounts);
        toast.error(err instanceof Error ? err.message : 'Failed to sync account lock with server', {
          id: 'superadmin:superadmin_users:roles_permissions:lock_error',
        });
      });
  }, [getKey, invalidateUsers, lockMutation, userAccounts]);

  // Trigger Password Reset Link
  const triggerPasswordReset = useCallback((userId: string) => {
    const target = userAccounts.find((u) => u.id === userId);
    const msg = target
      ? `Password reset invitation link dispatched to ${target.email}`
      : 'User not found';

    void passwordResetMutation
      .mutateAsync({ userId, key: getKey(`pwdreset:${userId}`) })
      .then((res) => {
        if (!res.success) {
          toast.error(res.message || 'Failed to trigger password reset', {
            id: 'superadmin:superadmin_users:roles_permissions:pwd_reset_error',
          });
          return;
        }
        invalidateUsers();
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Failed to trigger password reset', {
          id: 'superadmin:superadmin_users:roles_permissions:pwd_reset_error',
        });
      });

    return msg;
  }, [getKey, invalidateUsers, passwordResetMutation, userAccounts]);

  // Reset MFA with Verification
  const resetMfa = useCallback((userId: string) => {
    const previousAccounts = userAccounts;
    setUserAccounts((prev) => prev.map((u) => {
      if (u.id !== userId) return u;
      return { ...u, mfaEnabled: false, mfaVerified: false };
    }));

    void mfaResetMutation
      .mutateAsync({ userId, key: getKey(`mfareset:${userId}`) })
      .then((res) => {
        if (!res.success) {
          setUserAccounts(previousAccounts);
          toast.error(res.message || 'Failed to reset MFA on server', {
            id: 'superadmin:superadmin_users:roles_permissions:mfa_reset_error',
          });
          return;
        }
        invalidateUsers();
      })
      .catch((err) => {
        setUserAccounts(previousAccounts);
        toast.error(err instanceof Error ? err.message : 'Failed to reset MFA on server', {
          id: 'superadmin:superadmin_users:roles_permissions:mfa_reset_error',
        });
      });
  }, [getKey, invalidateUsers, mfaResetMutation, userAccounts]);

  // Revoke Specific Session
  const revokeSession = useCallback((userId: string, sessionId: string) => {
    const previousAccounts = userAccounts;
    setUserAccounts((prev) => prev.map((u) => {
      if (u.id !== userId) return u;
      return {
        ...u,
        activeSessions: u.activeSessions.filter((s) => s.sessionId !== sessionId),
      };
    }));

    void revokeSessionMutation
      .mutateAsync({ userId, sessionId, key: getKey(`revoke:${userId}:${sessionId}`) })
      .then((res) => {
        if (!res.success) {
          setUserAccounts(previousAccounts);
          toast.error(res.message || 'Failed to revoke user session', {
            id: 'superadmin:superadmin_users:roles_permissions:revoke_session_error',
          });
          return;
        }
        invalidateUsers();
      })
      .catch((err) => {
        setUserAccounts(previousAccounts);
        toast.error(err instanceof Error ? err.message : 'Failed to revoke user session', {
          id: 'superadmin:superadmin_users:roles_permissions:revoke_session_error',
        });
      });
  }, [getKey, invalidateUsers, revokeSessionMutation, userAccounts]);

  // Revoke All Active Sessions
  const revokeAllSessions = useCallback((userId: string) => {
    const previousAccounts = userAccounts;
    setUserAccounts((prev) => prev.map((u) => {
      if (u.id !== userId) return u;
      return { ...u, activeSessions: [] };
    }));

    void revokeAllSessionsMutation
      .mutateAsync({ userId, key: getKey(`revokeall:${userId}`) })
      .then((res) => {
        if (!res.success) {
          setUserAccounts(previousAccounts);
          toast.error(res.message || 'Failed to revoke all sessions', {
            id: 'superadmin:superadmin_users:roles_permissions:revoke_all_error',
          });
          return;
        }
        invalidateUsers();
      })
      .catch((err) => {
        setUserAccounts(previousAccounts);
        toast.error(err instanceof Error ? err.message : 'Failed to revoke all sessions', {
          id: 'superadmin:superadmin_users:roles_permissions:revoke_all_error',
        });
      });
  }, [getKey, invalidateUsers, revokeAllSessionsMutation, userAccounts]);

  // Grant Temporary Permissions with Expiry
  const grantTemporaryPermission = useCallback((userId: string, durationDays: number, note: string) => {
    const previousAccounts = userAccounts;
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + durationDays);
    const expiryStr = `${expiry.toISOString().slice(0, 10)} (${durationDays} days left - Note: ${note})`;

    setUserAccounts(previousAccounts.map((u) => {
      if (u.id !== userId) return u;
      return {
        ...u,
        hasTemporaryPermissions: true,
        temporaryPermissionExpiry: expiryStr,
      };
    }));
    const justification = note.trim().length >= 5 ? note.trim() : 'Temporary administrative elevation';

    void elevationMutation
      .mutateAsync({
        userId,
        elevatedRole: 'SUPERADMIN_TEMP_ELEVATED',
        durationHours: Math.max(1, Math.min(168, durationDays * 24)),
        justification,
        key: getKey(`temp:${userId}:${durationDays}`),
      })
      .then((res) => {
        if (!res.success) {
          setUserAccounts(previousAccounts);
          toast.error(res.message || 'Failed to grant temporary elevation on server', {
            id: 'superadmin:superadmin_users:roles_permissions:temp_elevation_error',
          });
          return;
        }
        invalidateUsers();
      })
      .catch((err) => {
        setUserAccounts(previousAccounts);
        toast.error(err instanceof Error ? err.message : 'Failed to grant temporary elevation on server', {
          id: 'superadmin:superadmin_users:roles_permissions:temp_elevation_error',
        });
      });
  }, [elevationMutation, getKey, invalidateUsers, userAccounts]);

  return {
    userAccounts,
    setUserAccounts,
    userAccountsSearch,
    setUserAccountsSearch,
    userAccountsStatus,
    setUserAccountsStatus,
    userAccountsPage,
    setUserAccountsPage,
    userAccountsPageSize,
    setUserAccountsPageSize,
    totalUserAccounts,
    userAccountsSummary,
    refetchUserAccounts: usersQuery.refetch,
    toggleAccountLock,
    triggerPasswordReset,
    resetMfa,
    revokeSession,
    revokeAllSessions,
    grantTemporaryPermission,
  };
}
