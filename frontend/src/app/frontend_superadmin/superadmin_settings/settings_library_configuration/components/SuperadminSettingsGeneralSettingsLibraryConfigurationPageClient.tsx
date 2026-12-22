'use client';
// RESPONSIBILITY: Top-level client view for Library Configuration defaults (<=300 lines).

import { useRef, useState, type ChangeEvent } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useSuperadminSettingsGeneralSettingsLibraryConfigurationForm } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationForm';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationButton as Button } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationButton';
import SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton';
import SuperadminSystemSettingsNotificationsSettingsPanel from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationNotificationsSettingsPanel';
import SuperadminSystemSettingsNavigation from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationNavigation';
import SuperadminSettingsLibraryConfigBrandingPanel from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsLibraryConfigBrandingPanel';
import SuperadminSettingsLibraryConfigRulesPanel from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsLibraryConfigRulesPanel';
import SuperadminSettingsLibraryConfigUpiGeneralPanel from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsLibraryConfigUpiGeneralPanel';
import SuperadminSettingsLibraryConfigSectionBoundary from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsLibraryConfigSectionBoundary';

const MAX_IMAGE_BYTES = 90 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export default function SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const [active, setActive] = useState('branding');
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  const {
    form, errors, loading, isRefreshing, errorMessage, saveNotice,
    setValue, handleSave, isSaving, handleTestConnection, isTestingConnection, lastConnectionResult, refetch,
  } = useSuperadminSettingsGeneralSettingsLibraryConfigurationForm();

  const handleImageSelected = (
    event: ChangeEvent<HTMLInputElement>,
    urlField: 'logoUrl' | 'upiQrUrl',
    nameField: 'logoFileName' | 'upiQrFileName',
    label: string,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) { toast.error(`${label}: only PNG, JPG, or WEBP images are allowed (SVG blocked for security).`); return; }
    if (file.size > MAX_IMAGE_BYTES) { toast.error(`${label} must be 90 KB or smaller to fit JSON settings payload limit.`); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const encoded = typeof reader.result === 'string' ? reader.result : '';
      if (!encoded.startsWith('data:image/')) { toast.error('Invalid image file encoding.'); return; }
      setValue(urlField, encoded, { shouldDirty: true, shouldValidate: true });
      setValue(nameField, file.name, { shouldDirty: true, shouldValidate: true });
      toast.success(`Selected ${file.name}. Click Save Settings to persist.`);
    };
    reader.readAsDataURL(file);
  };

  if (loading) return <SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton />;
  const saveLabel = isSaving ? tCopy('COPY.LIBCFG_SAVING_LABEL') : tCopy('COPY.SAVE_SETTINGS');
  const triggerSave = () => { void handleSave(); };

  return (
    <div className="w-full max-w-full min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Library Configuration Defaults</h1>
          <p className="text-xs text-text-secondary">
            Manage baseline branding, late fees, auto-suspension rules, UPI payment defaults, and notifications.
          </p>
        </div>
        <Button type="button" variant="ghost" disabled={isRefreshing} onClick={() => void refetch()} data-testid="superadmin_settings_library_configuration-refresh-btn">
          <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
          <span>{isRefreshing ? tCopy('COPY.LIBCFG_REFRESHING_LABEL') : tCopy('COPY.LIBCFG_REFRESH_LABEL')}</span>
        </Button>
      </div>

      {errorMessage && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-border bg-danger-bg p-3 text-sm text-danger-text">
          <span className="flex items-center gap-2"><AlertTriangle size={16} aria-hidden="true" /><span>{tCopy('COPY.LIBCFG_LOAD_ERROR')}</span></span>
          <Button type="button" variant="ghost" onClick={() => void refetch()}>{tCopy('COPY.LIBCFG_RETRY_LABEL')}</Button>
        </div>
      )}
      {saveNotice && <p className="rounded-lg border border-border bg-warning-bg p-3 text-sm text-warning-text" role="status">{saveNotice}</p>}
      {Object.keys(errors).length > 0 && <p className="rounded-lg border border-border bg-danger-bg p-3 text-sm text-danger-text" role="alert">Please correct the highlighted validation errors before saving.</p>}

      <div className="flex flex-col lg:flex-row gap-6">
        <SuperadminSystemSettingsNavigation active={active} onActiveChange={setActive} />
        <div className="flex-1 min-w-0">
          <SuperadminSettingsLibraryConfigSectionBoundary sectionName={active}>
            {active === 'branding' && (
              <SuperadminSettingsLibraryConfigBrandingPanel
                tCopy={tCopy} form={form} errors={errors} setValue={setValue}
                logoInputRef={logoInputRef} onImageSelected={handleImageSelected}
                isSaving={isSaving} saveLabel={saveLabel} onSave={triggerSave}
              />
            )}
            {(active === 'late-fee' || active === 'auto-suspend') && (
              <SuperadminSettingsLibraryConfigRulesPanel
                active={active} tCopy={tCopy} form={form} errors={errors} setValue={setValue}
                isSaving={isSaving} saveLabel={saveLabel} onSave={triggerSave}
              />
            )}
            {(active === 'upi' || active === 'general') && (
              <SuperadminSettingsLibraryConfigUpiGeneralPanel
                active={active} tCopy={tCopy} form={form} errors={errors} setValue={setValue}
                qrInputRef={qrInputRef} onImageSelected={handleImageSelected}
                isSaving={isSaving} saveLabel={saveLabel} onSave={triggerSave}
              />
            )}
            {active === 'notifications' && (
              <SuperadminSystemSettingsNotificationsSettingsPanel
                notificationsEnabled={form.notificationsEnabled ?? true}
                notificationChannel={form.notificationChannel ?? 'EMAIL'}
                notificationSenderId={form.notificationSenderId ?? ''}
                onToggleNotifications={(v) => setValue('notificationsEnabled', v, { shouldDirty: true, shouldValidate: true })}
                onChannelChange={(v) => setValue('notificationChannel', v, { shouldDirty: true, shouldValidate: true })}
                onSenderIdChange={(v) => setValue('notificationSenderId', v, { shouldDirty: true, shouldValidate: true })}
                isSaving={isSaving} onSave={triggerSave}
                onTestConnection={handleTestConnection} isTestingConnection={isTestingConnection}
                lastConnectionResult={lastConnectionResult}
              />
            )}
          </SuperadminSettingsLibraryConfigSectionBoundary>
        </div>
      </div>
    </div>
  );
}
