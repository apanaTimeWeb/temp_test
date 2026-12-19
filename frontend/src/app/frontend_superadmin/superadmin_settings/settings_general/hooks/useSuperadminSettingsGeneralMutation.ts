// RESPONSIBILITY: Perform global settings mutation with UUIDv4 Idempotency-Key and TanStack Query cache reconciliation.
// DATA FLOW: Form submit -> useSuperadminSettingsGeneralMutation -> API PATCH -> TanStack Query invalidation -> Toast feedback
import { useMemo, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  updateSuperadminSettingsGeneral,
  resetSuperadminSettingsGeneral,
} from '@/app/frontend_superadmin/superadmin_settings/settings_general/api/superadmin_settings_general.api';
import { SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_settings/settings_general/api/superadmin_settings_general.query_keys';
import { readSettingsGeneralScope } from '@/app/frontend_superadmin/superadmin_settings/settings_general/utils/SuperadminSettingsGeneralEnvelope';
import type { SuperadminSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_general/types/SuperadminSettingsGeneralTypes';

export function useSuperadminSettingsGeneralMutation() {
  const queryClient = useQueryClient();
  const scope = useMemo(() => readSettingsGeneralScope(), []);
  const scopedKey = useMemo(() => SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS.scopedDetail(scope, 'global'), [scope]);
  const saveKeyRef = useRef<string | null>(null);
  const resetKeyRef = useRef<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: async (payload: SuperadminSettingsFormValues) => {
      const key = saveKeyRef.current ?? createIdempotencyKey();
      saveKeyRef.current = key;
      const res = await updateSuperadminSettingsGeneral(payload, key);
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Failed to save global settings');
      }
      return res;
    },
    onSuccess: (response, variables) => {
      saveKeyRef.current = null;
      const nextData = (response && typeof response === 'object' && 'data' in response ? response.data : response) ?? variables;
      queryClient.setQueryData(scopedKey, nextData);
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS.scopedAll(scope) });
      toast.success((response && typeof response === 'object' && 'message' in response ? response.message : undefined) || 'Global settings saved successfully', { id: 'superadmin-settings-save-success' });
    },
    onError: (error: Error) => {
      toast.error('Failed to save global settings', { id: 'superadmin-settings-save-error' });
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () => {
      const key = resetKeyRef.current ?? createIdempotencyKey();
      resetKeyRef.current = key;
      const res = await resetSuperadminSettingsGeneral(key);
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Failed to reset settings');
      }
      return res;
    },
    onSuccess: () => {
      resetKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS.scopedAll(scope) });
      toast.info('Settings restored to system baseline defaults', { id: 'superadmin-settings-reset-success' });
    },
    onError: (error: Error) => {
      toast.error('Failed to reset settings', { id: 'superadmin-settings-reset-error' });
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
