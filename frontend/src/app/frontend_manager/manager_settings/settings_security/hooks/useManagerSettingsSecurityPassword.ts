'use client';

import { changeManagerPassword } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { MANAGER_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.query_keys';
import { createIdempotencyKey } from '@/lib/api';
import { clearMustChangePassword } from '@/lib/auth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: PasswordForm -> useManagerSettingsSecurityPassword (TanStack Query v5) -> changeManagerPassword API. */
export function useManagerSettingsSecurityPassword() {
  const queryClient = useQueryClient();
  const passwordKeyRef = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: async (body: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }) => {
      const key = passwordKeyRef.current ?? createIdempotencyKey();
      passwordKeyRef.current = key;
      const res = await changeManagerPassword(body, key);
      if (!res.success) {
        throw new Error(res.message || 'Unable to update password.');
      }
      return res.data;
    },
    onSuccess: () => {
      passwordKeyRef.current = null;
      clearMustChangePassword('manager');
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all });
      toast.success('Manager password updated successfully!', {
        id: 'manager-security-password-updated',
      });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'Unable to update password.';
      toast.error(msg, { id: 'manager-security-password-error' });
    },
  });

  const submitPasswordChange = useCallback(
    async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
      try {
        passwordKeyRef.current = createIdempotencyKey();
        await mutation.mutateAsync(body);
        return { ok: true as const };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to update password.';
        return { ok: false as const, error: msg };
      }
    },
    [mutation],
  );

  return { submitPasswordChange, isPending: mutation.isPending };
}
