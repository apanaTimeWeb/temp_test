// RESPONSIBILITY: Manage form state, TanStack Query v5 load/save/test-connection, and unsaved-changes guard for settings library configuration.
// DATA FLOW: PageClient -> Hook -> TanStack Query -> API -> backend controller.

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchLibraryConfigurationSettings,
  testLibraryConfigurationConnection,
  updateLibraryConfigurationSettings,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.api';
import { SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.query_keys';
import {
  SuperadminSettingsGeneralSettingsLibraryConfigurationSchema,
  type NotificationConnectionStatusDto,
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
  const [lastConnectionResult, setLastConnectionResult] = useState<NotificationConnectionStatusDto | null>(null);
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
    queryFn: fetchLibraryConfigurationSettings,
    staleTime: 60_000,
    gcTime: 300_000,
  });

  useEffect(() => {
    if (settingsQuery.data) {
      reset({
        ...INITIAL_LIBRARY_CONFIGURATION_VALUES,
        ...settingsQuery.data,
        logoUrl: settingsQuery.data.logoUrl ?? null,
        logoFileName: settingsQuery.data.logoFileName ?? null,
        upiQrUrl: settingsQuery.data.upiQrUrl ?? null,
        upiQrFileName: settingsQuery.data.upiQrFileName ?? null,
        notificationsEnabled: settingsQuery.data.notificationsEnabled ?? true,
        notificationChannel: settingsQuery.data.notificationChannel ?? 'EMAIL',
        notificationSenderId: settingsQuery.data.notificationSenderId ?? '',
      });
      return;
    }
    const defaultPrimary = readToken('--branding-primary-default');
    const defaultSecondary = readToken('--branding-accent-default');
    if (defaultPrimary) setValue('primaryColor', defaultPrimary, { shouldValidate: true });
    if (defaultSecondary) setValue('secondaryColor', defaultSecondary, { shouldValidate: true });
  }, [settingsQuery.data, reset, setValue]);

  const saveMutation = useMutation({
    mutationFn: async (data: SuperadminSystemSettingsFormValues) => {
      const key = saveKeyRef.current ?? createIdempotencyKey();
      saveKeyRef.current = key;
      return updateLibraryConfigurationSettings(
        {
          appName: data.appName,
          primaryColor: data.primaryColor,
          secondaryColor: data.secondaryColor,
          logoUrl: data.logoUrl ?? null,
          logoFileName: data.logoFileName ?? null,
          gracePeriod: data.gracePeriod,
          penaltyPerDay: data.penaltyPerDay,
          enableLateFees: data.enableLateFees,
          daysBefore: data.daysBefore,
          enableAutoSuspend: data.enableAutoSuspend,
          enableAutoRestore: data.enableAutoRestore,
          upiId: data.upiId,
          upiQrUrl: data.upiQrUrl ?? null,
          upiQrFileName: data.upiQrFileName ?? null,
          acceptCash: data.acceptCash,
          acceptUpi: data.acceptUpi,
          acceptCard: data.acceptCard,
          acceptBank: data.acceptBank,
          notificationsEnabled: data.notificationsEnabled ?? true,
          notificationChannel: data.notificationChannel ?? 'EMAIL',
          notificationSenderId: data.notificationSenderId ?? null,
          libraryName: data.libraryName,
          libraryTimezone: data.libraryTimezone,
          libraryCurrency: data.libraryCurrency,
        },
        key,
      );
    },
    onSuccess: (savedRecord) => {
      saveKeyRef.current = null;
      reset({
        ...INITIAL_LIBRARY_CONFIGURATION_VALUES,
        ...savedRecord,
        logoUrl: savedRecord.logoUrl ?? null,
        logoFileName: savedRecord.logoFileName ?? null,
        upiQrUrl: savedRecord.upiQrUrl ?? null,
        upiQrFileName: savedRecord.upiQrFileName ?? null,
        notificationsEnabled: savedRecord.notificationsEnabled ?? true,
        notificationChannel: savedRecord.notificationChannel ?? 'EMAIL',
        notificationSenderId: savedRecord.notificationSenderId ?? '',
      });
      setSaved(true);
      setSaveNotice('Library configuration settings saved to database.');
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
      return testLibraryConfigurationConnection(key);
    },
    onSuccess: (res) => {
      testKeyRef.current = null;
      setLastConnectionResult(res.status);
      toast.success(res.message || 'Notification connection verified', { id: 'settings-test-connection' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Connection check failed', {
        id: 'settings-test-connection',
      });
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

  const errorMessage = settingsQuery.isError
    ? settingsQuery.error instanceof Error
      ? settingsQuery.error.message
      : 'Failed to load library configuration'
    : null;

  return {
    form,
    errors,
    loading: settingsQuery.isPending,
    isRefreshing: settingsQuery.isFetching,
    errorMessage,
    saved,
    saveNotice,
    setValue,
    handleSave,
    isSaving: saveMutation.isPending,
    handleTestConnection,
    isTestingConnection: testConnectionMutation.isPending,
    lastConnectionResult,
    refetch: settingsQuery.refetch,
  };
}
