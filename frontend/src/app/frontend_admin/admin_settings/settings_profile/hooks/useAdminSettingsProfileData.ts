'use client';

import { ADMIN_SETTINGS_PROFILE_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.query_keys';
import {
  fetchAdminProfile,
  updateAdminProfile,
  updateAdminSettingsProfilePassword,
} from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.api';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

export function useAdminSettingsProfileRecord(enabled = true) {
  const profileQuery = useQuery({
    queryKey: ADMIN_SETTINGS_PROFILE_QUERY_KEYS.detail(),
    placeholderData: keepPreviousData,
    enabled,
    queryFn: async () => {
      const res = await fetchAdminProfile();
      if (!res.success || !res.data || typeof res.data !== 'object') {
        if (!res.success) {
          throw new Error(res.message || 'Failed to load profile');
        }
        return null;
      }
      return res.data;
    },
  });

  return profileQuery.data ?? null;
}

export function useAdminSettingsProfileMutations() {
  const queryClient = useQueryClient();
  const saveKeyRef = useRef<string | null>(null);
  const passwordKeyRef = useRef<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: async (vars: {
      body: { libraryName: string; contactEmail: string; contactPhone: string };
      idempotencyKey: string;
    }) => {
      const res = await updateAdminProfile(vars.body, vars.idempotencyKey);
      if (!res.success) {
        throw new Error(res.message || 'Failed to save profile settings.');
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
        throw new Error(res.message || 'Failed to update password');
      }
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('must_change_password');
      }
      return res;
    },
    onSuccess: () => {
      passwordKeyRef.current = null;
    },
  });

  const saveProfile = async (body: { libraryName: string; contactEmail: string; contactPhone: string }) => {
    const idempotencyKey = saveKeyRef.current ?? (saveKeyRef.current = createIdempotencyKey());
    return saveMutation.mutateAsync({ body, idempotencyKey });
  };

  const changePassword = async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    const idempotencyKey = passwordKeyRef.current ?? (passwordKeyRef.current = createIdempotencyKey());
    return passwordMutation.mutateAsync({ body, idempotencyKey });
  };

  return { saveProfile, changePassword };
}
