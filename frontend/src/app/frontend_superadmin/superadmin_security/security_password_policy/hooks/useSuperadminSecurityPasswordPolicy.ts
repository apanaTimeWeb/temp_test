'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchPasswordPolicy,
  updatePasswordPolicy,
} from '@/app/frontend_superadmin/superadmin_security/security_password_policy/api/superadmin_security_password_policy.api';
import { SUPERADMIN_SECURITY_PASSWORD_SCHEMA } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/schemas/SuperadminSecurityPasswordPolicyPolicySchema';
import type { SuperadminSecurityPasswordPolicy } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/types/SuperadminSecurityPasswordPolicyTypes';
import { useSuperadminSecurityPasswordPolicyUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/hooks/useSuperadminSecurityPasswordPolicyUnsavedChangesGuard';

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

/**
 * Owns live password policy loading across all 8 complexity/hashing controls,
 * Zod-validated RHF state, unsaved-changes guarding, refresh, and idempotent PUT updates.
 */
export function useSuperadminSecurityPasswordPolicy() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const saveKeyRef = useRef<string | null>(null);

  const passwordForm = useForm<SuperadminSecurityPasswordPolicy>({
    resolver: zodResolver(SUPERADMIN_SECURITY_PASSWORD_SCHEMA),
    defaultValues: INITIAL_PASSWORD_POLICY,
    mode: 'onChange',
  });

  useSuperadminSecurityPasswordPolicyUnsavedChangesGuard(
    passwordForm.formState.isDirty,
    tCopy('COPY.UNSAVED_CHANGES_WARNING'),
  );

  const loadPolicy = useCallback(
    async (background = false, signal?: { active: boolean }) => {
      if (background) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);
      try {
        const data = await fetchPasswordPolicy();
        if (!signal || signal.active) {
          passwordForm.reset({
            upper: data.upper,
            symbol: data.symbol,
            length: data.length,
            expiry: data.expiry,
            requireNumbers: data.requireNumbers,
            requireLowercase: data.requireLowercase,
            preventHistoryCount: data.preventHistoryCount,
            hashingAlgorithm: data.hashingAlgorithm,
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to load password policy';
        if (!signal || signal.active) setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin:security_password_policy:load-error' });
      } finally {
        if (!signal || signal.active) {
          setLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [passwordForm],
  );

  useEffect(() => {
    const signal = { active: true };
    void loadPolicy(false, signal);
    return () => {
      signal.active = false;
    };
  }, [loadPolicy]);

  const refetch = useCallback(() => {
    void loadPolicy(true);
  }, [loadPolicy]);

  const handleSave = useCallback(() => {
    void passwordForm.handleSubmit(async (data) => {
      setSaving(true);
      const key = saveKeyRef.current ?? createIdempotencyKey();
      saveKeyRef.current = key;
      try {
        const saved = await updatePasswordPolicy(data, key);
        saveKeyRef.current = null;
        passwordForm.reset({
          upper: saved.upper,
          symbol: saved.symbol,
          length: saved.length,
          expiry: saved.expiry,
          requireNumbers: saved.requireNumbers,
          requireLowercase: saved.requireLowercase,
          preventHistoryCount: saved.preventHistoryCount,
          hashingAlgorithm: saved.hashingAlgorithm,
        });
        toast.success('Password policy saved to PostgreSQL.', {
          id: 'superadmin:security_password_policy:update-success',
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Operation failed', {
          id: 'superadmin:security_password_policy:update-error',
        });
      } finally {
        setSaving(false);
      }
    })();
  }, [passwordForm]);

  const watchedValues = passwordForm.watch();

  return {
    loading,
    isRefreshing,
    saving,
    errorMessage,
    passwordForm,
    watchedValues,
    handleSave,
    refetch,
  };
}
