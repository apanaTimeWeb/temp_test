'use client';

import { changeManagerPassword } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { MANAGER_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.query_keys';
import {
  SecurityApiError,
  fingerprintSecurityPayload,
  nextSecurityIdempotencyKey,
  resolveSecurityErrorKey,
} from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityFormatting';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { clearMustChangePassword } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

/** DATA FLOW: PasswordForm -> useManagerSettingsSecurityPassword (TanStack Query v5) -> changeManagerPassword API. */
export function useManagerSettingsSecurityPassword() {
  const tErr = useTranslations('manager.manager_settings_security.errors');
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const queryClient = useQueryClient();
  const passwordKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const mutation = useMutation({
    mutationFn: async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
      const fp = fingerprintSecurityPayload(`${body.currentPassword}\0${body.newPassword}\0${body.confirmPassword}`);
      const slot = nextSecurityIdempotencyKey(passwordKeyRef.current, fp, createIdempotencyKey);
      passwordKeyRef.current = slot;
      const res = await changeManagerPassword(body, slot.key);
      if (!res.success) {
        logger.warn('Manager password change failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new SecurityApiError(resolveSafeApiErrorMessage(res.message, res.statusCode, ''), res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => {
      passwordKeyRef.current = null;
      clearMustChangePassword('manager');
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
      toast.success(tUi('password_updated_success'), { id: 'manager-security-password-updated' });
    },
    onError: (err) => {
      const e = err instanceof SecurityApiError ? err : undefined;
      toast.error(resolveSafeApiErrorMessage(e?.message, e?.statusCode, tErr(resolveSecurityErrorKey(err))), { id: 'manager-security-password-error' });
    },
  });

  const submitPasswordChange = useCallback(
    async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
      if (mutation.isPending) return { ok: false as const, error: tErr('ERR_CONFLICT') };
      try {
        await mutation.mutateAsync(body);
        return { ok: true as const };
      } catch (err) {
        const e = err instanceof SecurityApiError ? err : undefined;
        return { ok: false as const, error: resolveSafeApiErrorMessage(e?.message, e?.statusCode, tErr(resolveSecurityErrorKey(err))) };
      }
    },
    [mutation, tErr],
  );

  return { submitPasswordChange, isPending: mutation.isPending };
}
