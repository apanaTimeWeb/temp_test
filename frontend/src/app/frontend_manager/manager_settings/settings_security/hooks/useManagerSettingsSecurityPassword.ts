'use client';

import { changeManagerPassword } from '@/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: PasswordForm -> useManagerSettingsSecurityPassword -> changeManagerPassword API. */
export function useManagerSettingsSecurityPassword() {
  const isDemoMode = isFrontendDemoModeEnabled();

  const submitPasswordChange = useCallback(
    async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
      if (isDemoMode) {
        return { ok: true as const, isDemo: true as const };
      }
      try {
        const res = await changeManagerPassword(body);
        if (!res.success) {
          const msg = res.error || 'Unable to update password.';
          toast.error(msg, { id: 'manager-security-password-error' });
          return { ok: false as const, error: msg };
        }
        try {
          if (typeof window !== 'undefined') {
            window.localStorage.removeItem('must_change_password');
          }
        } catch {
          // ignore restricted storage
        }
        toast.success('Manager password updated successfully!', { id: 'manager-security-password-updated' });
        return { ok: true as const, isDemo: false as const };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to update password.';
        toast.error(msg, { id: 'manager-security-password-error' });
        return { ok: false as const, error: msg };
      }
    },
    [isDemoMode],
  );

  return { submitPasswordChange };
}
