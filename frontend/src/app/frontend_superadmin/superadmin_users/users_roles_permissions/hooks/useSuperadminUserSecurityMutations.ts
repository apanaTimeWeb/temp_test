'use client';
// RESPONSIBILITY: Own security-account mutations with rollback and retry-safe Idempotency-Key (<=150 lines).

import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react';
import { type QueryClient, useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.query_keys';
import {
  grantSecurityTempElevation, lockSecurityAccount, resetSecurityUserMfa,
  revokeAllSecurityUserSessions, revokeSecurityUserSession, triggerSecurityPasswordReset,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api';
import type { UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import { buildLockAuditLogEntry } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminUserSecurityMappers';

const PREFIX = 'superadmin:superadmin_users:roles_permissions';

interface Params {
  queryClient: QueryClient;
  userAccounts: UserSecurityAccount[];
  setUserAccounts: Dispatch<SetStateAction<UserSecurityAccount[]>>;
}

export function useSuperadminUserSecurityMutations({ queryClient, userAccounts, setUserAccounts }: Params) {
  const keysRef = useRef<Record<string, string>>({});
  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);
  const invalidate = useCallback(() => { void queryClient.invalidateQueries({ queryKey: SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.all }); }, [queryClient]);

  const runWithRollback = useCallback((
    intent: string,
    promise: Promise<{ success: boolean; message?: string }>,
    rollback: (() => void) | null,
    fallbackMsg: string,
    toastId: string,
  ) => {
    void promise
      .then((res) => {
        if (!res.success) { rollback?.(); toast.error(fallbackMsg, { id: toastId }); return; }
        clearKey(intent);
        invalidate();
      })
      .catch((err) => {
        rollback?.();
        toast.error(fallbackMsg, { id: toastId });
      });
  }, [clearKey, invalidate]);

  const lockMutation = useMutation({ mutationFn: (v: { userId: string; locked: boolean; reason: string; key: string }) => lockSecurityAccount({ userId: v.userId, locked: v.locked, reason: v.reason }, v.key) }, queryClient);
  const elevationMutation = useMutation({ mutationFn: (v: { userId: string; elevatedRole: string; durationHours: number; justification: string; key: string }) => grantSecurityTempElevation({ userId: v.userId, elevatedRole: v.elevatedRole, durationHours: v.durationHours, justification: v.justification }, v.key) }, queryClient);
  const passwordResetMutation = useMutation({ mutationFn: (v: { userId: string; key: string }) => triggerSecurityPasswordReset({ userId: v.userId }, v.key) }, queryClient);
  const mfaResetMutation = useMutation({ mutationFn: (v: { userId: string; key: string }) => resetSecurityUserMfa({ userId: v.userId }, v.key) }, queryClient);
  const revokeSessionMutation = useMutation({ mutationFn: (v: { userId: string; sessionId: string; key: string }) => revokeSecurityUserSession({ userId: v.userId, sessionId: v.sessionId }, v.key) }, queryClient);
  const revokeAllMutation = useMutation({ mutationFn: (v: { userId: string; key: string }) => revokeAllSecurityUserSessions({ userId: v.userId }, v.key) }, queryClient);

  const toggleAccountLock = useCallback((userId: string, reason?: string) => {
    const prev = userAccounts;
    const target = userAccounts.find((u) => u.id === userId);
    const nextLocked = target ? !target.isLocked : true;
    const lockReason = reason?.trim() && reason.trim().length >= 5 ? reason.trim() : nextLocked ? 'Security precaution by SuperAdmin' : 'Account unlocked by SuperAdmin';
    const intent = `lock:${userId}:${nextLocked}`;
    setUserAccounts((list) => list.map((u) => (u.id === userId ? { ...u, isLocked: nextLocked, activeSessions: nextLocked ? [] : u.activeSessions, loginHistory: [buildLockAuditLogEntry(nextLocked, reason), ...u.loginHistory] } : u)));
    runWithRollback(intent, lockMutation.mutateAsync({ userId, locked: nextLocked, reason: lockReason, key: getKey(intent) }), () => setUserAccounts(prev), 'Failed to sync account lock with server', `${PREFIX}:lock_error`);
  }, [getKey, lockMutation, runWithRollback, setUserAccounts, userAccounts]);

  const triggerPasswordReset = useCallback((userId: string) => {
    const target = userAccounts.find((u) => u.id === userId);
    const intent = `pwdreset:${userId}`;
    runWithRollback(intent, passwordResetMutation.mutateAsync({ userId, key: getKey(intent) }), null, 'Failed to trigger password reset', `${PREFIX}:pwd_reset_error`);
    return target ? `Password reset invitation link dispatched to ${target.email}` : 'User not found';
  }, [getKey, passwordResetMutation, runWithRollback, userAccounts]);

  const resetMfa = useCallback((userId: string) => {
    const prev = userAccounts;
    const intent = `mfareset:${userId}`;
    setUserAccounts((list) => list.map((u) => (u.id === userId ? { ...u, mfaEnabled: false, mfaVerified: false } : u)));
    runWithRollback(intent, mfaResetMutation.mutateAsync({ userId, key: getKey(intent) }), () => setUserAccounts(prev), 'Failed to reset MFA on server', `${PREFIX}:mfa_reset_error`);
  }, [getKey, mfaResetMutation, runWithRollback, setUserAccounts, userAccounts]);

  const revokeSession = useCallback((userId: string, sessionId: string) => {
    const prev = userAccounts;
    const intent = `revoke:${userId}:${sessionId}`;
    setUserAccounts((list) => list.map((u) => (u.id === userId ? { ...u, activeSessions: u.activeSessions.filter((s) => s.sessionId !== sessionId) } : u)));
    runWithRollback(intent, revokeSessionMutation.mutateAsync({ userId, sessionId, key: getKey(intent) }), () => setUserAccounts(prev), 'Failed to revoke user session', `${PREFIX}:revoke_session_error`);
  }, [getKey, revokeSessionMutation, runWithRollback, setUserAccounts, userAccounts]);

  const revokeAllSessions = useCallback((userId: string) => {
    const prev = userAccounts;
    const intent = `revokeall:${userId}`;
    setUserAccounts((list) => list.map((u) => (u.id === userId ? { ...u, activeSessions: [] } : u)));
    runWithRollback(intent, revokeAllMutation.mutateAsync({ userId, key: getKey(intent) }), () => setUserAccounts(prev), 'Failed to revoke all sessions', `${PREFIX}:revoke_all_error`);
  }, [getKey, revokeAllMutation, runWithRollback, setUserAccounts, userAccounts]);

  const grantTemporaryPermission = useCallback((userId: string, durationDays: number, note: string) => {
    const prev = userAccounts;
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + durationDays);
    const expiryStr = `${expiry.toISOString().slice(0, 10)} (${durationDays} days left - Note: ${note})`;
    const intent = `temp:${userId}:${durationDays}`;
    setUserAccounts(prev.map((u) => (u.id === userId ? { ...u, hasTemporaryPermissions: true, temporaryPermissionExpiry: expiryStr } : u)));
    const justification = note.trim().length >= 5 ? note.trim() : 'Temporary administrative elevation';
    runWithRollback(intent, elevationMutation.mutateAsync({ userId, elevatedRole: 'SUPERADMIN_TEMP_ELEVATED', durationHours: Math.max(1, Math.min(168, durationDays * 24)), justification, key: getKey(intent) }), () => setUserAccounts(prev), 'Failed to grant temporary elevation on server', `${PREFIX}:temp_elevation_error`);
  }, [elevationMutation, getKey, runWithRollback, setUserAccounts, userAccounts]);

  return { toggleAccountLock, triggerPasswordReset, resetMfa, revokeSession, revokeAllSessions, grantTemporaryPermission };
}
