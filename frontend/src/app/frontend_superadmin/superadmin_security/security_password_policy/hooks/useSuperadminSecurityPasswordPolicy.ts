'use client';

// RESPONSIBILITY: TanStack Query server-state hook for password policy (RHF + Zod, unsaved-changes guard, payload-scoped idempotent PUT).
// FLOW: superadmin_security_password_policy.api.ts -> useSuperadminSecurityPasswordPolicy -> PageClient & PolicyPanels

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchPasswordPolicy,
  updatePasswordPolicy,
} from '@/app/frontend_superadmin/superadmin_security/security_password_policy/api/superadmin_security_password_policy.api';
import { SUPERADMIN_SECURITY_PASSWORD_POLICY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/api/superadmin_security_password_policy.query_keys';
import { useSuperadminSecurityPasswordPolicyUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/hooks/useSuperadminSecurityPasswordPolicyUnsavedChangesGuard';
import { SUPERADMIN_SECURITY_PASSWORD_SCHEMA } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/schemas/SuperadminSecurityPasswordPolicyPolicySchema';
import type { SuperadminSecurityPasswordPolicy } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/types/SuperadminSecurityPasswordPolicyTypes';
import { readPasswordPolicyCacheScope } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/utils/SuperadminSecurityPasswordPolicyScope';

const INITIAL_PASSWORD_POLICY: SuperadminSecurityPasswordPolicy = {
  upper: true,
  symbol: true,
  length: 12,
  expiry: 90,
  requireNumbers: true,
  requireLowercase: true,
  preventHistoryCount: 5,
  hashingAlgorithm: 'Argon2id',
};

function toPolicyValues(data: SuperadminSecurityPasswordPolicy): SuperadminSecurityPasswordPolicy {
  return {
    upper: data.upper,
    symbol: data.symbol,
    length: data.length,
    expiry: data.expiry,
    requireNumbers: data.requireNumbers,
    requireLowercase: data.requireLowercase,
    preventHistoryCount: data.preventHistoryCount,
    hashingAlgorithm: data.hashingAlgorithm,
  };
}

export function useSuperadminSecurityPasswordPolicy() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const queryClient = useQueryClient();
  const cacheScope = useMemo(() => readPasswordPolicyCacheScope(), []);
  const policyKey = useMemo(
    () => SUPERADMIN_SECURITY_PASSWORD_POLICY_QUERY_KEYS.scopedPolicy(cacheScope),
    [cacheScope],
  );
  const [saving, setSaving] = useState(false);
  const saveIntentRef = useRef<{ sig: string; key: string } | null>(null);

  const passwordForm = useForm<SuperadminSecurityPasswordPolicy>({
    resolver: zodResolver(SUPERADMIN_SECURITY_PASSWORD_SCHEMA),
    defaultValues: INITIAL_PASSWORD_POLICY,
    mode: 'onChange',
  });

  useSuperadminSecurityPasswordPolicyUnsavedChangesGuard(
    passwordForm.formState.isDirty,
    tCopy('COPY.UNSAVED_CHANGES_WARNING'),
  );

  const policyQuery = useQuery({
    queryKey: policyKey,
    queryFn: fetchPasswordPolicy,
  });

  useEffect(() => {
    if (policyQuery.data && !passwordForm.formState.isDirty) {
      passwordForm.reset(toPolicyValues(policyQuery.data));
    }
  }, [policyQuery.data, passwordForm]);

  const refetch = useCallback(() => {
    void policyQuery.refetch();
  }, [policyQuery]);

  const handleSave = useCallback(() => {
    void passwordForm.handleSubmit(async (data) => {
      const sig = JSON.stringify(data);
      if (!saveIntentRef.current || saveIntentRef.current.sig !== sig) {
        saveIntentRef.current = { sig, key: createIdempotencyKey() };
      }
      setSaving(true);
      try {
        const saved = await updatePasswordPolicy(data, saveIntentRef.current.key);
        saveIntentRef.current = null;
        passwordForm.reset(toPolicyValues(saved));
        queryClient.setQueryData(policyKey, saved);
        toast.success('Password policy saved to PostgreSQL.', {
          id: 'superadmin:security_password_policy:update-success',
        });
      } catch (err) {
        toast.error('Operation failed', {
          id: 'superadmin:security_password_policy:update-error',
        });
      } finally {
        setSaving(false);
      }
    })();
  }, [passwordForm, policyKey, queryClient]);

  const errorMessage =
    policyQuery.error instanceof Error
      ? policyQuery.error.message
      : policyQuery.error
        ? 'Failed to load password policy'
        : null;

  return {
    loading: policyQuery.isLoading,
    isRefreshing: policyQuery.isFetching && !policyQuery.isLoading,
    saving,
    errorMessage,
    passwordForm,
    watchedValues: passwordForm.watch(),
    handleSave,
    refetch,
  };
}
