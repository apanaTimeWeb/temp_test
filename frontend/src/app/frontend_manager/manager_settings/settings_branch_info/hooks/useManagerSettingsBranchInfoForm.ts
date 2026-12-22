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
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoFormatting';
import { logger } from '@/lib/logger';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

/** Encapsulates the branch info form, live backend loading, and validation state. */
export function useManagerBranchInfoForm(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_branch_info.errors');
  const [isDraftValidated, setIsDraftValidated] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ManagerSettingsBranchInfoDraft>({
    resolver: zodResolver(managerBranchInfoDraftSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: EMPTY_BRANCH_INFO_DRAFT,
  });

  const query = useQuery({
    queryKey: MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.detail(libraryId),
    queryFn: async () => {
      const res = await fetchManagerBranchInfo();
      if (!res.success) {
        logger.warn('Branch settings fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new BranchInfoApiError('Failed to load branch settings', res.statusCode, res.errorCode);
      }
      return res.data;
    },
  });

  const wifiQuery = useQuery({
    queryKey: MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.wifiCredentials(libraryId),
    enabled: query.isSuccess,
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const res = await fetchManagerBranchWifiCredentials();
      if (!res.success) {
        logger.warn('Branch Wi-Fi credentials fetch failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        return null;
      }
      return res.data;
    },
  });

  useEffect(() => {
    if (query.data && typeof query.data === 'object') {
      const wifiPwd = typeof wifiQuery.data?.wifiPassword === 'string' ? wifiQuery.data.wifiPassword : '';
      reset({ ...EMPTY_BRANCH_INFO_DRAFT, ...query.data, ...(wifiPwd ? { wifiPassword: wifiPwd } : {}) });
    }
  }, [query.data, wifiQuery.data, reset]);

  useEffect(() => {
    if (!query.isError) return;
    const e = query.error instanceof BranchInfoApiError ? query.error : undefined;
    toast.error(tErrors(resolveBranchInfoErrorKey(e?.statusCode, e?.errorCode)), { id: 'branch-info-fetch-error' });
  }, [query.isError, query.error, tErrors]);

  const loadedBranchId = (query.data as { branchId?: string } | undefined)?.branchId ?? libraryId;
  const { updateMutation, wifiMutation } = useManagerBranchInfoMutations(
    libraryId,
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

  const saveWifiSettings = async (wifi: { ssid: string; password: string; security: 'WPA' | 'WEP' | 'nopass' }) => {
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
    refetch: query.refetch,
    isSaving: updateMutation.isPending || wifiMutation.isPending,
    branchData,
    saveWifiSettings,
    onValidateLocalDraft,
  };
}
