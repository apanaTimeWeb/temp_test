'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchMfaPolicy,
  updateMfaPolicy,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/api/superadmin_security_mfa.api';
import type {
  MfaEnrollmentAccount,
  MfaPolicyState,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaPolicyPanelsComponentTypes';
import {
  INITIAL_MFA_POLICY,
  buildMfaPolicyPayload,
  generateMfaRecoveryCodes,
  mapMfaPolicyResponse,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/utils/SuperadminSecurityMfaMappers';

/**
 * Owns live MFA policy loading, toggle/method updates with idempotency keys,
 * and break-glass recovery code generation for the SuperAdmin MFA module.
 */
export function useSuperadminSecurityMfa() {
  const [twoFA, setTwoFA] = useState<MfaPolicyState>(INITIAL_MFA_POLICY);
  const [enrollmentAccounts] = useState<MfaEnrollmentAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const updateKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage(null);
    void fetchMfaPolicy()
      .then((res) => {
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          throw new Error(res.message || 'Failed to load MFA policy');
        }
        const payloadObj = extractSuperadminObject(res);
        if (active && payloadObj) setTwoFA((prev) => mapMfaPolicyResponse(prev, payloadObj));
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Failed to load MFA policy';
        if (active) setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin:security_mfa:load-error' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const syncMfaPolicy = useCallback(async (next: MfaPolicyState): Promise<boolean> => {
    const key = updateKeyRef.current ?? createIdempotencyKey();
    updateKeyRef.current = key;
    try {
      const res = await updateMfaPolicy(buildMfaPolicyPayload(next), key);
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Failed to update MFA policy');
      }
      updateKeyRef.current = null;
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Operation failed', {
        id: 'superadmin:security_mfa:update-error',
      });
      return false;
    }
  }, []);

  const updateField = useCallback(
    (patch: Partial<MfaPolicyState>, msg: string, id: string, success = false) => {
      setTwoFA((prev) => {
        const next = { ...prev, ...patch };
        syncMfaPolicy(next);
        return next;
      });
      if (success) toast.success(msg, { id });
      else toast.info(msg, { id });
    },
    [syncMfaPolicy],
  );

  const handleToggleMfa = useCallback(
    (enabled: boolean) => updateField({ enabled }, enabled ? 'SuperAdmin Mandatory MFA enabled.' : 'SuperAdmin MFA disabled.', 'mfa-toggle-toast', true),
    [updateField],
  );
  const handleSelectMethod = useCallback(
    (method: string) => updateField({ method }, `Primary authenticator method set to: ${method}`, 'mfa-method-toast'),
    [updateField],
  );
  const handleToggleEnforceSuperadmin = useCallback(
    (enforceSuperadminsOnly: boolean) => updateField({ enforceSuperadminsOnly }, enforceSuperadminsOnly ? 'MFA strictly enforced for all SuperAdmins' : 'SuperAdmin-only enforcement relaxed', 'mfa-enforce-sa-toast'),
    [updateField],
  );
  const handleToggleRequireAdmins = useCallback(
    (requireForAdmins: boolean) => updateField({ requireForAdmins }, requireForAdmins ? 'MFA requirement extended to Library Admins' : 'Library Admin MFA requirement optional', 'mfa-req-adm-toast'),
    [updateField],
  );
  const handleToggleStepUp = useCallback(
    (stepUpAuth: boolean) => updateField({ stepUpAuth }, stepUpAuth ? 'Step-Up Authentication enabled' : 'Step-Up Authentication disabled', 'mfa-stepup-toast'),
    [updateField],
  );
  const handleGenerateRecoveryCodes = useCallback(() => {
    setTwoFA((prev) => ({ ...prev, recoveryCodes: generateMfaRecoveryCodes(), recoveryCodesGenerated: true }));
    toast.success('10 Fresh emergency recovery codes generated successfully', { id: 'mfa-gen-codes' });
  }, []);
  const handleSave = useCallback(async () => {
    const ok = await syncMfaPolicy(twoFA);
    if (ok) {
      toast.success('Multi-Factor Authentication policy rules saved.', { id: 'mfa-save-success' });
    }
  }, [syncMfaPolicy, twoFA]);

  return {
    loading,
    errorMessage,
    twoFA,
    enrollmentAccounts,
    handleToggleMfa,
    handleSelectMethod,
    handleToggleEnforceSuperadmin,
    handleToggleRequireAdmins,
    handleToggleStepUp,
    handleGenerateRecoveryCodes,
    handleSave,
  };
}
