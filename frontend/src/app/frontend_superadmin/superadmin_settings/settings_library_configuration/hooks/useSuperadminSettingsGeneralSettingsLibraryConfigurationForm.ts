// RESPONSIBILITY: Manage form state, TanStack Query v5 load/save/test-connection, and unsaved-changes guard (<=150 lines).
// DATA FLOW: PageClient -> Hook -> TanStack Query -> API -> backend controller.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchLibraryConfigurationSettings, testLibraryConfigurationConnection, updateLibraryConfigurationSettings,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.api';
import { SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.query_keys';
import {
  SuperadminSettingsGeneralSettingsLibraryConfigurationSchema,
  type NotificationConnectionStatusDto, type SuperadminSystemSettingsFormValues,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/schemas/SuperadminSettingsGeneralSettingsLibraryConfigurationSchema';
import { INITIAL_LIBRARY_CONFIGURATION_VALUES } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/constants/SuperadminSettingsGeneralSettingsLibraryConfigurationStaticConstants';
import { useSuperadminSettingsGeneralSettingsLibraryConfigurationUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationUnsavedChangesGuard';
import {
  buildLibraryConfigUpdatePayload, readLibraryConfigCssToken, readLibraryConfigScope, toLibraryConfigFormValues,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/utils/SuperadminSettingsLibraryConfigEnvelope';

export function useSuperadminSettingsGeneralSettingsLibraryConfigurationForm() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readLibraryConfigScope(), []);
  const scopedKey = useMemo(() => SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS.scopedDetail(scope, 'defaults'), [scope]);
  const [saved, setSaved] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [lastConnectionResult, setLastConnectionResult] = useState<NotificationConnectionStatusDto | null>(null);
  const saveIntentRef = useRef<{ sig: string; key: string } | null>(null);
  const testKeyRef = useRef<string | null>(null);

  const { watch, setValue, reset, handleSubmit, formState: { errors, isDirty } } = useForm<SuperadminSystemSettingsFormValues>({
    resolver: zodResolver(SuperadminSettingsGeneralSettingsLibraryConfigurationSchema),
    defaultValues: INITIAL_LIBRARY_CONFIGURATION_VALUES,
  });

  useSuperadminSettingsGeneralSettingsLibraryConfigurationUnsavedChangesGuard(isDirty, tCopy('COPY.UNSAVED_CHANGES_WARNING'));
  const form = watch();

  const settingsQuery = useQuery({ queryKey: scopedKey, queryFn: fetchLibraryConfigurationSettings, staleTime: 60_000, gcTime: 300_000 });

  useEffect(() => {
    if (settingsQuery.data) { reset(toLibraryConfigFormValues(settingsQuery.data)); return; }
    const defaultPrimary = readLibraryConfigCssToken('--branding-primary-default');
    const defaultSecondary = readLibraryConfigCssToken('--branding-accent-default');
    if (defaultPrimary) setValue('primaryColor', defaultPrimary, { shouldValidate: true });
    if (defaultSecondary) setValue('secondaryColor', defaultSecondary, { shouldValidate: true });
  }, [settingsQuery.data, reset, setValue]);

  const saveMutation = useMutation({
    mutationFn: async (data: SuperadminSystemSettingsFormValues) => {
      const payload = buildLibraryConfigUpdatePayload(data);
      const sig = JSON.stringify(payload);
      const key = saveIntentRef.current?.sig === sig ? saveIntentRef.current.key : createIdempotencyKey();
      saveIntentRef.current = { sig, key };
      return updateLibraryConfigurationSettings(payload, key);
    },
    onSuccess: (savedRecord) => {
      saveIntentRef.current = null;
      queryClient.setQueryData(scopedKey, savedRecord);
      reset(toLibraryConfigFormValues(savedRecord));
      setSaved(true);
      setSaveNotice('Library configuration settings saved to database.');
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS.scopedAll(scope) });
      toast.success('Library configuration saved.', { id: 'superadmin:settings_library_configuration:save-success' });
    },
    onError: (err) => {
      toast.error('Operation failed', { id: 'superadmin:settings_library_configuration:save-error' });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      const key = testKeyRef.current ?? createIdempotencyKey();
      testKeyRef.current = key;
      return testLibraryConfigurationConnection(key);
    },
    onSuccess: (res) => {
      testKeyRef.current = null;
      setLastConnectionResult(res.status);
      toast.success(res.message || 'Notification connection verified', { id: 'settings-test-connection' });
    },
    onError: (err) => {
      toast.error('Connection check failed', { id: 'settings-test-connection' });
    },
  });

  const handleSave = handleSubmit((data) => { saveMutation.mutate(data); });
  const handleTestConnection = () => { if (!testConnectionMutation.isPending) testConnectionMutation.mutate(); };
  const errorMessage = settingsQuery.isError ? (settingsQuery.error instanceof Error ? settingsQuery.error.message : 'Failed to load library configuration') : null;

  return {
    form, errors, loading: settingsQuery.isPending, isRefreshing: settingsQuery.isFetching,
    errorMessage, saved, saveNotice, setValue, handleSave, isSaving: saveMutation.isPending,
    handleTestConnection, isTestingConnection: testConnectionMutation.isPending, lastConnectionResult,
    refetch: settingsQuery.refetch,
  };
}
