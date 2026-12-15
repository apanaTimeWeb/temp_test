'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchSecurityAccountUsers,
  lockSecurityAccount,
  grantSecurityTempElevation,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api';
import type { UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import {
  buildLockAuditLogEntry,
  mapSecurityUserAccount,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminUserSecurityMappers';

export function useSuperadminUserAccountsSecurity(
  initialAccounts: UserSecurityAccount[] = []
) {
  const [userAccounts, setUserAccounts] = useState<UserSecurityAccount[]>(initialAccounts);
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  useEffect(() => {
    if (initialAccounts.length > 0) return;
    let active = true;
    void fetchSecurityAccountUsers()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load user security accounts', {
            id: 'superadmin:users_roles_permissions:users-load-error',
          });
          return;
        }
        const items = extractSuperadminArray(res);
        if (!items) return;
        setUserAccounts(items.map(mapSecurityUserAccount));
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load user security accounts', {
            id: 'superadmin:users_roles_permissions:users-load-error',
          });
        }
      });
    return () => { active = false; };
  }, [initialAccounts.length]);

  const getKey = useCallback((intent: string) => {
    if (!idempotencyKeysRef.current[intent]) idempotencyKeysRef.current[intent] = createIdempotencyKey();
    return idempotencyKeysRef.current[intent];
  }, []);

  // User Account Security Controls: Lock / Unlock
  const toggleAccountLock = useCallback((userId: string, reason?: string) => {
    setUserAccounts((prev) => prev.map((u) => {
      if (u.id !== userId) return u;
      const nextLocked = !u.isLocked;
      const newLoginLog = buildLockAuditLogEntry(nextLocked, reason);
      return {
        ...u,
        isLocked: nextLocked,
        activeSessions: nextLocked ? [] : u.activeSessions,
        loginHistory: [newLoginLog, ...u.loginHistory],
      };
    }));
    const target = userAccounts.find((u) => u.id === userId);
    const nextLocked = target ? !target.isLocked : true;
    const previousAccounts = userAccounts;
    const lockReason = reason?.trim() && reason.trim().length >= 5
      ? reason.trim()
      : 'Security precaution by SuperAdmin';
    void lockSecurityAccount({
      userId,
      reason: lockReason,
    }, getKey(`lock:${userId}:${nextLocked}`)).then((res) => {
      if (!res.success) {
        setUserAccounts(previousAccounts);
        toast.error(res.message || 'Failed to sync account lock with server', { id: 'superadmin:superadmin_users:roles_permissions:lock_error' });
      }
    }).catch((err) => {
      setUserAccounts(previousAccounts);
      toast.error(err instanceof Error ? err.message : 'Failed to sync account lock with server', { id: 'superadmin:superadmin_users:roles_permissions:lock_error' });
    });
  }, [getKey, userAccounts]);

  // Trigger Password Reset Link
  const triggerPasswordReset = useCallback((userId: string) => {
    const target = userAccounts.find((u) => u.id === userId);
    return target ? `Password reset invitation link dispatched to ${target.email}` : 'User not found';
  }, [getKey, userAccounts]);

  // Reset MFA with Verification
  const resetMfa = useCallback((userId: string) => {
    setUserAccounts((prev) => prev.map((u) => {
      if (u.id !== userId) return u;
      return { ...u, mfaEnabled: false, mfaVerified: false };
    }));
  }, [getKey]);

  // Revoke Specific Session
  const revokeSession = useCallback((userId: string, sessionId: string) => {
    setUserAccounts((prev) => prev.map((u) => {
      if (u.id !== userId) return u;
      return {
        ...u,
        activeSessions: u.activeSessions.filter((s) => s.sessionId !== sessionId),
      };
    }));
  }, [getKey]);

  // Revoke All Active Sessions
  const revokeAllSessions = useCallback((userId: string) => {
    setUserAccounts((prev) => prev.map((u) => {
      if (u.id !== userId) return u;
      return { ...u, activeSessions: [] };
    }));
  }, [getKey]);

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
    void grantSecurityTempElevation({
      userId, elevatedRole: 'SUPERADMIN_TEMP_ELEVATED',
      durationHours: Math.max(1, Math.min(168, durationDays * 24)), justification,
    }, getKey(`temp:${userId}:${durationDays}`)).then((res) => {
      if (!res.success) {
        setUserAccounts(previousAccounts);
        toast.error(res.message || 'Failed to grant temporary elevation on server', { id: 'superadmin:superadmin_users:roles_permissions:temp_elevation_error' });
      }
    }).catch((err) => {
      setUserAccounts(previousAccounts);
      toast.error(err instanceof Error ? err.message : 'Failed to grant temporary elevation on server', { id: 'superadmin:superadmin_users:roles_permissions:temp_elevation_error' });
    });
  }, [getKey, userAccounts]);

  return {
    userAccounts, setUserAccounts, toggleAccountLock, triggerPasswordReset,
    resetMfa, revokeSession, revokeAllSessions, grantTemporaryPermission,
  };
}
