// RESPONSIBILITY: Own React Hook Form state, API fetch/save lifecycle, and unsaved-changes guard for Superadmin profile configuration.
// DATA FLOW: API (fetchLibraryProfile/updateLibraryProfile) -> useSuperadminLibrariesProfileConfigurationForm -> SuperadminLibrariesProfileConfigurationPageClient.
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';

import { createIdempotencyKey } from '@/lib/api';
import {
  changeLibraryProfilePassword,
  fetchLibraryProfile,
  updateLibraryProfile,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/api/superadmin_libraries_profile_configuration.api';
import {
  SuperadminLibrariesProfileConfigurationSchema,
  type LibraryProfileRecord,
  type SuperadminSystemProfileFormValues,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema';
import { useSuperadminLibrariesProfileConfigurationUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/hooks/useSuperadminLibrariesProfileConfigurationUnsavedChangesGuard';

const EMPTY_PROFILE_DEFAULTS: SuperadminSystemProfileFormValues = {
  fullName: '',
  email: '',
  phone: '',
};

function computeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

/**
 * @description Manages profile form state, backend hydration, telemetry, and idempotent profile updates.
 * @dependencies Requires next-intl translation context and backend profile API.
 * @edge-case Reuses the generated Idempotency-Key across failed save retries until succeeded or changed.
 */
export function useSuperadminLibrariesProfileConfigurationForm() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const [profilePreviewMessage, setProfilePreviewMessage] = useState('');
  const [profileErrorMessage, setProfileErrorMessage] = useState('');
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [avatarUploadMessage, setAvatarUploadMessage] = useState('');
  const [profileTelemetry, setProfileTelemetry] = useState<LibraryProfileRecord | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);
  const passwordKeyRef = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<SuperadminSystemProfileFormValues>({
    resolver: zodResolver(SuperadminLibrariesProfileConfigurationSchema),
    defaultValues: EMPTY_PROFILE_DEFAULTS,
    mode: 'onBlur',
  });

  const watchedFullName = watch('fullName');
  const initials = useMemo(
    () => computeInitials(watchedFullName || profileTelemetry?.fullName || ''),
    [watchedFullName, profileTelemetry?.fullName],
  );

  const loadProfile = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshingProfile(true);
      setProfileErrorMessage('');
      setProfilePreviewMessage('');
    } else {
      setIsLoadingProfile(true);
    }
    try {
      const res = await fetchLibraryProfile();
      if (!res.success || !res.data) {
        setProfileErrorMessage(res.message || 'Failed to load profile.');
        return;
      }
      setProfileTelemetry(res.data);
      reset({
        fullName: res.data.fullName,
        email: res.data.email,
        phone: res.data.phone ?? '',
      });
      if (isManualRefresh) {
        setProfilePreviewMessage('Profile synced from backend database.');
      }
    } catch (err) {
      setProfileErrorMessage(err instanceof Error ? err.message : 'Failed to load profile.');
    } finally {
      setIsLoadingProfile(false);
      setIsRefreshingProfile(false);
    }
  }, [reset]);

  useEffect(() => {
    void loadProfile(false);
  }, [loadProfile]);

  useSuperadminLibrariesProfileConfigurationUnsavedChangesGuard(
    isDirty,
    tCopy('COPY.UNSAVED_CHANGES_WARNING'),
  );

  const handleSaveProfile = async (data: SuperadminSystemProfileFormValues) => {
    setIsSavingProfile(true);
    setProfileErrorMessage('');
    setProfilePreviewMessage('');
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createIdempotencyKey();
    }
    try {
      const res = await updateLibraryProfile(
        {
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
        },
        idempotencyKeyRef.current,
      );
      if (!res.success) {
        throw new Error(res.message || 'Failed to update profile.');
      }
      idempotencyKeyRef.current = null;
      if (res.data) {
        setProfileTelemetry(res.data);
        reset({
          fullName: res.data.fullName,
          email: res.data.email,
          phone: res.data.phone ?? '',
        });
      } else {
        reset(data);
      }
      setProfilePreviewMessage(res.message && res.message !== 'OK' ? res.message : `Profile updated successfully for ${data.fullName}!`);
    } catch (error) {
      setProfileErrorMessage(error instanceof Error ? error.message : 'Failed to update profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (currentPassword: string, newPassword: string): Promise<string> => {
    setIsChangingPassword(true);
    if (!passwordKeyRef.current) {
      passwordKeyRef.current = createIdempotencyKey();
    }
    try {
      const res = await changeLibraryProfilePassword(
        { currentPassword, newPassword },
        passwordKeyRef.current,
      );
      if (!res.success) {
        throw new Error(res.message || 'Failed to update master password.');
      }
      passwordKeyRef.current = null;
      await loadProfile(false);
      return res.message || 'Master security credentials updated successfully!';
    } finally {
      setIsChangingPassword(false);
    }
  };

  return {
    tCopy,
    register,
    handleSubmit,
    errors,
    isDirty,
    initials,
    profileTelemetry,
    isLoadingProfile,
    isRefreshingProfile,
    refetchProfile: () => loadProfile(true),
    isSavingProfile,
    isChangingPassword,
    profilePreviewMessage,
    setProfilePreviewMessage,
    profileErrorMessage,
    setProfileErrorMessage,
    avatarUploadMessage,
    setAvatarUploadMessage,
    handleSaveProfile,
    handleChangePassword,
  };
}
