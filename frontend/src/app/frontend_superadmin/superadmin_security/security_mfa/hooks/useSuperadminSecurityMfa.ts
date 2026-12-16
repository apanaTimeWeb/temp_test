'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  dispatchMfaTestAuth,
  fetchMfaEnrollments,
  fetchMfaPolicy,
  fetchMfaRecoveryCodes,
  regenerateMfaRecoveryCodes,
  updateMfaPolicy,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/api/superadmin_security_mfa.api';
import { useSuperadminSecurityMfaConfirm } from '@/app/frontend_superadmin/superadmin_security/security_mfa/hooks/useSuperadminSecurityMfaConfirm';
import type {
  MfaEnrollmentAccount,
  MfaPolicyState,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaPolicyPanelsComponentTypes';
import {
  INITIAL_MFA_POLICY,
  buildMfaPolicyPayload,
  mapMfaPolicyResponse,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/utils/SuperadminSecurityMfaMappers';

/**
 * Owns live MFA policy loading, toggle/method persistence, database-persisted break-glass recovery codes,
 * and server-paginated administrator enrollment listing & verification challenges.
 */
export function useSuperadminSecurityMfa() {
  const confirmAction = useSuperadminSecurityMfaConfirm();
  const [twoFA, setTwoFA] = useState<MfaPolicyState>(INITIAL_MFA_POLICY);
  const twoFARef = useRef<MfaPolicyState>(INITIAL_MFA_POLICY);
  const [enrollmentAccounts, setEnrollmentAccounts] = useState<MfaEnrollmentAccount[]>([]);
  const [enrollmentTotal, setEnrollmentTotal] = useState(0);
  const [enrollmentPage, setEnrollmentPage] = useState(1);
  const [enrollmentPageSize, setEnrollmentPageSizeState] = useState(10);
  const [enrollmentRole, setEnrollmentRoleState] = useState<'All' | 'SuperAdmin' | 'Admin'>('All');
  const [enrollmentSearch, setEnrollmentSearchState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [regeneratingCodes, setRegeneratingCodes] = useState(false);
  const [testingAccountId, setTestingAccountId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const updateKeyRef = useRef<string | null>(null);

  useEffect(() => {
    twoFARef.current = twoFA;
  }, [twoFA]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(enrollmentSearch.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [enrollmentSearch]);

  const setEnrollmentSearch = useCallback((value: string) => {
    setEnrollmentSearchState(value);
    setEnrollmentPage(1);
  }, []);

  const setEnrollmentRole = useCallback((role: 'All' | 'SuperAdmin' | 'Admin') => {
    setEnrollmentRoleState(role);
    setEnrollmentPage(1);
  }, []);

  const setEnrollmentPageSize = useCallback((nextSize: number) => {
    setEnrollmentPageSizeState(nextSize);
    setEnrollmentPage(1);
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
        const [policyData, codesData, enrollmentsData] = await Promise.all([
          fetchMfaPolicy(),
          fetchMfaRecoveryCodes(),
          fetchMfaEnrollments({
            page: enrollmentPage,
            limit: enrollmentPageSize,
            role: enrollmentRole,
            search: debouncedSearch || undefined,
          }),
        ]);
        if (!signal || signal.active) {
          setTwoFA((prev) => {
            const next = mapMfaPolicyResponse(prev, policyData);
            return {
              ...next,
              recoveryCodes: codesData.codes,
              recoveryCodesGenerated: codesData.codes.length > 0,
            };
          });
          setEnrollmentAccounts(enrollmentsData.items);
          setEnrollmentTotal(
            enrollmentsData.meta?.total ?? enrollmentsData.total ?? enrollmentsData.items.length,
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to load MFA configuration';
        if (!signal || signal.active) {
          setErrorMessage(msg);
        }
        toast.error(msg, { id: 'superadmin:security_mfa:load-error' });
      } finally {
        if (!signal || signal.active) {
          setLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [debouncedSearch, enrollmentPage, enrollmentPageSize, enrollmentRole],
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

  const syncMfaPolicy = useCallback(async (next: MfaPolicyState, rollback: MfaPolicyState): Promise<boolean> => {
    const key = updateKeyRef.current ?? createIdempotencyKey();
    updateKeyRef.current = key;
    setSaving(true);
    try {
      const saved = await updateMfaPolicy(buildMfaPolicyPayload(next), key);
      updateKeyRef.current = null;
      setTwoFA((prev) => mapMfaPolicyResponse(prev, saved));
      return true;
    } catch (err) {
      setTwoFA(rollback);
      toast.error(err instanceof Error ? err.message : 'Failed to update MFA policy', {
        id: 'superadmin:security_mfa:update-error',
      });
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const updateField = useCallback(
    (patch: Partial<MfaPolicyState>, msg: string, id: string, success = false) => {
      const prev = twoFARef.current;
      const next = { ...prev, ...patch };
      setTwoFA(next);
      void syncMfaPolicy(next, prev).then((ok) => {
        if (!ok) return;
        if (success) toast.success(msg, { id });
        else toast.info(msg, { id });
      });
    },
    [syncMfaPolicy],
  );

  const handleToggleMfa = useCallback(
    (enabled: boolean) =>
      updateField(
        { enabled, enforceSuperadminsOnly: enabled },
        enabled ? 'SuperAdmin Mandatory MFA enabled.' : 'SuperAdmin MFA disabled.',
        'mfa-toggle-toast',
        true,
      ),
    [updateField],
  );

  const handleSelectMethod = useCallback(
    (method: string) =>
      updateField({ method }, `Primary authenticator method set to: ${method}`, 'mfa-method-toast'),
    [updateField],
  );

  const handleToggleEnforceSuperadmin = useCallback(
    (enforceSuperadminsOnly: boolean) =>
      updateField(
        { enforceSuperadminsOnly },
        enforceSuperadminsOnly
          ? 'MFA strictly enforced for all SuperAdmins'
          : 'SuperAdmin-only enforcement relaxed',
        'mfa-enforce-sa-toast',
      ),
    [updateField],
  );

  const handleToggleRequireAdmins = useCallback(
    (requireForAdmins: boolean) =>
      updateField(
        { requireForAdmins },
        requireForAdmins
          ? 'MFA requirement extended to Library Admins'
          : 'Library Admin MFA requirement optional',
        'mfa-req-adm-toast',
      ),
    [updateField],
  );

  const handleToggleStepUp = useCallback(
    (stepUpAuth: boolean) =>
      updateField(
        { stepUpAuth },
        stepUpAuth ? 'Step-Up Authentication enabled' : 'Step-Up Authentication disabled',
        'mfa-stepup-toast',
      ),
    [updateField],
  );

  const handleGenerateRecoveryCodes = useCallback(() => {
    void confirmAction(
      'Regenerate 10 emergency break-glass recovery codes? Any previously issued recovery codes will be invalidated immediately.',
      {
        confirmLabel: 'Regenerate Codes',
        destructive: true,
      },
    ).then(async (confirmed) => {
      if (!confirmed) return;
      setRegeneratingCodes(true);
      try {
        const result = await regenerateMfaRecoveryCodes(createIdempotencyKey());
        setTwoFA((prev) => ({
          ...prev,
          recoveryCodes: result.codes,
          recoveryCodesGenerated: result.codes.length > 0,
        }));
        toast.success('10 Fresh emergency recovery codes generated and saved to PostgreSQL.', {
          id: 'mfa-gen-codes',
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to regenerate recovery codes', {
          id: 'mfa-gen-codes-error',
        });
      } finally {
        setRegeneratingCodes(false);
      }
    });
  }, [confirmAction]);

  const handleTestAuth = useCallback(
    async (id: string) => {
      setTestingAccountId(id);
      try {
        const result = await dispatchMfaTestAuth(id, createIdempotencyKey());
        toast.success(`MFA verification challenge recorded for ${result.email}.`, {
          id: `mfa-test-${id}`,
        });
        await loadAll(true);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to dispatch MFA test auth', {
          id: `mfa-test-error-${id}`,
        });
      } finally {
        setTestingAccountId(null);
      }
    },
    [loadAll],
  );

  const handleSave = useCallback(async () => {
    const ok = await syncMfaPolicy(twoFARef.current, twoFARef.current);
    if (ok) {
      toast.success('Multi-Factor Authentication policy rules saved to PostgreSQL.', {
        id: 'mfa-save-success',
      });
    }
  }, [syncMfaPolicy]);

  return {
    loading,
    isRefreshing,
    saving,
    regeneratingCodes,
    testingAccountId,
    errorMessage,
    twoFA,
    enrollmentAccounts,
    enrollmentTotal,
    enrollmentPage,
    setEnrollmentPage,
    enrollmentPageSize,
    setEnrollmentPageSize,
    enrollmentRole,
    setEnrollmentRole,
    enrollmentSearch,
    setEnrollmentSearch,
    handleToggleMfa,
    handleSelectMethod,
    handleToggleEnforceSuperadmin,
    handleToggleRequireAdmins,
    handleToggleStepUp,
    handleGenerateRecoveryCodes,
    handleTestAuth,
    handleSave,
    refetch,
  };
}
