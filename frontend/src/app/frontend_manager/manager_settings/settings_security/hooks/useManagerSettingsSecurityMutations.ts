'use client';

import {
  revokeManagerSecuritySession,
  revokeOtherManagerSecuritySessions,
  updateManagerSecuritySettings,
} from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { MANAGER_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.query_keys';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: useManagerSettingsSecurityData -> retry-safe Idempotency-Key mutations -> settings_security.api. */
export function useManagerSettingsSecurityMutations(
  onSessionRevoked: (sessionId: string) => void,
  onOthersRevoked: () => void,
) {
  const queryClient = useQueryClient();
  const mfaKeyRef = useRef<string | null>(null);
  const revokeKeyRef = useRef<string | null>(null);
  const logoutAllKeyRef = useRef<string | null>(null);

  const mfaMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const key = (mfaKeyRef.current ??= createIdempotencyKey());
      const res = await updateManagerSecuritySettings({ mfaRequired: enabled }, key);
      if (!res.success) {
        logger.warn('Security policy update failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new Error('Failed to update security policy');
      }
      return res.data;
    },
    onSuccess: () => {
      mfaKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
      toast.success('Security policy updated.', { id: 'manager-security-policy-updated' });
    },
    onError: () => {
      toast.error('Failed to update security policy. Please try again.', { id: 'manager-security-policy-error' });
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const key = (revokeKeyRef.current ??= createIdempotencyKey());
      const res = await revokeManagerSecuritySession(sessionId, key);
      if (!res.success) {
        logger.warn('Security session revoke failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new Error('Failed to revoke session');
      }
      return res.data;
    },
    onSuccess: (_data, sessionId) => {
      revokeKeyRef.current = null;
      onSessionRevoked(sessionId);
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
    },
    onError: () => {
      toast.error('Failed to revoke session. Please try again.', { id: 'manager-security-revoke-session-error' });
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      const key = (logoutAllKeyRef.current ??= createIdempotencyKey());
      const res = await revokeOtherManagerSecuritySessions(key);
      if (!res.success) {
        logger.warn('Security revoke other sessions failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new Error('Failed to terminate other sessions');
      }
      return res.data;
    },
    onSuccess: () => {
      logoutAllKeyRef.current = null;
      onOthersRevoked();
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
    },
    onError: () => {
      toast.error('Failed to terminate other sessions. Please try again.', { id: 'manager-security-logout-all-error' });
    },
  });

  return { mfaMutation, revokeSessionMutation, logoutAllMutation };
}
