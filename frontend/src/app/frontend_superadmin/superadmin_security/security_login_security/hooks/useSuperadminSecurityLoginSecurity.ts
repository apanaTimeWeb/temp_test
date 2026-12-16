'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchLockedAccounts,
  fetchLoginSecurityPolicy,
  sendLockedAccountRecoveryLink,
  unlockLockedAccount,
  updateLoginSecurityPolicy,
} from '@/app/frontend_superadmin/superadmin_security/security_login_security/api/superadmin_security_login_security.api';
import { useSuperadminSecurityLoginSecurityConfirm } from '@/app/frontend_superadmin/superadmin_security/security_login_security/hooks/useSuperadminSecurityLoginSecurityConfirm';
import { SUPERADMIN_SECURITY_LOGIN_SCHEMA } from '@/app/frontend_superadmin/superadmin_security/security_login_security/schemas/SuperadminSecurityLoginSecurityPolicySchema';
import type {
  LockedAccountRecord,
  SuperadminSecurityLoginRules,
} from '@/app/frontend_superadmin/superadmin_security/security_login_security/types/SuperadminSecurityLoginSecurityTypes';
import { useSuperadminSecurityLoginSecurityUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_security/security_login_security/hooks/useSuperadminSecurityLoginSecurityUnsavedChangesGuard';

const INITIAL_LOGIN_RULES: SuperadminSecurityLoginRules = {
  maxFailed: 5,
  lockDuration: 15,
  sessionTimeout: 60,
  forceLogout: false,
  progressiveDelay: true,
  ipAutoQuarantine: true,
  captchaTrigger: true,
  singleConcurrentSession: true,
  inviteExpiryHours: 24,
  resetTokenExpiryMins: 15,
  suspiciousTravelAlert: true,
};

/**
 * Owns live login security policy loading, Zod-validated RHF state across all 11 policy fields,
 * server-backed locked accounts listing/unlock/recovery, unsaved-changes guarding, and idempotent PUT updates.
 */
export function useSuperadminSecurityLoginSecurity() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const confirmAction = useSuperadminSecurityLoginSecurityConfirm();
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lockedAccounts, setLockedAccounts] = useState<LockedAccountRecord[]>([]);
  const [lockedTotal, setLockedTotal] = useState(0);
  const [lockedPage, setLockedPage] = useState(1);
  const [lockedPageSize, setLockedPageSizeState] = useState(10);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [sendingRecoveryId, setSendingRecoveryId] = useState<string | null>(null);
  const saveKeyRef = useRef<string | null>(null);

  const loginForm = useForm<SuperadminSecurityLoginRules>({
    resolver: zodResolver(SUPERADMIN_SECURITY_LOGIN_SCHEMA),
    defaultValues: INITIAL_LOGIN_RULES,
    mode: 'onChange',
  });

  useSuperadminSecurityLoginSecurityUnsavedChangesGuard(
    loginForm.formState.isDirty,
    tCopy('COPY.UNSAVED_CHANGES_WARNING'),
  );

  const setLockedPageSize = useCallback((nextSize: number) => {
    setLockedPageSizeState(nextSize);
    setLockedPage(1);
  }, []);

  const loadAll = useCallback(
    async (background = false, signal?: { active: boolean }) => {
      if (background) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);
      try {
        const [policyData, lockedData] = await Promise.all([
          fetchLoginSecurityPolicy(),
          fetchLockedAccounts(lockedPage, lockedPageSize),
        ]);
        if (!signal || signal.active) {
          loginForm.reset({
            maxFailed: policyData.maxFailed,
            lockDuration: policyData.lockDuration,
            sessionTimeout: policyData.sessionTimeout,
            forceLogout: policyData.forceLogout,
            progressiveDelay: policyData.progressiveDelay,
            ipAutoQuarantine: policyData.ipAutoQuarantine,
            captchaTrigger: policyData.captchaTrigger,
            singleConcurrentSession: policyData.singleConcurrentSession,
            inviteExpiryHours: policyData.inviteExpiryHours,
            resetTokenExpiryMins: policyData.resetTokenExpiryMins,
            suspiciousTravelAlert: policyData.suspiciousTravelAlert,
          });
          setLockedAccounts(lockedData.items);
          setLockedTotal(lockedData.meta?.total ?? lockedData.total ?? lockedData.items.length);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to load login security settings';
        if (!signal || signal.active) {
          setErrorMessage(msg);
        }
        toast.error(msg, { id: 'superadmin:security_login_security:load-error' });
      } finally {
        if (!signal || signal.active) {
          setLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [lockedPage, lockedPageSize, loginForm],
  );

  useEffect(() => {
    const signal = { active: true };
    void loadAll(false, signal);
    return () => {
      signal.active = false;
    };
  }, [loadAll]);

  const refetch = useCallback(() => {
    void loadAll(true);
  }, [loadAll]);

  const handleSave = useCallback(() => {
    void loginForm.handleSubmit(async (data) => {
      setSaving(true);
      const key = saveKeyRef.current ?? createIdempotencyKey();
      saveKeyRef.current = key;
      try {
        const saved = await updateLoginSecurityPolicy(data, key);
        saveKeyRef.current = null;
        loginForm.reset({
          maxFailed: saved.maxFailed,
          lockDuration: saved.lockDuration,
          sessionTimeout: saved.sessionTimeout,
          forceLogout: saved.forceLogout,
          progressiveDelay: saved.progressiveDelay,
          ipAutoQuarantine: saved.ipAutoQuarantine,
          captchaTrigger: saved.captchaTrigger,
          singleConcurrentSession: saved.singleConcurrentSession,
          inviteExpiryHours: saved.inviteExpiryHours,
          resetTokenExpiryMins: saved.resetTokenExpiryMins,
          suspiciousTravelAlert: saved.suspiciousTravelAlert,
        });
        toast.success('Login security policy saved to PostgreSQL.', {
          id: 'superadmin:security_login_security:update-success',
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save login security policy', {
          id: 'superadmin:security_login_security:update-error',
        });
      } finally {
        setSaving(false);
      }
    })();
  }, [loginForm]);

  const handleUnlockAccount = useCallback(
    (id: string, email: string) => {
      void confirmAction(`Unlock account ${email} and clear failed attempt lock?`, {
        confirmLabel: 'Unlock Account',
        destructive: true,
      }).then(async (confirmed) => {
        if (!confirmed) return;
        setUnlockingId(id);
        try {
          await unlockLockedAccount(id, createIdempotencyKey());
          toast.success(`Account unlocked: ${email}.`, { id: `unlock-${id}` });
          await loadAll(true);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : `Failed to unlock ${email}`, {
            id: `unlock-error-${id}`,
          });
        } finally {
          setUnlockingId(null);
        }
      });
    },
    [confirmAction, loadAll],
  );

  const handleSendRecoveryLink = useCallback(
    async (id: string, email: string) => {
      setSendingRecoveryId(id);
      const expiryMins = loginForm.getValues('resetTokenExpiryMins');
      try {
        await sendLockedAccountRecoveryLink(id, createIdempotencyKey());
        toast.success(`Recovery link dispatch recorded (${expiryMins}-min expiry) for ${email}.`, {
          id: `recovery-${id}`,
        });
        await loadAll(true);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Failed to send recovery link to ${email}`, {
          id: `recovery-error-${id}`,
        });
      } finally {
        setSendingRecoveryId(null);
      }
    },
    [loadAll, loginForm],
  );

  const watchedValues = loginForm.watch();

  return {
    loading,
    isRefreshing,
    saving,
    errorMessage,
    loginForm,
    watchedValues,
    handleSave,
    lockedAccounts,
    lockedTotal,
    lockedPage,
    setLockedPage,
    lockedPageSize,
    setLockedPageSize,
    unlockingId,
    sendingRecoveryId,
    handleUnlockAccount,
    handleSendRecoveryLink,
    refetch,
  };
}
