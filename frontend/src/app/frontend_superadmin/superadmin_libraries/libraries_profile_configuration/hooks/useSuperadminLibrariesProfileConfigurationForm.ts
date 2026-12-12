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
  fetchLibraryProfile,
  updateLibraryProfile,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/api/superadmin_libraries_profile_configuration.api';
import {
  SuperadminLibrariesProfileConfigurationSchema,
  type SuperadminSystemProfileFormValues,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_PREVIEW_DEFAULTS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/mocks/fixtures/SuperadminLibrariesProfileConfigurationPreviewDefaults';
import { useSuperadminLibrariesProfileConfigurationUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/hooks/useSuperadminLibrariesProfileConfigurationUnsavedChangesGuard';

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
  const [avatarUploadMessage, setAvatarUploadMessage] = useState('');
  const idempotencyKeyRef = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<SuperadminSystemProfileFormValues>({
    resolver: zodResolver(SuperadminLibrariesProfileConfigurationSchema),
    defaultValues: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_PREVIEW_DEFAULTS,
    mode: 'onBlur',
  });

  useEffect(() => {
    let active = true;
    void fetchLibraryProfile()
      .then((res) => {
        const payloadObj = extractSuperadminObject(res);
        if (active && payloadObj) {
          reset({
            ...SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_PREVIEW_DEFAULTS,
            ...(payloadObj as Partial<SuperadminSystemProfileFormValues>),
          });
        }
      })
      .catch(() => undefined);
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
      await updateLibraryProfile(
        {
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
        },
        idempotencyKeyRef.current,
      );
      idempotencyKeyRef.current = null;
      reset(data);
      setProfilePreviewMessage(`Profile updated successfully for ${data.fullName}!`);
    } catch (error) {
      setProfileErrorMessage(error instanceof Error ? error.message : 'Failed to update profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  return {
    tCopy,
    register,
    handleSubmit,
    errors,
    isDirty,
    isSavingProfile,
    profilePreviewMessage,
    setProfilePreviewMessage,
    profileErrorMessage,
    setProfileErrorMessage,
    avatarUploadMessage,
    setAvatarUploadMessage,
    handleSaveProfile,
  };
}
