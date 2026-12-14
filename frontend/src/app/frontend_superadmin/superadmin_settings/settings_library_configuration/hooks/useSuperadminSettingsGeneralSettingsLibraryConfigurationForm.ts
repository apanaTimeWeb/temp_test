// RESPONSIBILITY: Manage form state, live backend load/save, and unsaved-changes guard for settings library configuration.
// DATA FLOW: SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient -> useSuperadminSettingsGeneralSettingsLibraryConfigurationForm -> API -> backend controller.
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchLibraryConfigurationSettings,
  updateLibraryConfigurationSettings,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.api';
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
  const [saved, setSaved] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const saveKeyRef = useRef<string | null>(null);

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

  // Effect contract: initialize theme tokens and load live library configuration settings; cleanup prevents stale resets.
  useEffect(() => {
    const defaultPrimary = readToken('--branding-primary-default');
    const defaultSecondary = readToken('--branding-accent-default');
    if (defaultPrimary) setValue('primaryColor', defaultPrimary, { shouldValidate: true });
    if (defaultSecondary) setValue('secondaryColor', defaultSecondary, { shouldValidate: true });
    let active = true;
    void fetchLibraryConfigurationSettings()
      .then((res) => {
        if (!active) return;
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          toast.error(res.message || 'Failed to load library configuration', {
            id: 'superadmin:settings_library_configuration:load-error',
          });
          return;
        }
        const payloadObj = extractSuperadminObject(res);
        if (payloadObj) {
          reset({
            ...INITIAL_LIBRARY_CONFIGURATION_VALUES,
            ...(payloadObj as Partial<SuperadminSystemSettingsFormValues>),
          });
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load library configuration', {
            id: 'superadmin:settings_library_configuration:load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [reset, setValue]);

  const handleSave = handleSubmit((data) => {
    const { updatedAt: _u, ...cleanPayload } = data as unknown as Record<string, unknown>;
    const key = saveKeyRef.current ?? createIdempotencyKey();
    saveKeyRef.current = key;
    void updateLibraryConfigurationSettings(cleanPayload, key)
      .then((res) => {
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          toast.error(res.message || 'Operation failed', {
            id: 'superadmin:settings_library_configuration:save-error',
          });
          return;
        }
        saveKeyRef.current = null;
        reset(data);
        setSaved(true);
        setSaveNotice('Library configuration settings saved successfully.');
        toast.success('Library configuration saved.', {
          id: 'superadmin:settings_library_configuration:save-success',
        });
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Operation failed', {
          id: 'superadmin:settings_library_configuration:save-error',
        });
      });
  });

  return {
    form,
    errors,
    saved,
    saveNotice,
    setValue,
    handleSave,
  };
}
