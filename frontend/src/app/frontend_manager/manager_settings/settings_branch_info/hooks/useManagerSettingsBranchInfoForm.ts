// DATA FLOW: settings_branch_info page -> this hook (TanStack Query v5 + RHF) -> settings_branch_info.api -> backend.

import {
  fetchManagerBranchInfo,
  updateManagerBranchInfo,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/api/manager_settings_branch_info.api';
import { MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_branch_info/api/manager_settings_branch_info.query_keys';
import { EMPTY_BRANCH_INFO_DRAFT } from '@/app/frontend_manager/manager_settings/settings_branch_info/constants/ManagerSettingsBranchInfoConstants';
import {
  managerBranchInfoDraftSchema,
  type ManagerSettingsBranchInfoDraft,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { createIdempotencyKey } from '@/lib/api';
import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

/** Encapsulates the branch info form, live backend loading, and validation state. */
export function useManagerBranchInfoForm(libraryId?: string) {
  const queryClient = useQueryClient();
  const [isDraftValidated, setIsDraftValidated] = useState(false);
  const updateKeyRef = useRef<string | null>(null);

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
        throw new Error(res.message || 'Failed to load branch settings');
      }
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (query.data && typeof query.data === 'object') {
      reset({ ...EMPTY_BRANCH_INFO_DRAFT, ...query.data });
    }
  }, [query.data, reset]);

  useEffect(() => {
    if (query.isError && query.error) {
      toast.error(
        query.error instanceof Error ? query.error.message : 'Failed to load branch settings',
        { id: 'branch-info-fetch-error' },
      );
    }
  }, [query.isError, query.error]);

  const updateMutation = useMutation({
    mutationFn: async (data: ManagerSettingsBranchInfoDraft) => {
      const key = updateKeyRef.current ?? createIdempotencyKey();
      updateKeyRef.current = key;
      const branchId = (data as { branchId?: string }).branchId ?? libraryId;
      const res = await updateManagerBranchInfo(
        {
          ...(branchId ? { branchId } : {}),
          timingLabel: data.workingHours || undefined,
          supportPhone: data.supportPhone || undefined,
          supportEmail: data.supportEmail || undefined,
          wifiSsid: data.wifiSsid || undefined,
          wifiPassword: data.wifiPassword || undefined,
          wifiSecurity: data.wifiSecurity || undefined,
          wifiFrequency: data.wifiFrequency || undefined,
          wifiInstructions: data.wifiInstructions || undefined,
        },
        key,
      );
      if (!res.success) {
        throw new Error(res.message || 'Failed to update branch settings');
      }
      return res.data;
    },
    onSuccess: () => {
      updateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.all });
      toast.success('Branch settings updated successfully.', { id: 'branch-info-save-success' });
      setIsDraftValidated(true);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update branch settings', {
        id: 'branch-info-save-error',
      });
    },
  });

  const branchData = watch();
  const onValidateLocalDraft = handleSubmit(async (data) => {
    try {
      updateKeyRef.current = createIdempotencyKey();
      await updateMutation.mutateAsync(data);
    } catch {
      // Error surfaced via onError toast
    }
  });

  const loadedBranchId = (query.data as { branchId?: string } | undefined)?.branchId ?? libraryId;

  const wifiMutation = useMutation({
    mutationFn: async (wifi: { ssid: string; password: string; security: 'WPA' | 'WEP' | 'nopass' }) => {
      const key = updateKeyRef.current ?? createIdempotencyKey();
      updateKeyRef.current = key;
      const res = await updateManagerBranchInfo(
        {
          ...(loadedBranchId ? { branchId: loadedBranchId } : {}),
          wifiSsid: wifi.ssid,
          wifiPassword: wifi.password,
          wifiSecurity: wifi.security,
        },
        key,
      );
      if (!res.success) {
        throw new Error(res.message || 'Failed to save Wi-Fi credentials');
      }
      return res.data;
    },
    onSuccess: () => {
      updateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.all });
      toast.success('Wi-Fi credentials saved.', { id: 'wifi-config-saved' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to save Wi-Fi credentials', {
        id: 'wifi-config-save-error',
      });
    },
  });

  const saveWifiSettings = async (wifi: { ssid: string; password: string; security: 'WPA' | 'WEP' | 'nopass' }) => {
    try {
      updateKeyRef.current = createIdempotencyKey();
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
