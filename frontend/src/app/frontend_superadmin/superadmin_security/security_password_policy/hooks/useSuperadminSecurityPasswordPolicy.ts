'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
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
};

/**
 * Owns live password policy loading, Zod-validated RHF state,
 * unsaved-changes guarding, and idempotent PUT updates.
 */
export function useSuperadminSecurityPasswordPolicy() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [loading, setLoading] = useState(true);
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

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage(null);
    void fetchPasswordPolicy()
      .then((res) => {
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          throw new Error(res.message || 'Failed to load password policy');
        }
        const payloadObj = extractSuperadminObject(res);
        if (active && payloadObj) {
          passwordForm.reset({
            ...INITIAL_PASSWORD_POLICY,
            ...(payloadObj as Partial<SuperadminSecurityPasswordPolicy>),
          });
        }
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Failed to load password policy';
        if (active) setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin:security_password_policy:load-error' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [passwordForm]);

  const handleSave = useCallback(() => {
    void passwordForm.handleSubmit(async (data) => {
      setSaving(true);
      const key = saveKeyRef.current ?? createIdempotencyKey();
      saveKeyRef.current = key;
      try {
        const res = await updatePasswordPolicy(
          {
            upper: Boolean(data.upper),
            symbol: Boolean(data.symbol),
            length: Number(data.length),
            expiry: Number(data.expiry),
          },
          key,
        );
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          throw new Error(res.message || 'Failed to update password policy');
        }
        saveKeyRef.current = null;
        passwordForm.reset(data);
        toast.success('Password policy updated.', {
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
    saving,
    errorMessage,
    passwordForm,
    watchedValues,
    handleSave,
  };
}
