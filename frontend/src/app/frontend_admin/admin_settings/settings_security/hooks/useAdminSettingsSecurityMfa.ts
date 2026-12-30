'use client';
// RESPONSIBILITY: Owns TanStack Query status, setup/verify/disable mutations, and Idempotency-Key lifecycle for admin MFA.
// FLOW: AdminSettingsSecurityMfaPanel -> this hook -> admin_settings_security_mfa.api (zero web-storage secret persistence).

import { disableAdminSecurityMfa, fetchAdminSecurityMfaStatus, setupAdminSecurityMfa, verifyAdminSecurityMfa, type AdminSecurityMfaSetupData, type AdminSecurityMfaStatus } from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security_mfa.api';
import { ADMIN_SETTINGS_SECURITY_QUERY_KEYS, readAdminSecurityQueryScope } from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.query_keys';
import { resolveAdminSettingsSecurityErrorMessage, toSecurityApiError } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { refreshAuthSession } from '@/lib/auth';
import { toast } from '@/lib/toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';

export const TOTP_CODE_RE = /^\d{6}$/;
export function sanitizeTotpInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

type KeyEntry = { code: string; key: string } | null;

export function useAdminSettingsSecurityMfa() {
  const t = useTranslations('ADMIN_SECURITY');
  const queryClient = useQueryClient();
  const statusQueryKey = ADMIN_SETTINGS_SECURITY_QUERY_KEYS.mfaStatus(readAdminSecurityQueryScope());

  const [setupData, setSetupData] = useState<AdminSecurityMfaSetupData | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [disableCode, setDisableCode] = useState('');
  const [disableError, setDisableError] = useState<string | null>(null);

  const setupKeyRef = useRef<string | null>(null);
  const verifyKeyRef = useRef<KeyEntry>(null);
  const disableKeyRef = useRef<KeyEntry>(null);

  const errorMsgs = useCallback(
    (generic: string) => ({ network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic }),
    [t],
  );
  const clearSetupState = useCallback(() => {
    setSetupData(null);
    setVerifyCode('');
    setVerifyError(null);
    setupKeyRef.current = null;
    verifyKeyRef.current = null;
  }, []);

  useEffect(() => () => {
    setSetupData(null);
    setupKeyRef.current = null;
    verifyKeyRef.current = null;
    disableKeyRef.current = null;
  }, []);

  const statusQuery = useQuery({
    queryKey: statusQueryKey,
    queryFn: async (): Promise<AdminSecurityMfaStatus> => {
      const res = await fetchAdminSecurityMfaStatus();
      if (!res.success || !res.data) throw toSecurityApiError(res, t('MFA_ERROR_LOAD_STATUS'));
      return res.data;
    },
  });

  const invalidateStatus = () => queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.mfaStatusRoot() });

  const setupMutation = useMutation({
    mutationFn: async (idempotencyKey: string) => {
      const res = await setupAdminSecurityMfa(idempotencyKey);
      if (!res.success || !res.data) throw toSecurityApiError(res, t('MFA_SETUP_ERROR'));
      return res.data;
    },
    onSuccess: (data) => {
      setupKeyRef.current = null;
      setSetupData(data);
      setVerifyCode('');
      setVerifyError(null);
    },
    onError: (err) => {
      if ((err as { statusCode?: number }).statusCode === StatusCodes.CONFLICT) {
        setupKeyRef.current = null;
        void invalidateStatus();
      }
      toast.error(resolveAdminSettingsSecurityErrorMessage(err, errorMsgs(t('MFA_SETUP_ERROR'))), { id: 'admin-security-mfa-setup-error' });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (vars: { code: string; idempotencyKey: string }) => {
      const res = await verifyAdminSecurityMfa(vars.code, vars.idempotencyKey);
      if (!res.success) throw toSecurityApiError(res, t('MFA_VERIFY_ERROR'));
      return res;
    },
    onSuccess: async () => {
      clearSetupState();
      await refreshAuthSession('admin', true);
      toast.success(t('MFA_ENABLE_SUCCESS'), { id: 'admin-security-mfa-enabled' });
      await invalidateStatus();
    },
    onError: (err) => setVerifyError(resolveAdminSettingsSecurityErrorMessage(err, errorMsgs(t('MFA_VERIFY_ERROR')))),
  });

  const disableMutation = useMutation({
    mutationFn: async (vars: { code: string; idempotencyKey: string }) => {
      const res = await disableAdminSecurityMfa(vars.code, vars.idempotencyKey);
      if (!res.success) throw toSecurityApiError(res, t('MFA_DISABLE_ERROR'));
      return res;
    },
    onSuccess: async () => {
      setDisableCode('');
      setDisableError(null);
      disableKeyRef.current = null;
      toast.success(t('MFA_DISABLE_SUCCESS'), { id: 'admin-security-mfa-disabled' });
      await invalidateStatus();
    },
    onError: (err) => setDisableError(resolveAdminSettingsSecurityErrorMessage(err, errorMsgs(t('MFA_DISABLE_ERROR')))),
  });

  const startSetup = () => {
    if (setupMutation.isPending) return;
    if (!setupKeyRef.current) setupKeyRef.current = createIdempotencyKey();
    setupMutation.mutate(setupKeyRef.current);
  };

  const runCodeMutation = (
    code: string, setErr: (msg: string | null) => void, keyRef: { current: KeyEntry },
    pending: boolean, mutate: (vars: { code: string; idempotencyKey: string }) => void,
  ) => {
    if (pending) return;
    if (!TOTP_CODE_RE.test(code)) { setErr(t('MFA_CODE_INVALID')); return; }
    setErr(null);
    if (keyRef.current?.code !== code) keyRef.current = { code, key: createIdempotencyKey() };
    mutate({ code, idempotencyKey: keyRef.current.key });
  };

  return {
    status: statusQuery.data, isLoading: statusQuery.isPending, isError: statusQuery.isError,
    statusError: statusQuery.error, refetchStatus: statusQuery.refetch, errorMsgs,
    setupData, verifyCode, setVerifyCode, verifyError, setVerifyError,
    disableCode, setDisableCode, disableError, setDisableError,
    isSettingUp: setupMutation.isPending, isVerifying: verifyMutation.isPending, isDisabling: disableMutation.isPending,
    startSetup, clearSetupState,
    submitVerify: () => runCodeMutation(verifyCode, setVerifyError, verifyKeyRef, verifyMutation.isPending, verifyMutation.mutate),
    submitDisable: () => runCodeMutation(disableCode, setDisableError, disableKeyRef, disableMutation.isPending, disableMutation.mutate),
  };
}
