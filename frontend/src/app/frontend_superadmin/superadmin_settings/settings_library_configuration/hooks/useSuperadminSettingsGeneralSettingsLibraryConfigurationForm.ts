// RESPONSIBILITY: Manage form state, live backend load/save, and unsaved-changes guard for settings library configuration.
// DATA FLOW: SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient -> useSuperadminSettingsGeneralSettingsLibraryConfigurationForm -> API -> backend controller.
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchLibraryConfigurationSettings,
  updateLibraryConfigurationSettings,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.api';
import {
  SuperadminSettingsGeneralSettingsLibraryConfigurationSchema,
  type SuperadminSystemSettingsFormValues,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/schemas/SuperadminSettingsGeneralSettingsLibraryConfigurationSchema';
import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_PREVIEW_DEFAULTS } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/mocks/fixtures/SuperadminSettingsLibraryConfigurationPreviewDefaults';
import { useSuperadminSettingsGeneralSettingsLibraryConfigurationUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationUnsavedChangesGuard';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

function readToken(token: string): string {
  if (typeof window === 'undefined') return '';
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim();
}

export function useSuperadminSettingsGeneralSettingsLibraryConfigurationForm() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const [saved, setSaved] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  const {
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<SuperadminSystemSettingsFormValues>({
    resolver: zodResolver(SuperadminSettingsGeneralSettingsLibraryConfigurationSchema),
    defaultValues: SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_PREVIEW_DEFAULTS,
  });

  useSuperadminSettingsGeneralSettingsLibraryConfigurationUnsavedChangesGuard(
    isDirty,
    tCopy('COPY.UNSAVED_CHANGES_WARNING'),
  );

  const form = watch();

  // Effect contract: initialize theme tokens and load live library configuration settings; cleanup prevents stale resets.
  useEffect(() => {
    setValue('primaryColor', readToken('--branding-primary-default'), { shouldValidate: true });
    setValue('secondaryColor', readToken('--branding-accent-default'), { shouldValidate: true });
    let active = true;
    void fetchLibraryConfigurationSettings()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          if (!isFrontendDemoModeEnabled()) {
            toast.error(res.message || 'Failed to load library configuration', {
              id: 'superadmin:settings_library_configuration:load-error',
            });
          }
          return;
        }
        const payloadObj = extractSuperadminObject(res);
        if (payloadObj) {
          reset({
            ...SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_PREVIEW_DEFAULTS,
            ...(payloadObj as Partial<SuperadminSystemSettingsFormValues>),
          });
        }
      })
      .catch((err) => {
        if (active && !isFrontendDemoModeEnabled()) {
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
    void updateLibraryConfigurationSettings(cleanPayload)
      .then((res) => {
        if (!res.success) {
          toast.error(res.message || 'Operation failed', {
            id: 'superadmin:settings_library_configuration:save-error',
          });
          return;
        }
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
