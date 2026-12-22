'use client';

import {
  revokeManagerSecuritySession,
  revokeOtherManagerSecuritySessions,
  updateManagerSecuritySettings,
} from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { MANAGER_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.query_keys';
import {
  SecurityApiError,
  fingerprintSecurityPayload,
  nextSecurityIdempotencyKey,
  resolveSecurityErrorKey,
} from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: useManagerSettingsSecurityData -> retry-safe Idempotency-Key mutations -> settings_security.api. */
export function useManagerSettingsSecurityMutations(
  onSessionRevoked: (sessionId: string) => void,
  onOthersRevoked: () => void,
) {
  const tErr = useTranslations('manager.manager_settings_security.errors');
  const queryClient = useQueryClient();
  const mfaKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const revokeKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const logoutAllKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const mfaMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const slot = nextSecurityIdempotencyKey(mfaKeyRef.current, fingerprintSecurityPayload(String(enabled)), createIdempotencyKey);
      mfaKeyRef.current = slot;
      const res = await updateManagerSecuritySettings({ mfaRequired: enabled }, slot.key);
      if (!res.success) {
        logger.warn('Security policy update failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError('Failed to update security policy', res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => {
      mfaKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
      toast.success('Security policy updated.', { id: 'manager-security-policy-updated' });
    },
    onError: (err) => {
      toast.error(tErr(resolveSecurityErrorKey(err)), { id: 'manager-security-policy-error' });
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const slot = nextSecurityIdempotencyKey(revokeKeyRef.current, fingerprintSecurityPayload(sessionId), createIdempotencyKey);
      revokeKeyRef.current = slot;
      const res = await revokeManagerSecuritySession(sessionId, slot.key);
      if (!res.success) {
        logger.warn('Security session revoke failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError('Failed to revoke session', res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: (_data, sessionId) => {
      revokeKeyRef.current = null;
      onSessionRevoked(sessionId);
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(tErr(resolveSecurityErrorKey(err)), { id: 'manager-security-revoke-session-error' });
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      const slot = nextSecurityIdempotencyKey(logoutAllKeyRef.current, 'revoke-others', createIdempotencyKey);
      logoutAllKeyRef.current = slot;
      const res = await revokeOtherManagerSecuritySessions(slot.key);
      if (!res.success) {
        logger.warn('Security revoke other sessions failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError('Failed to terminate other sessions', res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => {
      logoutAllKeyRef.current = null;
      onOthersRevoked();
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(tErr(resolveSecurityErrorKey(err)), { id: 'manager-security-logout-all-error' });
    },
  });

  return { mfaMutation, revokeSessionMutation, logoutAllMutation };
}
