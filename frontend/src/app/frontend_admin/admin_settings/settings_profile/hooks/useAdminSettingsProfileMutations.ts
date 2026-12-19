'use client';

import { ADMIN_SETTINGS_PROFILE_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.query_keys';
import {
  updateAdminProfile,
  updateAdminSettingsProfilePassword,
} from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.api';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { clearMustChangePassword } from '@/lib/auth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

export function useAdminSettingsProfileMutations() {
  const queryClient = useQueryClient();
  const saveKeyRef = useRef<string | null>(null);
  const passwordKeyRef = useRef<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: async (vars: {
      body: { libraryName: string; contactEmail: string; contactPhone: string; bio?: string };
      idempotencyKey: string;
    }) => {
      const res = await updateAdminProfile(vars.body, vars.idempotencyKey);
      if (!res.success) {
        throw new ApiResponseError(res.message || 'Failed to save profile settings.');
      }
      return res;
    },
    onSuccess: async () => {
      saveKeyRef.current = null;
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
        throw new ApiResponseError(res.message || 'Failed to update password');
      }
      clearMustChangePassword('admin');
      return res;
    },
    onSuccess: () => {
      passwordKeyRef.current = null;
    },
  });

  const saveProfile = async (body: { libraryName: string; contactEmail: string; contactPhone: string; bio?: string }) => {
    if (saveMutation.isPending) return undefined;
    const idempotencyKey = saveKeyRef.current ?? (saveKeyRef.current = createIdempotencyKey());
    return saveMutation.mutateAsync({ body, idempotencyKey });
  };

  const changePassword = async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    if (passwordMutation.isPending) return undefined;
    const idempotencyKey = passwordKeyRef.current ?? (passwordKeyRef.current = createIdempotencyKey());
    return passwordMutation.mutateAsync({ body, idempotencyKey });
  };

  return {
    saveProfile,
    changePassword,
    isSaving: saveMutation.isPending,
    isChangingPassword: passwordMutation.isPending,
  };
}
