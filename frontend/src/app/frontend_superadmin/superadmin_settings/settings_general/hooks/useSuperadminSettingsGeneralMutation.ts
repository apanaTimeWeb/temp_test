// RESPONSIBILITY: Perform global settings mutation with UUIDv4 Idempotency-Key and TanStack Query cache reconciliation.
// DATA FLOW: Form submit -> useSuperadminSettingsGeneralMutation -> API PATCH -> TanStack Query invalidation -> Toast feedback
import { useMemo, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  updateSuperadminSettingsGeneral,
  resetSuperadminSettingsGeneral,
} from '@/app/frontend_superadmin/superadmin_settings/settings_general/api/superadmin_settings_general.api';
import { SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_settings/settings_general/api/superadmin_settings_general.query_keys';
import { readSettingsGeneralScope } from '@/app/frontend_superadmin/superadmin_settings/settings_general/utils/SuperadminSettingsGeneralEnvelope';
import { SettingsGeneralRequestError, formatSettingsGeneralErrorTag } from '@/app/frontend_superadmin/superadmin_settings/settings_general/utils/SuperadminSettingsGeneralError';
import type { SuperadminSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_general/types/SuperadminSettingsGeneralTypes';

export function useSuperadminSettingsGeneralMutation() {
  const tCopy = useTranslations('SUPERADMIN_SETTINGS');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readSettingsGeneralScope(), []);
  const scopedKey = useMemo(() => SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS.scopedDetail(scope, 'global'), [scope]);
  const saveKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const resetKeyRef = useRef<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: async (payload: SuperadminSettingsFormValues) => {
      const sig = JSON.stringify(payload);
      if (saveKeyRef.current?.sig !== sig) saveKeyRef.current = { sig, key: createIdempotencyKey() };
      const res = await updateSuperadminSettingsGeneral(payload, saveKeyRef.current.key);
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        const failure = res as { statusCode?: number; errorCode?: string };
        throw new SettingsGeneralRequestError('Failed to save global settings', failure.statusCode, failure.errorCode);
      }
      return res;
    },
    onSuccess: (response, variables) => {
      saveKeyRef.current = null;
      const nextData = (response && typeof response === 'object' && 'data' in response ? response.data : response) ?? variables;
      queryClient.setQueryData(scopedKey, nextData);
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS.scopedAll(scope) });
      toast.success(tCopy('COPY.GENERAL_SAVE_SUCCESS'), { id: 'superadmin-settings-save-success' });
    },
    onError: (err) => {
      toast.error(`${tCopy('COPY.GENERAL_SAVE_ERROR')}${formatSettingsGeneralErrorTag(err)}`, { id: 'superadmin-settings-save-error' });
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () => {
      const key = resetKeyRef.current ?? createIdempotencyKey();
      resetKeyRef.current = key;
      const res = await resetSuperadminSettingsGeneral(key);
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        const failure = res as { statusCode?: number; errorCode?: string };
        throw new SettingsGeneralRequestError('Failed to reset settings', failure.statusCode, failure.errorCode);
      }
      return res;
    },
    onSuccess: () => {
      resetKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS.scopedAll(scope) });
      toast.info(tCopy('COPY.GENERAL_RESET_SUCCESS'), { id: 'superadmin-settings-reset-success' });
    },
    onError: (err) => {
      toast.error(`${tCopy('COPY.GENERAL_RESET_ERROR')}${formatSettingsGeneralErrorTag(err)}`, { id: 'superadmin-settings-reset-error' });
    },
  });

  return {
    updateSettings: saveMutation,
    resetSettings: resetMutation,
    saveSettings: saveMutation.mutate,
    saveSettingsAsync: saveMutation.mutateAsync,
    isSaving: saveMutation.isPending,
    isResetting: resetMutation.isPending,
  };
}
