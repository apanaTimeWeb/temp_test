// DATA FLOW: useManagerBranchInfoForm -> retry-safe Idempotency-Key mutations -> settings_branch_info.api -> backend.

import { updateManagerBranchInfo } from '@/app/frontend_manager/manager_settings/settings_branch_info/api/manager_settings_branch_info.api';
import { MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_branch_info/api/manager_settings_branch_info.query_keys';
import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import {
  BranchInfoApiError,
  nextBranchInfoIdempotencyKey,
  resolveBranchInfoErrorKey,
  resolveSafeBranchInfoErrorMessage,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/utils/ManagerSettingsBranchInfoFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

export function useManagerBranchInfoMutations(
  _libraryId: string | undefined,
  loadedBranchId: string | undefined,
  onSaved: () => void,
) {
  const tErrors = useTranslations('manager.manager_branch_info.errors');
  const tUi = useTranslations('manager.manager_branch_info.ui');
  const queryClient = useQueryClient();
  const updateKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const wifiKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const showErr = (err: unknown, id: string) => {
    const e = err instanceof BranchInfoApiError ? err : undefined;
    const fallback = tErrors(resolveBranchInfoErrorKey(e?.statusCode, e?.errorCode));
    toast.error(resolveSafeBranchInfoErrorMessage(e?.message, e?.statusCode, e?.errorCode, fallback), { id });
  };

  const updateMutation = useMutation({
    mutationFn: async (data: ManagerSettingsBranchInfoDraft) => {
      const branchId = (data as { branchId?: string }).branchId ?? loadedBranchId;
      const trimmedWifiPassword = (data.wifiPassword ?? '').trim();
      const body = {
        ...(branchId ? { branchId } : {}),
        timingLabel: data.workingHours ?? '',
        supportPhone: data.supportPhone ?? '',
        supportEmail: data.supportEmail ?? '',
        wifiSsid: data.wifiSsid ?? '',
        // Omit blank wifiPassword when updating general branch settings so redacted GET never wipes the stored DB secret.
        ...(trimmedWifiPassword ? { wifiPassword: trimmedWifiPassword } : {}),
        wifiSecurity: data.wifiSecurity,
        wifiFrequency: data.wifiFrequency ?? '',
        wifiInstructions: data.wifiInstructions ?? '',
      };
      const res = await updateManagerBranchInfo(body, nextBranchInfoIdempotencyKey(updateKeyRef, JSON.stringify(body), createIdempotencyKey));
      if (!res.success) {
        logger.warn('Branch settings update failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new BranchInfoApiError(res.message ?? '', res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => {
      updateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.all });
      toast.success(tUi('branch_settings_saved'), { id: 'branch-info-save-success' });
      onSaved();
    },
    onError: (err) => showErr(err, 'branch-info-save-error'),
  });

  const wifiMutation = useMutation({
    mutationFn: async (wifi: { ssid: string; password: string; security: 'WPA' | 'WPA2' | 'WPA3' | 'WEP' | 'nopass' }) => {
      const body = {
        ...(loadedBranchId ? { branchId: loadedBranchId } : {}),
        wifiSsid: wifi.ssid,
        wifiPassword: wifi.password,
        wifiSecurity: wifi.security,
      };
      const res = await updateManagerBranchInfo(body, nextBranchInfoIdempotencyKey(wifiKeyRef, JSON.stringify(body), createIdempotencyKey));
      if (!res.success) {
        logger.warn('Wi-Fi credentials update failed', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        throw new BranchInfoApiError(res.message ?? '', res.statusCode, res.errorCode);
      }
      return res.data;
    },
    onSuccess: () => {
      wifiKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.all });
      toast.success(tUi('wifi_credentials_saved'), { id: 'wifi-config-saved' });
    },
    onError: (err) => showErr(err, 'wifi-config-save-error'),
  });

  return { updateMutation, wifiMutation };
}
