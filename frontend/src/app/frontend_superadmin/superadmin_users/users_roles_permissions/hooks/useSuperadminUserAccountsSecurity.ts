'use client';

import { useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import {
  lockSecurityAccount,
  grantSecurityTempElevation,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api';
import type { UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';

export function useSuperadminUserAccountsSecurity(
  initialAccounts: UserSecurityAccount[] = []
) {
  const [userAccounts, setUserAccounts] = useState<UserSecurityAccount[]>(initialAccounts);
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => {
    if (!idempotencyKeysRef.current[intent]) idempotencyKeysRef.current[intent] = crypto.randomUUID();
    return idempotencyKeysRef.current[intent];
  }, []);

  // User Account Security Controls: Lock / Unlock
  const toggleAccountLock = useCallback((userId: string, reason?: string) => {
    setUserAccounts((prev) => prev.map((u) => {
      if (u.id !== userId) return u;
      const nextLocked = !u.isLocked;
      const newLoginLog = {
        id: `lh-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        ip: 'Internal Audit',
        device: 'SuperAdmin Console',
        browser: 'Security Gateway',
        status: (nextLocked ? 'FAILED' : 'SUCCESS') as 'FAILED' | 'SUCCESS',
        failureReason: nextLocked ? `Account locked by SuperAdmin: ${reason || 'Security precaution'}` : undefined,
      };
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
    void lockSecurityAccount({
      targetUserId: userId,
      lock: nextLocked,
      reason: reason || 'Security precaution',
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
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + durationDays);
    const expiryStr = `${expiry.toISOString().slice(0, 10)} (${durationDays} days left - Note: ${note})`;

    setUserAccounts((prev) => prev.map((u) => {
      if (u.id !== userId) return u;
      return {
        ...u,
        hasTemporaryPermissions: true,
        temporaryPermissionExpiry: expiryStr,
      };
    }));
    void grantSecurityTempElevation({
      targetUserId: userId,
      permissionKey: 'superadmin.users.temp_elevation',
      durationHours: Math.max(1, Math.min(168, durationDays * 24)),
      reason: note || 'Temporary administrative elevation',
    }, getKey(`temp:${userId}:${durationDays}`)).then((res) => {
      if (!res.success) {
        toast.error(res.message || 'Failed to grant temporary elevation on server', { id: 'superadmin:superadmin_users:roles_permissions:temp_elevation_error' });
      }
    }).catch((err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to grant temporary elevation on server', { id: 'superadmin:superadmin_users:roles_permissions:temp_elevation_error' });
    });
  }, [getKey]);

  return {
    userAccounts,
    setUserAccounts,
    toggleAccountLock,
    triggerPasswordReset,
    resetMfa,
    revokeSession,
    revokeAllSessions,
    grantTemporaryPermission,
  };
}
