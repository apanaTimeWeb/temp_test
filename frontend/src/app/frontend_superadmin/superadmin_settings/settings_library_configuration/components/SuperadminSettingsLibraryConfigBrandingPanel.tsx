'use client';
// RESPONSIBILITY: Branding tab panel for Library Configuration defaults (extracted from PageClient).

import type { ChangeEvent, MutableRefObject } from 'react';
import type { FieldErrors, UseFormSetValue } from 'react-hook-form';
import { Save, Trash2, Upload } from 'lucide-react';
import type { SuperadminSystemSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/schemas/SuperadminSettingsGeneralSettingsLibraryConfigurationSchema';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCard as Card } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCard';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCardHeader as CardHeader } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCardHeader';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCardTitle as CardTitle } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCardTitle';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCardDescription as CardDescription } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCardDescription';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCardContent as CardContent } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCardContent';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationCardFooter as CardFooter } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationCardFooter';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationButton as Button } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationButton';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationInput as Input } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationInput';
import { SuperadminSettingsGeneralSettingsLibraryConfigurationLabel as Label } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationLabel';

interface Props {
  tCopy: (key: string) => string;
  form: SuperadminSystemSettingsFormValues;
  errors: FieldErrors<SuperadminSystemSettingsFormValues>;
  setValue: UseFormSetValue<SuperadminSystemSettingsFormValues>;
  logoInputRef: MutableRefObject<HTMLInputElement | null>;
  onImageSelected: (e: ChangeEvent<HTMLInputElement>, urlField: 'logoUrl' | 'upiQrUrl', nameField: 'logoFileName' | 'upiQrFileName', label: string) => void;
  isSaving: boolean;
  saveLabel: string;
  onSave: () => void;
}

export default function SuperadminSettingsLibraryConfigBrandingPanel({
  tCopy, form, errors, setValue, logoInputRef, onImageSelected, isSaving, saveLabel, onSave,
}: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{tCopy('COPY.BRANDING')}</CardTitle>
        <CardDescription>{tCopy('COPY.CUSTOMIZE_HOW_YOUR_LIBRARY_APPEARS_TO_USERS')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="logo-upload">{tCopy('COPY.LOGO')}</Label>
          <div id="logo-upload" className="flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl p-6 group text-center">
            {form.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.logoUrl} alt={tCopy('COPY.LOGO')} className="h-16 w-16 object-contain mb-3 rounded-lg" />
            ) : (
              <Upload size={24} className="text-text-secondary group-hover:text-primary-text motion-safe:transition-colors motion-reduce:transition-none mb-2" aria-hidden="true" />
            )}
            <input id="branding-logo-file" name="logoFile" ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => onImageSelected(e, 'logoUrl', 'logoFileName', 'Brand Logo')} className="hidden" aria-label={tCopy('COPY.LOGO')} />
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button type="button" variant="secondary" onClick={() => logoInputRef.current?.click()}>
                <Upload size={14} aria-hidden="true" />
                <span>{form.logoFileName ?? 'Upload Logo (PNG/JPG/WEBP, max 90 KB)'}</span>
              </Button>
              {form.logoUrl && (
                <Button type="button" variant="destructive" onClick={() => {
                  if (logoInputRef.current) logoInputRef.current.value = '';
                  setValue('logoUrl', null, { shouldDirty: true, shouldValidate: true });
                  setValue('logoFileName', null, { shouldDirty: true, shouldValidate: true });
                }}>
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Remove</span>
                </Button>
              )}
            </div>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="app-name">{tCopy('COPY.APP_NAME')}</Label>
          <Input id="app-name" value={form.appName} onChange={(e) => setValue('appName', e.target.value, { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.appName)} data-testid="superadmin_settings_library_configuration-app-name" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="primary-color">{tCopy('COPY.PRIMARY_COLOR')}</Label>
            <div className="flex items-center gap-2">
              <input aria-label={tCopy('COPY.PRIMARY_COLOR_2')} type="color" id="primary-color" name="primaryColor" value={form.primaryColor} onChange={(e) => setValue('primaryColor', e.target.value, { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.primaryColor)} className="h-11 w-12 rounded-lg border border-border bg-transparent cursor-pointer" data-testid="superadmin-system-system-settings-primary-color-1" />
              <Input aria-label={tCopy('COPY.PRIMARY_COLOR_TOKEN_VALUE')} value={form.primaryColor} onChange={(e) => setValue('primaryColor', e.target.value, { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.primaryColor)} className="font-mono text-xs" data-testid="superadmin-system-system-settings-page-client-input-1" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="secondary-color">{tCopy('COPY.SECONDARY_COLOR')}</Label>
            <div className="flex items-center gap-2">
              <input aria-label={tCopy('COPY.SECONDARY_COLOR_2')} type="color" id="secondary-color" name="secondaryColor" value={form.secondaryColor} onChange={(e) => setValue('secondaryColor', e.target.value, { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.secondaryColor)} className="h-11 w-12 rounded-lg border border-border bg-transparent cursor-pointer" data-testid="superadmin-system-system-settings-secondary-color-2" />
              <Input aria-label={tCopy('COPY.SECONDARY_COLOR_TOKEN_VALUE')} value={form.secondaryColor} onChange={(e) => setValue('secondaryColor', e.target.value, { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.secondaryColor)} className="font-mono text-xs" data-testid="superadmin-system-system-settings-page-client-input-2" />
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button id="save-branding-btn" disabled={isSaving} onClick={onSave} variant="primary" data-testid="superadmin_settings_library_configuration-save-branding-btn">
          <Save size={16} aria-hidden="true" /> {saveLabel}
        </Button>
      </CardFooter>
    </Card>
  );
}
