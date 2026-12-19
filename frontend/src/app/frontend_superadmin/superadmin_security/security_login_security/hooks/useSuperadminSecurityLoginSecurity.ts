'use client';

// RESPONSIBILITY: TanStack Query orchestration for login security policy (RHF + Zod) and paginated locked accounts with intent-scoped idempotency.
// FLOW: api -> useSuperadminSecurityLoginSecurity -> PageClient & PolicyPanels

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_login_security/api/superadmin_security_login_security.query_keys';
import { useSuperadminSecurityLoginSecurityConfirm } from '@/app/frontend_superadmin/superadmin_security/security_login_security/hooks/useSuperadminSecurityLoginSecurityConfirm';
import { useSuperadminSecurityLoginSecurityUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_security/security_login_security/hooks/useSuperadminSecurityLoginSecurityUnsavedChangesGuard';
import { SUPERADMIN_SECURITY_LOGIN_SCHEMA } from '@/app/frontend_superadmin/superadmin_security/security_login_security/schemas/SuperadminSecurityLoginSecurityPolicySchema';
import type { SuperadminSecurityLoginRules } from '@/app/frontend_superadmin/superadmin_security/security_login_security/types/SuperadminSecurityLoginSecurityTypes';
import { readLoginSecurityCacheScope } from '@/app/frontend_superadmin/superadmin_security/security_login_security/utils/SuperadminSecurityLoginSecurityScope';

const INITIAL_LOGIN_RULES: SuperadminSecurityLoginRules = {
  maxFailed: 5, lockDuration: 15, sessionTimeout: 60, forceLogout: false, progressiveDelay: true,
  ipAutoQuarantine: true, captchaTrigger: true, singleConcurrentSession: true, inviteExpiryHours: 24,
  resetTokenExpiryMins: 15, suspiciousTravelAlert: true,
};

function toRules(p: SuperadminSecurityLoginRules): SuperadminSecurityLoginRules {
  return {
    maxFailed: p.maxFailed, lockDuration: p.lockDuration, sessionTimeout: p.sessionTimeout, forceLogout: p.forceLogout,
    progressiveDelay: p.progressiveDelay, ipAutoQuarantine: p.ipAutoQuarantine, captchaTrigger: p.captchaTrigger,
    singleConcurrentSession: p.singleConcurrentSession, inviteExpiryHours: p.inviteExpiryHours,
    resetTokenExpiryMins: p.resetTokenExpiryMins, suspiciousTravelAlert: p.suspiciousTravelAlert,
  };
}

export function useSuperadminSecurityLoginSecurity() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const queryClient = useQueryClient();
  const confirmAction = useSuperadminSecurityLoginSecurityConfirm();
  const cacheScope = useMemo(() => readLoginSecurityCacheScope(), []);
  const saveIntentRef = useRef<{ sig: string; key: string } | null>(null);
  const actionKeysRef = useRef<Map<string, string>>(new Map());

  const [saving, setSaving] = useState(false);
  const [lockedPage, setLockedPage] = useState(1);
  const [lockedPageSize, setLockedPageSizeState] = useState(10);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [sendingRecoveryId, setSendingRecoveryId] = useState<string | null>(null);

  const loginForm = useForm<SuperadminSecurityLoginRules>({
    resolver: zodResolver(SUPERADMIN_SECURITY_LOGIN_SCHEMA),
    defaultValues: INITIAL_LOGIN_RULES,
    mode: 'onChange',
  });

  useSuperadminSecurityLoginSecurityUnsavedChangesGuard(loginForm.formState.isDirty, tCopy('COPY.UNSAVED_CHANGES_WARNING'));

  const setLockedPageSize = useCallback((nextSize: number) => { setLockedPageSizeState(nextSize); setLockedPage(1); }, []);
  const policyKey = useMemo(() => SUPERADMIN_SECURITY_LOGIN_SECURITY_QUERY_KEYS.scopedPolicy(cacheScope), [cacheScope]);
  const lockedAllKey = useMemo(() => SUPERADMIN_SECURITY_LOGIN_SECURITY_QUERY_KEYS.scopedLockedAll(cacheScope), [cacheScope]);

  const policyQuery = useQuery({ queryKey: policyKey, queryFn: fetchLoginSecurityPolicy });
  const lockedQuery = useQuery({
    queryKey: SUPERADMIN_SECURITY_LOGIN_SECURITY_QUERY_KEYS.scopedLockedAccounts(cacheScope, lockedPage, lockedPageSize),
    queryFn: () => fetchLockedAccounts(lockedPage, lockedPageSize),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (policyQuery.data && !loginForm.formState.isDirty) loginForm.reset(toRules(policyQuery.data));
  }, [policyQuery.data, loginForm]);

  const getIntentKey = (intent: string) => {
    const existing = actionKeysRef.current.get(intent);
    if (existing) return existing;
    const key = createIdempotencyKey();
    actionKeysRef.current.set(intent, key);
    return key;
  };

  const refetch = useCallback(() => { void Promise.all([policyQuery.refetch(), lockedQuery.refetch()]); }, [policyQuery, lockedQuery]);

  const handleSave = useCallback(() => {
    void loginForm.handleSubmit(async (data) => {
      const sig = JSON.stringify(data);
      if (!saveIntentRef.current || saveIntentRef.current.sig !== sig) saveIntentRef.current = { sig, key: createIdempotencyKey() };
      setSaving(true);
      try {
        const saved = await updateLoginSecurityPolicy(data, saveIntentRef.current.key);
        saveIntentRef.current = null;
        loginForm.reset(toRules(saved));
        queryClient.setQueryData(policyKey, saved);
        toast.success('Login security policy saved to PostgreSQL.', { id: 'superadmin:security_login_security:update-success' });
      } catch (err) {
        toast.error('Failed to save login security policy', { id: 'superadmin:security_login_security:update-error' });
      } finally { setSaving(false); }
    })();
  }, [loginForm, policyKey, queryClient]);

  const handleUnlockAccount = useCallback((id: string, email: string) => {
    void confirmAction(`Unlock account ${email} and clear failed attempt lock?`, { confirmLabel: 'Unlock Account', destructive: true }).then(async (ok) => {
      if (!ok) return;
      const intent = `unlock:${id}`;
      setUnlockingId(id);
      try {
        await unlockLockedAccount(id, getIntentKey(intent));
        actionKeysRef.current.delete(intent);
        toast.success(`Account unlocked: ${email}.`, { id: `unlock-${id}` });
        await queryClient.invalidateQueries({ queryKey: lockedAllKey });
      } catch (err) {
        toast.error(`Failed to unlock ${email}`, { id: `unlock-error-${id}` });
      } finally { setUnlockingId(null); }
    });
  }, [confirmAction, lockedAllKey, queryClient]);

  const handleSendRecoveryLink = useCallback(async (id: string, email: string) => {
    const intent = `recovery:${id}`;
    setSendingRecoveryId(id);
    const expiryMins = loginForm.getValues('resetTokenExpiryMins');
    try {
      await sendLockedAccountRecoveryLink(id, getIntentKey(intent));
      actionKeysRef.current.delete(intent);
      toast.success(`Recovery link dispatch recorded (${expiryMins}-min expiry) for ${email}.`, { id: `recovery-${id}` });
      await queryClient.invalidateQueries({ queryKey: lockedAllKey });
    } catch (err) {
      toast.error(`Failed to send recovery link to ${email}`, { id: `recovery-error-${id}` });
    } finally { setSendingRecoveryId(null); }
  }, [lockedAllKey, loginForm, queryClient]);

  const rawError = policyQuery.error ?? lockedQuery.error;
  const errorMessage = rawError instanceof Error ? rawError.message : rawError ? 'Failed to load login security settings' : null;
  const lockedAccounts = lockedQuery.data?.items ?? [];
  const lockedTotal = lockedQuery.data?.meta?.total ?? lockedQuery.data?.total ?? lockedAccounts.length;

  return {
    loading: policyQuery.isLoading || lockedQuery.isLoading,
    isRefreshing: (policyQuery.isFetching || lockedQuery.isFetching) && !(policyQuery.isLoading || lockedQuery.isLoading),
    saving, errorMessage, loginForm, watchedValues: loginForm.watch(), handleSave, lockedAccounts, lockedTotal,
    lockedPage, setLockedPage, lockedPageSize, setLockedPageSize, unlockingId, sendingRecoveryId,
    handleUnlockAccount, handleSendRecoveryLink, refetch,
  };
}
