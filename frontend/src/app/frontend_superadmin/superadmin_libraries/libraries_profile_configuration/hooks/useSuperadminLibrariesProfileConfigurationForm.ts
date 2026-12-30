// RESPONSIBILITY: Own TanStack Query v5 server state, RHF form state, idempotent mutations, and unsaved-changes guard.
// DATA FLOW: API (fetchLibraryProfile/updateLibraryProfile/changeLibraryProfilePassword) -> TanStack Query -> PageClient.
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';

import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { changeLibraryProfilePassword, fetchLibraryProfile, revokeLibraryProfileSession, updateLibraryProfile } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/api/superadmin_libraries_profile_configuration.api';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS, type ProfileConfigurationQueryScope } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/api/superadmin_libraries_profile_configuration.query_keys';
import { SuperadminLibrariesProfileConfigurationSchema, type LibraryProfileRecord, type SuperadminSystemProfileFormValues } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema';
import { useSuperadminLibrariesProfileConfigurationUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/hooks/useSuperadminLibrariesProfileConfigurationUnsavedChangesGuard';
import { buildProfileUpdatePayload, computeProfileInitials, EMPTY_PROFILE_DEFAULTS, toProfileFormValues } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/utils/SuperadminLibrariesProfileConfigurationMappers';
import { ProfileConfigurationRequestError, formatProfileConfigurationErrorTag } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/utils/SuperadminLibrariesProfileConfigurationError';

function readSessionScope(): ProfileConfigurationQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminLibrariesProfileConfigurationForm() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readSessionScope(), []);
  const profileKey = useMemo(() => SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS.scopedDetail(scope, 'self'), [scope]);
  const [profilePreviewMessage, setProfilePreviewMessage] = useState('');
  const [profileErrorMessage, setProfileErrorMessage] = useState('');
  const [avatarUploadMessage, setAvatarUploadMessage] = useState('');
  const saveIntentRef = useRef<{ sig: string; key: string } | null>(null);
  const passwordIntentRef = useRef<{ sig: string; key: string } | null>(null);

  const { register, handleSubmit, reset, watch, formState: { errors, isDirty } } = useForm<SuperadminSystemProfileFormValues>({
    resolver: zodResolver(SuperadminLibrariesProfileConfigurationSchema),
    defaultValues: EMPTY_PROFILE_DEFAULTS,
    mode: 'onBlur',
  });

  const profileQuery = useQuery<LibraryProfileRecord>({
    queryKey: profileKey,
    queryFn: async () => {
      const res = await fetchLibraryProfile();
      if (!res.success || !res.data) throw new Error(tCopy('COPY.PROFILE_LOAD_FAILED'));
      return res.data;
    },
  });

  useEffect(() => {
    if (profileQuery.data && !isDirty) reset(toProfileFormValues(profileQuery.data));
  }, [profileQuery.data, isDirty, reset]);

  useEffect(() => {
    if (profileQuery.isError) setProfileErrorMessage(tCopy('COPY.PROFILE_LOAD_FAILED'));
  }, [profileQuery.isError, tCopy]);

  const profileTelemetry = profileQuery.data ?? null;
  const watchedFullName = watch('fullName');
  const initials = useMemo(() => computeProfileInitials(watchedFullName || profileTelemetry?.fullName || ''), [watchedFullName, profileTelemetry?.fullName]);

  useSuperadminLibrariesProfileConfigurationUnsavedChangesGuard(isDirty, tCopy('COPY.UNSAVED_CHANGES_WARNING'));

  const refetchProfile = useCallback(async () => {
    setProfileErrorMessage('');
    setProfilePreviewMessage('');
    const result = await profileQuery.refetch();
    if (result.data) {
      reset(toProfileFormValues(result.data));
      setProfilePreviewMessage(tCopy('COPY.PROFILE_SYNCED'));
    } else if (result.isError) {
      setProfileErrorMessage(tCopy('COPY.PROFILE_LOAD_FAILED'));
    }
  }, [profileQuery, reset, tCopy]);

  const saveMutation = useMutation({
    mutationFn: async (data: SuperadminSystemProfileFormValues) => {
      const payload = buildProfileUpdatePayload(data);
      const sig = JSON.stringify(payload);
      if (!saveIntentRef.current || saveIntentRef.current.sig !== sig) saveIntentRef.current = { sig, key: createIdempotencyKey() };
      const res = await updateLibraryProfile(payload, saveIntentRef.current.key);
      if (!res.success) throw new ProfileConfigurationRequestError(tCopy('COPY.PROFILE_UPDATE_FAILED'), res.statusCode, res.errorCode);
      saveIntentRef.current = null;
      return { res, payload };
    },
    onSuccess: ({ res, payload }) => {
      if (res.data) {
        queryClient.setQueryData(profileKey, res.data);
        reset(toProfileFormValues(res.data));
      } else {
        reset(payload);
        void queryClient.invalidateQueries({ queryKey: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS.scopedAll(scope) });
      }
      setProfilePreviewMessage(tCopy('COPY.PROFILE_UPDATED_SUCCESS', { name: payload.fullName }));
    },
    onError: (err) => {
      setProfileErrorMessage(`${tCopy('COPY.PROFILE_UPDATE_FAILED')}${formatProfileConfigurationErrorTag(err)}`);
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) => {
      const sig = JSON.stringify([currentPassword, newPassword]);
      if (!passwordIntentRef.current || passwordIntentRef.current.sig !== sig) passwordIntentRef.current = { sig, key: createIdempotencyKey() };
      const res = await changeLibraryProfilePassword({ currentPassword, newPassword }, passwordIntentRef.current.key);
      if (!res.success) {
        const detail = typeof res.message === 'string' && res.message.trim().length > 0 ? res.message.trim() : tCopy('COPY.PROFILE_PWD_ERR_FAILED');
        throw new ProfileConfigurationRequestError(detail, res.statusCode, res.errorCode);
      }
      passwordIntentRef.current = null;
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS.scopedAll(scope) });
      return tCopy('COPY.PROFILE_PWD_SUCCESS');
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const res = await revokeLibraryProfileSession(sessionId);
      if (!res.success) throw new ProfileConfigurationRequestError(tCopy('COPY.PROFILE_SESSION_REVOKE_FAILED'), res.statusCode, res.errorCode);
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS.scopedAll(scope) });
      setProfilePreviewMessage(tCopy('COPY.PROFILE_SESSION_REVOKED_OK'));
    },
    onError: (err) => setProfileErrorMessage(`${tCopy('COPY.PROFILE_SESSION_REVOKE_FAILED')}${formatProfileConfigurationErrorTag(err)}`),
  });

  const handleSaveProfile = async (data: SuperadminSystemProfileFormValues) => {
    setProfileErrorMessage(''); setProfilePreviewMessage('');
    try { await saveMutation.mutateAsync(data); } catch { /* surfaced via onError */ }
  };
  const handleChangePassword = (currentPassword: string, newPassword: string): Promise<string> =>
    passwordMutation.mutateAsync({ currentPassword, newPassword });
  const handleRevokeSession = async (sessionId: string) => {
    setProfileErrorMessage(''); setProfilePreviewMessage('');
    try { await revokeSessionMutation.mutateAsync(sessionId); } catch { /* surfaced via onError */ }
  };

  return {
    tCopy, register, handleSubmit, errors, isDirty, initials, profileTelemetry,
    isLoadingProfile: profileQuery.isLoading, isRefreshingProfile: profileQuery.isFetching && !profileQuery.isLoading,
    refetchProfile, isSavingProfile: saveMutation.isPending, isChangingPassword: passwordMutation.isPending,
    revokingSessionId: revokeSessionMutation.isPending ? (revokeSessionMutation.variables ?? null) : null,
    profilePreviewMessage, setProfilePreviewMessage, profileErrorMessage, setProfileErrorMessage,
    avatarUploadMessage, setAvatarUploadMessage, handleSaveProfile, handleChangePassword, handleRevokeSession,
  };
}
