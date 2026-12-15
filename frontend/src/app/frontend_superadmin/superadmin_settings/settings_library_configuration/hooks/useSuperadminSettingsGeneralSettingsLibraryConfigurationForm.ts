// RESPONSIBILITY: Manage form state, TanStack Query v5 load/save/test-connection, and unsaved-changes guard for settings library configuration.
// DATA FLOW: SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient -> useSuperadminSettingsGeneralSettingsLibraryConfigurationForm -> TanStack Query -> API -> backend controller.
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchLibraryConfigurationSettings,
  testLibraryConfigurationConnection,
  updateLibraryConfigurationSettings,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.api';
import { SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.query_keys';
import {
  SuperadminSettingsGeneralSettingsLibraryConfigurationSchema,
  type SuperadminSystemSettingsFormValues,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/schemas/SuperadminSettingsGeneralSettingsLibraryConfigurationSchema';
import { INITIAL_LIBRARY_CONFIGURATION_VALUES } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/constants/SuperadminSettingsGeneralSettingsLibraryConfigurationStaticConstants';
import { useSuperadminSettingsGeneralSettingsLibraryConfigurationUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationUnsavedChangesGuard';

function readToken(token: string): string {
  if (typeof window === 'undefined') return '';
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim();
}

export function useSuperadminSettingsGeneralSettingsLibraryConfigurationForm() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const saveKeyRef = useRef<string | null>(null);
  const testKeyRef = useRef<string | null>(null);

  const {
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<SuperadminSystemSettingsFormValues>({
    resolver: zodResolver(SuperadminSettingsGeneralSettingsLibraryConfigurationSchema),
    defaultValues: INITIAL_LIBRARY_CONFIGURATION_VALUES,
  });

  useSuperadminSettingsGeneralSettingsLibraryConfigurationUnsavedChangesGuard(
    isDirty,
    tCopy('COPY.UNSAVED_CHANGES_WARNING'),
  );

  const form = watch();

  const settingsQuery = useQuery({
    queryKey: SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS.all,
    queryFn: async () => {
      const res = await fetchLibraryConfigurationSettings();
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Failed to load library configuration');
      }
      return extractSuperadminObject(res) as Partial<SuperadminSystemSettingsFormValues> | null;
    },
    staleTime: 60_000,
    gcTime: 300_000,
  });

  // Effect contract: initialize CSS theme color defaults on mount.
  useEffect(() => {
    const defaultPrimary = readToken('--branding-primary-default');
    const defaultSecondary = readToken('--branding-accent-default');
    if (defaultPrimary) setValue('primaryColor', defaultPrimary, { shouldValidate: true });
    if (defaultSecondary) setValue('secondaryColor', defaultSecondary, { shouldValidate: true });
  }, [setValue]);

  // Effect contract: hydrate RHF state from live TanStack Query payload when loaded.
  useEffect(() => {
    if (settingsQuery.data) {
      reset({
        ...INITIAL_LIBRARY_CONFIGURATION_VALUES,
        ...settingsQuery.data,
      });
    }
  }, [settingsQuery.data, reset]);

  const saveMutation = useMutation({
    mutationFn: async (data: SuperadminSystemSettingsFormValues) => {
      const { updatedAt: _u, ...cleanPayload } = data as unknown as Record<string, unknown>;
      const key = saveKeyRef.current ?? createIdempotencyKey();
      saveKeyRef.current = key;
      const res = await updateLibraryConfigurationSettings(cleanPayload, key);
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Operation failed');
      }
      return data;
    },
    onSuccess: (data) => {
      saveKeyRef.current = null;
      reset(data);
      setSaved(true);
      setSaveNotice('Library configuration settings saved successfully.');
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS.all });
      toast.success('Library configuration saved.', {
        id: 'superadmin:settings_library_configuration:save-success',
      });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Operation failed', {
        id: 'superadmin:settings_library_configuration:save-error',
      });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      const key = testKeyRef.current ?? createIdempotencyKey();
      testKeyRef.current = key;
      const res = await testLibraryConfigurationConnection(key);
      if (!res.success) {
        throw new Error(res.message || 'Connection check failed');
      }
      return res;
    },
    onSuccess: (res) => {
      testKeyRef.current = null;
      toast.success(res.message || 'Notification connection verified', { id: 'settings-test-connection' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Connection check failed', { id: 'settings-test-connection' });
    },
  });

  const handleSave = handleSubmit((data) => {
    saveMutation.mutate(data);
  });

  const handleTestConnection = () => {
    if (!testConnectionMutation.isPending) {
      testConnectionMutation.mutate();
    }
  };

  return {
    form,
    errors,
    saved,
    saveNotice,
    setValue,
    handleSave,
    isSaving: saveMutation.isPending,
    handleTestConnection,
    isTestingConnection: testConnectionMutation.isPending,
  };
}
