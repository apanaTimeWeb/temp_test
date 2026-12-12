'use client';

import {
  fetchAdminProfile,
  updateAdminProfile,
  updateAdminSettingsProfilePassword,
} from '@/app/frontend_admin/admin_settings/settings_profile/api/admin_settings_profile.api';
import { createIdempotencyKey } from '@/lib/api';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useAdminSettingsProfileRecord(enabled = true) {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void fetchAdminProfile()
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data || typeof res.data !== 'object') {
          if (!res.success) {
            toast.error(res.message || 'Failed to load profile', { id: 'admin-settings-profile-load-error' });
          }
          return;
        }
        setProfile(res.data);
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load profile', { id: 'admin-settings-profile-load-error' });
        }
      });
    return () => { active = false; };
  }, [enabled]);

  return profile;
}

export function useAdminSettingsProfileMutations() {
  const saveProfile = async (body: { libraryName: string; contactEmail: string; contactPhone: string }) => {
    const res = await updateAdminProfile(body);
    if (!res.success) {
      throw new Error(res.message || 'Failed to save profile settings.');
    }
    return res;
  };

  const changePassword = async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    const res = await updateAdminSettingsProfilePassword(body, createIdempotencyKey());
    if (!res.success) {
      throw new Error(res.message || 'Failed to update password');
    }
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('must_change_password');
    }
    return res;
  };

  return { saveProfile, changePassword };
}
