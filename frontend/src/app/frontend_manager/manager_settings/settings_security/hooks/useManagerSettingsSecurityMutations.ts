'use client';

import {
  disableManagerMfa,
  revokeManagerSecuritySession,
  revokeOtherManagerSecuritySessions,
  setupManagerMfa,
  verifyManagerMfa,
} from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { MANAGER_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.query_keys';
import {
  SecurityApiError,
  fingerprintSecurityPayload,
  nextSecurityIdempotencyKey,
  resolveSecurityErrorKey,
} from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityFormatting';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { refreshAuthSession } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

/** DATA FLOW: useManagerSettingsSecurityData -> retry-safe Idempotency-Key MFA/session mutations -> settings_security.api. */
export function useManagerSettingsSecurityMutations(
  onSessionRevoked: (sessionId: string) => void,
  onOthersRevoked: () => void,
) {
  const tErr = useTranslations('manager.manager_settings_security.errors');
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const queryClient = useQueryClient();
  const setupKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const verifyKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const disableKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const revokeKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const logoutAllKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const setupMfaMutation = useMutation({
    mutationFn: async () => {
      const slot = nextSecurityIdempotencyKey(setupKeyRef.current, 'mfa-setup', createIdempotencyKey);
      setupKeyRef.current = slot;
      const res = await setupManagerMfa(slot.key);
      if (!res.success) {
        logger.warn('MFA setup failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError(resolveSafeApiErrorMessage(res.message, res.statusCode, ''), res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => { setupKeyRef.current = null; },
    onError: (err) => { const e = err instanceof SecurityApiError ? err : undefined; toast.error(resolveSafeApiErrorMessage(e?.message, e?.statusCode, tErr(resolveSecurityErrorKey(err))), { id: 'manager-security-mfa-setup-error' }); },
  });

  const verifyMfaMutation = useMutation({
    mutationFn: async (totpCode: string) => {
      const slot = nextSecurityIdempotencyKey(verifyKeyRef.current, fingerprintSecurityPayload(totpCode), createIdempotencyKey);
      verifyKeyRef.current = slot;
      const res = await verifyManagerMfa(totpCode, slot.key);
      if (!res.success) {
        logger.warn('MFA verify failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError(resolveSafeApiErrorMessage(res.message, res.statusCode, ''), res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => {
      verifyKeyRef.current = null;
      void refreshAuthSession('manager', true);
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
      toast.success(tUi('two_factor_activated_toast'), { id: 'manager-security-2fa-enabled' });
    },
    onError: (err) => { const e = err instanceof SecurityApiError ? err : undefined; toast.error(resolveSafeApiErrorMessage(e?.message, e?.statusCode, tErr(resolveSecurityErrorKey(err))), { id: 'manager-security-mfa-verify-error' }); },
  });

  const disableMfaMutation = useMutation({
    mutationFn: async (totpCode?: string) => {
      const slot = nextSecurityIdempotencyKey(disableKeyRef.current, fingerprintSecurityPayload(totpCode ?? 'disable'), createIdempotencyKey);
      disableKeyRef.current = slot;
      const res = await disableManagerMfa(totpCode, slot.key);
      if (!res.success) {
        logger.warn('MFA disable failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError(resolveSafeApiErrorMessage(res.message, res.statusCode, ''), res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => {
      disableKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
      toast.success(tUi('two_factor_disabled_toast'), { id: 'manager-security-2fa-disabled' });
    },
    onError: (err) => { const e = err instanceof SecurityApiError ? err : undefined; toast.error(resolveSafeApiErrorMessage(e?.message, e?.statusCode, tErr(resolveSecurityErrorKey(err))), { id: 'manager-security-mfa-disable-error' }); },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const slot = nextSecurityIdempotencyKey(revokeKeyRef.current, fingerprintSecurityPayload(sessionId), createIdempotencyKey);
      revokeKeyRef.current = slot;
      const res = await revokeManagerSecuritySession(sessionId, slot.key);
      if (!res.success) {
        logger.warn('Security session revoke failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError(resolveSafeApiErrorMessage(res.message, res.statusCode, ''), res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: (_data, sessionId) => {
      revokeKeyRef.current = null;
      onSessionRevoked(sessionId);
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
    },
    onError: (err) => { const e = err instanceof SecurityApiError ? err : undefined; toast.error(resolveSafeApiErrorMessage(e?.message, e?.statusCode, tErr(resolveSecurityErrorKey(err))), { id: 'manager-security-revoke-session-error' }); },
  });

  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      const slot = nextSecurityIdempotencyKey(logoutAllKeyRef.current, 'revoke-others', createIdempotencyKey);
      logoutAllKeyRef.current = slot;
      const res = await revokeOtherManagerSecuritySessions(slot.key);
      if (!res.success) {
        logger.warn('Security revoke other sessions failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError(resolveSafeApiErrorMessage(res.message, res.statusCode, ''), res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => {
      logoutAllKeyRef.current = null;
      onOthersRevoked();
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
    },
    onError: (err) => { const e = err instanceof SecurityApiError ? err : undefined; toast.error(resolveSafeApiErrorMessage(e?.message, e?.statusCode, tErr(resolveSecurityErrorKey(err))), { id: 'manager-security-logout-all-error' }); },
  });

  return { setupMfaMutation, verifyMfaMutation, disableMfaMutation, revokeSessionMutation, logoutAllMutation };
}
