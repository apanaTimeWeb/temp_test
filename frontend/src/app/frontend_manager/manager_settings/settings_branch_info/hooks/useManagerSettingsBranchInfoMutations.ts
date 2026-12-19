// DATA FLOW: useManagerBranchInfoForm -> retry-safe Idempotency-Key mutations -> settings_branch_info.api -> backend.

import { updateManagerBranchInfo } from '@/app/frontend_manager/manager_settings/settings_branch_info/api/manager_settings_branch_info.api';
import { MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_branch_info/api/manager_settings_branch_info.query_keys';
import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

export function useManagerBranchInfoMutations(
  libraryId: string | undefined,
  loadedBranchId: string | undefined,
  onSaved: () => void,
) {
  const queryClient = useQueryClient();
  const updateKeyRef = useRef<string | null>(null);
  const wifiKeyRef = useRef<string | null>(null);

  const updateMutation = useMutation({
    mutationFn: async (data: ManagerSettingsBranchInfoDraft) => {
      const key = (updateKeyRef.current ??= createIdempotencyKey());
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
        logger.warn('Branch settings update failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new Error('Failed to update branch settings');
      }
      return res.data;
    },
    onSuccess: () => {
      updateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.all });
      toast.success('Branch settings updated successfully.', { id: 'branch-info-save-success' });
      onSaved();
    },
    onError: () => {
      toast.error('Failed to update branch settings. Please try again.', { id: 'branch-info-save-error' });
    },
  });

  const wifiMutation = useMutation({
    mutationFn: async (wifi: { ssid: string; password: string; security: 'WPA' | 'WEP' | 'nopass' }) => {
      const key = (wifiKeyRef.current ??= createIdempotencyKey());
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
        logger.warn('Wi-Fi credentials update failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new Error('Failed to save Wi-Fi credentials');
      }
      return res.data;
    },
    onSuccess: () => {
      wifiKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.all });
      toast.success('Wi-Fi credentials saved.', { id: 'wifi-config-saved' });
    },
    onError: () => {
      toast.error('Failed to save Wi-Fi credentials. Please try again.', { id: 'wifi-config-save-error' });
    },
  });

  return { updateMutation, wifiMutation };
}
