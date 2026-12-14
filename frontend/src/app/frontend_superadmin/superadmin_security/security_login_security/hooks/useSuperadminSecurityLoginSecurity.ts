'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchLoginSecurityPolicy,
  updateLoginSecurityPolicy,
} from '@/app/frontend_superadmin/superadmin_security/security_login_security/api/superadmin_security_login_security.api';
import { SUPERADMIN_SECURITY_LOGIN_SCHEMA } from '@/app/frontend_superadmin/superadmin_security/security_login_security/schemas/SuperadminSecurityLoginSecurityPolicySchema';
import type { SuperadminSecurityLoginRules } from '@/app/frontend_superadmin/superadmin_security/security_login_security/types/SuperadminSecurityLoginSecurityTypes';
import { useSuperadminSecurityLoginSecurityUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_security/security_login_security/hooks/useSuperadminSecurityLoginSecurityUnsavedChangesGuard';

const INITIAL_LOGIN_RULES: SuperadminSecurityLoginRules = {
  maxFailed: 5,
  lockDuration: 30,
  sessionTimeout: 15,
  forceLogout: true,
};

/**
 * Owns live login security policy loading, Zod-validated RHF state,
 * unsaved-changes guarding, and idempotent PUT updates.
 */
export function useSuperadminSecurityLoginSecurity() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage(null);
    void fetchLoginSecurityPolicy()
      .then((res) => {
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          throw new Error(res.message || 'Failed to load login security policy');
        }
        const payloadObj = extractSuperadminObject(res);
        if (active && payloadObj) {
          loginForm.reset({
            ...INITIAL_LOGIN_RULES,
            ...(payloadObj as Partial<SuperadminSecurityLoginRules>),
          });
        }
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Failed to load login security policy';
        if (active) {
          setErrorMessage(msg);
        }
        toast.error(msg, { id: 'superadmin:security_login_security:load-error' });
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [loginForm]);

  const handleSave = useCallback(() => {
    void loginForm.handleSubmit(async (data) => {
      setSaving(true);
      const key = saveKeyRef.current ?? createIdempotencyKey();
      saveKeyRef.current = key;
      try {
        const res = await updateLoginSecurityPolicy(
          {
            maxFailed: Number(data.maxFailed),
            lockDuration: Number(data.lockDuration),
            sessionTimeout: Number(data.sessionTimeout),
            forceLogout: Boolean(data.forceLogout),
          },
          key,
        );
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          throw new Error(res.message || 'Failed to update login security policy');
        }
        saveKeyRef.current = null;
        loginForm.reset(data);
        toast.success('Login security policy updated.', {
          id: 'superadmin:security_login_security:update-success',
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Operation failed', {
          id: 'superadmin:security_login_security:update-error',
        });
      } finally {
        setSaving(false);
      }
    })();
  }, [loginForm]);

  const watchedValues = loginForm.watch();

  return {
    loading,
    saving,
    errorMessage,
    loginForm,
    watchedValues,
    handleSave,
  };
}
