// RESPONSIBILITY: Own React Hook Form state, API fetch/save lifecycle, and unsaved-changes guard for Superadmin profile configuration.
// DATA FLOW: API (fetchLibraryProfile/updateLibraryProfile) -> useSuperadminLibrariesProfileConfigurationForm -> SuperadminLibrariesProfileConfigurationPageClient.
'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';

import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { createIdempotencyKey } from '@/lib/api';
import {
  changeLibraryProfilePassword,
  fetchLibraryProfile,
  updateLibraryProfile,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/api/superadmin_libraries_profile_configuration.api';
import {
  SuperadminLibrariesProfileConfigurationSchema,
  type SuperadminSystemProfileFormValues,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema';
import { useSuperadminLibrariesProfileConfigurationUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/hooks/useSuperadminLibrariesProfileConfigurationUnsavedChangesGuard';

const EMPTY_PROFILE_DEFAULTS: SuperadminSystemProfileFormValues = {
  fullName: '',
  email: '',
  phone: '',
};

/**
 * @description Manages profile form state, backend hydration, and idempotent profile updates.
 * @dependencies Requires next-intl translation context and backend profile API.
 * @edge-case Reuses the generated Idempotency-Key across failed save retries until succeeded or changed.
 */
export function useSuperadminLibrariesProfileConfigurationForm() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const [profilePreviewMessage, setProfilePreviewMessage] = useState('');
  const [profileErrorMessage, setProfileErrorMessage] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [avatarUploadMessage, setAvatarUploadMessage] = useState('');
  const idempotencyKeyRef = useRef<string | null>(null);
  const passwordKeyRef = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<SuperadminSystemProfileFormValues>({
    resolver: zodResolver(SuperadminLibrariesProfileConfigurationSchema),
    defaultValues: EMPTY_PROFILE_DEFAULTS,
    mode: 'onBlur',
  });

  useEffect(() => {
    let active = true;
    void fetchLibraryProfile()
      .then((res) => {
        if (!res.success) {
          if (active) setProfileErrorMessage(res.message || 'Failed to load profile.');
          return;
        }
        const payloadObj = extractSuperadminObject(res);
        if (active && payloadObj) {
          reset({
            ...EMPTY_PROFILE_DEFAULTS,
            ...(payloadObj as Partial<SuperadminSystemProfileFormValues>),
          });
        }
      })
      .catch((err) => {
        if (active) setProfileErrorMessage(err instanceof Error ? err.message : 'Failed to load profile.');
      });
    return () => {
      active = false;
    };
  }, [reset]);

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
      reset(data);
      setProfilePreviewMessage(res.message || `Profile updated successfully for ${data.fullName}!`);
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
