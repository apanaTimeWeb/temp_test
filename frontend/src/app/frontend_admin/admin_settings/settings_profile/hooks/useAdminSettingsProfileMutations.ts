'use client';

import { ADMIN_SETTINGS_PROFILE_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.query_keys';
import {
  updateAdminAccount,
  updateAdminProfile,
  updateAdminSettingsProfilePassword,
} from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.api';
import { toProfileApiError } from '@/app/frontend_admin/admin_settings/settings_profile/utils/resolveAdminSettingsProfileErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { clearMustChangePassword } from '@/lib/auth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

type FingerprintedKey = { sig: string; key: string } | null;

function resolveIdempotencyKey(ref: { current: FingerprintedKey }, sig: string): string {
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
}

/** Non-reversible FNV-1a 32-bit digest so plaintext passwords are never retained in fingerprint refs. */
function hashPasswordFingerprint(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

type SaveProfileBody = {
  libraryName: string;
  contactEmail: string;
  contactPhone: string;
  bio?: string;
  businessTimezone?: string;
  currencyCode?: string;
  initials?: string;
  logoUrl?: string;
};

export function useAdminSettingsProfileMutations() {
  const queryClient = useQueryClient();
  const saveKeyRef = useRef<FingerprintedKey>(null);
  const accountKeyRef = useRef<FingerprintedKey>(null);
  const passwordKeyRef = useRef<FingerprintedKey>(null);

  const saveMutation = useMutation({
    mutationFn: async (vars: { body: SaveProfileBody; idempotencyKey: string }) => {
      const res = await updateAdminProfile(vars.body, vars.idempotencyKey);
      if (!res.success) {
        throw toProfileApiError(res, 'Failed to save profile settings.');
      }
      return res;
    },
    onSuccess: async () => {
      saveKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.all });
    },
  });

  const accountMutation = useMutation({
    mutationFn: async (vars: { body: { displayName: string }; idempotencyKey: string }) => {
      const res = await updateAdminAccount(vars.body, vars.idempotencyKey);
      if (!res.success) {
        throw toProfileApiError(res, 'Failed to update account name.');
      }
      return res;
    },
    onSuccess: async () => {
      accountKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.all });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async (vars: {
      body: { currentPassword: string; newPassword: string; confirmPassword: string };
      idempotencyKey: string;
    }) => {
      const res = await updateAdminSettingsProfilePassword(vars.body, vars.idempotencyKey);
      if (!res.success) {
        throw toProfileApiError(res, 'Failed to update password');
      }
      clearMustChangePassword('admin');
      return res;
    },
    onSuccess: () => {
      passwordKeyRef.current = null;
    },
  });

  const saveProfile = async (body: SaveProfileBody) => {
    if (saveMutation.isPending) return undefined;
    const idempotencyKey = resolveIdempotencyKey(saveKeyRef, JSON.stringify({ op: 'SAVE_PROFILE', body }));
    return saveMutation.mutateAsync({ body, idempotencyKey });
  };

  const saveAccount = async (body: { displayName: string }) => {
    if (accountMutation.isPending) return undefined;
    const idempotencyKey = resolveIdempotencyKey(accountKeyRef, JSON.stringify({ op: 'UPDATE_ACCOUNT', body }));
    return accountMutation.mutateAsync({ body, idempotencyKey });
  };

  const changePassword = async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    if (passwordMutation.isPending) return undefined;
    const sig = `PW:${hashPasswordFingerprint(`${body.currentPassword}\u0000${body.newPassword}\u0000${body.confirmPassword}`)}`;
    const idempotencyKey = resolveIdempotencyKey(passwordKeyRef, sig);
    return passwordMutation.mutateAsync({ body, idempotencyKey });
  };

  return {
    saveProfile,
    saveAccount,
    changePassword,
    isSaving: saveMutation.isPending,
    isSavingAccount: accountMutation.isPending,
    isChangingPassword: passwordMutation.isPending,
  };
}
