// DATA FLOW: settings_branch_info page -> this hook (TanStack Query v5 + RHF) -> settings_branch_info.api -> backend.

import {
  fetchManagerBranchInfo,
  fetchManagerBranchWifiCredentials,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/api/manager_settings_branch_info.api';
import { MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_branch_info/api/manager_settings_branch_info.query_keys';
import { EMPTY_BRANCH_INFO_DRAFT } from '@/app/frontend_manager/manager_settings/settings_branch_info/constants/ManagerSettingsBranchInfoConstants';
import { useManagerBranchInfoMutations } from '@/app/frontend_manager/manager_settings/settings_branch_info/hooks/useManagerSettingsBranchInfoMutations';
import {
  managerBranchInfoDraftSchema,
  type ManagerSettingsBranchInfoDraft,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import {
  BranchInfoApiError,
  resolveBranchInfoErrorKey,
  resolveSafeBranchInfoErrorMessage,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoFormatting';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from '@/lib/toast';

/** Encapsulates branch info form state, scoped live queries, and dirty-safe hydration. */
export function useManagerBranchInfoForm(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_branch_info.errors');
  const [isDraftValidated, setIsDraftValidated] = useState(false);
  const [scope, setScope] = useState<{ libraryId?: string; branchId: string | null; userId: string }>({
    libraryId,
    branchId: null,
    userId: 'active-manager',
  });

  useEffect(() => {
    const user = getCurrentUser('manager');
    setScope({
      libraryId: libraryId ?? (typeof user?.libraryId === 'string' && user.libraryId.trim() ? user.libraryId.trim() : undefined),
      branchId: typeof user?.branchId === 'string' && user.branchId.trim() ? user.branchId.trim() : null,
      userId: typeof user?.id === 'string' && user.id.trim() ? user.id.trim() : 'active-manager',
    });
  }, [libraryId]);

  const { register, watch, handleSubmit, reset, formState: { errors, isDirty } } = useForm<ManagerSettingsBranchInfoDraft>({
    resolver: zodResolver(managerBranchInfoDraftSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: EMPTY_BRANCH_INFO_DRAFT,
  });

  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  const query = useQuery({
    queryKey: MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.detail(scope.libraryId, scope.branchId, scope.userId),
    queryFn: async () => {
      const res = await fetchManagerBranchInfo();
      if (!res.success) {
        logger.warn('Branch settings fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new BranchInfoApiError(res.message ?? '', res.statusCode, res.errorCode);
      }
      return res.data;
    },
  });

  const wifiQuery = useQuery({
    queryKey: MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.wifiCredentials(scope.libraryId, scope.branchId, scope.userId),
    enabled: false,
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const res = await fetchManagerBranchWifiCredentials();
      if (!res.success) {
        logger.warn('Branch Wi-Fi credentials fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new BranchInfoApiError(res.message ?? '', res.statusCode, res.errorCode);
      }
      return res.data;
    },
  });

  useEffect(() => {
    if (query.data && typeof query.data === 'object' && !isDirtyRef.current) {
      const wifiPwd = typeof wifiQuery.data?.wifiPassword === 'string' ? wifiQuery.data.wifiPassword : '';
      reset({ ...EMPTY_BRANCH_INFO_DRAFT, ...query.data, ...(wifiPwd ? { wifiPassword: wifiPwd } : {}) });
    }
  }, [query.data, wifiQuery.data, reset]);

  useEffect(() => {
    if (!query.isError) return;
    const e = query.error instanceof BranchInfoApiError ? query.error : undefined;
    const fallback = tErrors(resolveBranchInfoErrorKey(e?.statusCode, e?.errorCode));
    toast.error(resolveSafeBranchInfoErrorMessage(e?.message, e?.statusCode, e?.errorCode, fallback), { id: 'branch-info-fetch-error' });
  }, [query.isError, query.error, tErrors]);

  useEffect(() => {
    if (!wifiQuery.isError) return;
    const e = wifiQuery.error instanceof BranchInfoApiError ? wifiQuery.error : undefined;
    const fallback = tErrors(resolveBranchInfoErrorKey(e?.statusCode, e?.errorCode));
    toast.error(resolveSafeBranchInfoErrorMessage(e?.message, e?.statusCode, e?.errorCode, fallback), { id: 'branch-wifi-fetch-error' });
  }, [wifiQuery.isError, wifiQuery.error, tErrors]);

  // Never fall back to libraryId as branchId (causes guaranteed 404).
  const loadedBranchId = (query.data as { branchId?: string } | undefined)?.branchId;
  const { updateMutation, wifiMutation } = useManagerBranchInfoMutations(
    scope.libraryId,
    loadedBranchId,
    () => setIsDraftValidated(true),
  );

  const branchData = watch();
  const onValidateLocalDraft = handleSubmit(async (data) => {
    if (updateMutation.isPending) return;
    try {
      await updateMutation.mutateAsync(data);
    } catch {
      // Error surfaced via onError toast
    }
  });

  const saveWifiSettings = async (wifi: { ssid: string; password: string; security: 'WPA' | 'WPA2' | 'WPA3' | 'WEP' | 'nopass' }) => {
    if (wifiMutation.isPending) return false;
    try {
      await wifiMutation.mutateAsync(wifi);
      return true;
    } catch {
      return false;
    }
  };

  return {
    register,
    errors,
    isDirty,
    isDraftValidated,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    isWifiError: wifiQuery.isError,
    hasWifiPassword: Boolean((query.data as { hasWifiPassword?: boolean } | undefined)?.hasWifiPassword),
    revealWifiCredentials: wifiQuery.refetch,
    refetch: query.refetch,
    isSaving: updateMutation.isPending || wifiMutation.isPending,
    branchData,
    saveWifiSettings,
    onValidateLocalDraft,
  };
}
