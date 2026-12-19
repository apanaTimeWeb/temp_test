'use client';

// RESPONSIBILITY: Mutation handlers & payload-scoped retry-safe idempotency for security_mfa.
// FLOW: useSuperadminSecurityMfa -> useSuperadminSecurityMfaMutations -> API & query cache reconciliation

import { useCallback, useRef, useState } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  dispatchMfaTestAuth,
  regenerateMfaRecoveryCodes,
  updateMfaPolicy,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/api/superadmin_security_mfa.api';
import { SUPERADMIN_SECURITY_MFA_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_mfa/api/superadmin_security_mfa.query_keys';
import { useSuperadminSecurityMfaConfirm } from '@/app/frontend_superadmin/superadmin_security/security_mfa/hooks/useSuperadminSecurityMfaConfirm';
import type { MfaPolicyState } from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaPolicyPanelsComponentTypes';
import {
  buildMfaPolicyPayload,
  mapMfaPolicyResponse,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/utils/SuperadminSecurityMfaMappers';

interface UseMfaMutationsArgs {
  cacheScope: string;
  queryClient: QueryClient;
  twoFARef: React.MutableRefObject<MfaPolicyState>;
  setTwoFA: React.Dispatch<React.SetStateAction<MfaPolicyState>>;
}

export function useSuperadminSecurityMfaMutations({
  cacheScope,
  queryClient,
  twoFARef,
  setTwoFA,
}: UseMfaMutationsArgs) {
  const confirmAction = useSuperadminSecurityMfaConfirm();
  const [saving, setSaving] = useState(false);
  const [regeneratingCodes, setRegeneratingCodes] = useState(false);
  const [testingAccountId, setTestingAccountId] = useState<string | null>(null);
  const updateIntentRef = useRef<{ sig: string; key: string } | null>(null);
  const regenKeyRef = useRef<string | null>(null);
  const testKeysRef = useRef<Map<string, string>>(new Map());

  const syncMfaPolicy = useCallback(async (next: MfaPolicyState, rollback: MfaPolicyState): Promise<boolean> => {
    const payload = buildMfaPolicyPayload(next);
    const sig = JSON.stringify(payload);
    if (!updateIntentRef.current || updateIntentRef.current.sig !== sig) {
      updateIntentRef.current = { sig, key: createIdempotencyKey() };
    }
    setSaving(true);
    try {
      const saved = await updateMfaPolicy(payload, updateIntentRef.current.key);
      updateIntentRef.current = null;
      setTwoFA((prev) => mapMfaPolicyResponse(prev, saved));
      queryClient.setQueryData(SUPERADMIN_SECURITY_MFA_QUERY_KEYS.scopedPolicy(cacheScope), saved);
      return true;
    } catch (err) {
      setTwoFA(rollback);
      toast.error('Failed to update MFA policy', {
        id: 'superadmin:security_mfa:update-error',
      });
      return false;
    } finally {
      setSaving(false);
    }
  }, [cacheScope, queryClient, setTwoFA]);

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
    [setTwoFA, syncMfaPolicy, twoFARef],
  );

  const handleGenerateRecoveryCodes = useCallback(() => {
    void confirmAction(
      'Regenerate 10 emergency break-glass recovery codes? Any previously issued recovery codes will be invalidated immediately.',
      { confirmLabel: 'Regenerate Codes', destructive: true },
    ).then(async (confirmed) => {
      if (!confirmed) return;
      const key = regenKeyRef.current ?? createIdempotencyKey();
      regenKeyRef.current = key;
      setRegeneratingCodes(true);
      try {
        const result = await regenerateMfaRecoveryCodes(key);
        regenKeyRef.current = null;
        setTwoFA((prev) => ({ ...prev, recoveryCodes: result.codes, recoveryCodesGenerated: result.codes.length > 0 }));
        queryClient.setQueryData(SUPERADMIN_SECURITY_MFA_QUERY_KEYS.scopedRecoveryCodes(cacheScope), result);
        toast.success('10 Fresh emergency recovery codes generated and saved to PostgreSQL.', { id: 'mfa-gen-codes' });
      } catch (err) {
        toast.error('Failed to regenerate recovery codes', { id: 'mfa-gen-codes-error' });
      } finally {
        setRegeneratingCodes(false);
      }
    });
  }, [cacheScope, confirmAction, queryClient, setTwoFA]);

  const handleTestAuth = useCallback(async (id: string) => {
    const key = testKeysRef.current.get(id) ?? createIdempotencyKey();
    testKeysRef.current.set(id, key);
    setTestingAccountId(id);
    try {
      const result = await dispatchMfaTestAuth(id, key);
      testKeysRef.current.delete(id);
      toast.success(`MFA verification challenge recorded for ${result.email}.`, { id: `mfa-test-${id}` });
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_SECURITY_MFA_QUERY_KEYS.scopedEnrollmentsAll(cacheScope) });
    } catch (err) {
      toast.error('Failed to dispatch MFA test auth', { id: `mfa-test-error-${id}` });
    } finally {
      setTestingAccountId(null);
    }
  }, [cacheScope, queryClient]);

  const handleSave = useCallback(async () => {
    const ok = await syncMfaPolicy(twoFARef.current, twoFARef.current);
    if (ok) toast.success('Multi-Factor Authentication policy rules saved to PostgreSQL.', { id: 'mfa-save-success' });
  }, [syncMfaPolicy, twoFARef]);

  return { saving, regeneratingCodes, testingAccountId, updateField, handleGenerateRecoveryCodes, handleTestAuth, handleSave };
}
