'use client';
// RESPONSIBILITY: UPI payment and General tab panels for Library Configuration defaults.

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
  active: 'upi' | 'general';
  tCopy: (key: string) => string;
  form: SuperadminSystemSettingsFormValues;
  errors: FieldErrors<SuperadminSystemSettingsFormValues>;
  setValue: UseFormSetValue<SuperadminSystemSettingsFormValues>;
  qrInputRef: MutableRefObject<HTMLInputElement | null>;
  onImageSelected: (e: ChangeEvent<HTMLInputElement>, urlField: 'logoUrl' | 'upiQrUrl', nameField: 'logoFileName' | 'upiQrFileName', label: string) => void;
  isSaving: boolean;
  saveLabel: string;
  onSave: () => void;
}

export default function SuperadminSettingsLibraryConfigUpiGeneralPanel({
  active, tCopy, form, errors, setValue, qrInputRef, onImageSelected, isSaving, saveLabel, onSave,
}: Props) {
  if (active === 'upi') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tCopy('COPY.UPI_PAYMENT')}</CardTitle>
          <CardDescription>{tCopy('COPY.CONFIGURE_PAYMENT_METHODS_ACCEPTED_AT_YOUR_LIBRARY')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="upi-qr">{tCopy('COPY.UPI_QR_CODE')}</Label>
            <div id="upi-qr" className="flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl p-6 text-center">
              {form.upiQrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.upiQrUrl} alt={tCopy('COPY.UPI_QR_CODE')} className="h-24 w-24 object-contain mb-3 rounded-lg" />
              ) : (
                <Upload size={24} className="text-text-secondary mb-2" aria-hidden="true" />
              )}
              <input id="upi-qr-file" name="upiQrFile" ref={qrInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => onImageSelected(e, 'upiQrUrl', 'upiQrFileName', 'UPI QR Image')} className="hidden" aria-label={tCopy('COPY.UPI_QR_CODE')} />
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button type="button" variant="secondary" onClick={() => qrInputRef.current?.click()}>
                  <Upload size={14} aria-hidden="true" />
                  <span>{form.upiQrFileName ?? 'Upload UPI QR Image'}</span>
                </Button>
                {form.upiQrUrl && (
                  <Button type="button" variant="destructive" onClick={() => {
                    if (qrInputRef.current) qrInputRef.current.value = '';
                    setValue('upiQrUrl', null, { shouldDirty: true, shouldValidate: true });
                    setValue('upiQrFileName', null, { shouldDirty: true, shouldValidate: true });
                  }}>
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Remove</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="upi-id">{tCopy('COPY.UPI_ID')}</Label>
            <Input id="upi-id" placeholder={tCopy('COPY.OWNER_UPI')} value={form.upiId} onChange={(e) => setValue('upiId', e.target.value, { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.upiId)} data-testid="superadmin_settings_library_configuration-upi-id" />
          </div>
          <div className="space-y-3">
            <Label>{tCopy('COPY.ACCEPTED_PAYMENT_MODES')}</Label>
            {[
              { key: 'acceptCash', label: tCopy('COPY.CASH') },
              { key: 'acceptUpi', label: tCopy('COPY.UPI') },
              { key: 'acceptCard', label: tCopy('COPY.CARD') },
              { key: 'acceptBank', label: tCopy('COPY.BANK_TRANSFER') },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" id={`payment-${key}`} name={key} checked={Boolean(form[key as keyof SuperadminSystemSettingsFormValues])} onChange={(e) => setValue(key as 'acceptCash' | 'acceptUpi' | 'acceptCard' | 'acceptBank', e.target.checked, { shouldDirty: true, shouldValidate: true })} className="h-4 w-4 rounded border-border bg-card accent-primary" data-testid={`superadmin-system-system-settings-field-3-${String(key)}`} />
                <span className="text-sm text-text-primary">{label}</span>
              </label>
            ))}
          </div>
        </CardContent>
        <CardFooter>
          <Button id="save-upi-btn" disabled={isSaving} onClick={onSave} variant="primary" data-testid="superadmin_settings_library_configuration-save-upi-btn">
            <Save size={16} aria-hidden="true" /> {saveLabel}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tCopy('COPY.GENERAL')}</CardTitle>
        <CardDescription>{tCopy('COPY.BASIC_LIBRARY_CONFIGURATION')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="library-name">{tCopy('COPY.LIBRARY_NAME')}</Label>
          <Input id="library-name" value={form.libraryName} onChange={(e) => setValue('libraryName', e.target.value, { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.libraryName)} data-testid="superadmin_settings_library_configuration-library-name" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="library-timezone">{tCopy('COPY.TIMEZONE')}</Label>
          <Input id="library-timezone" value={form.libraryTimezone} onChange={(e) => setValue('libraryTimezone', e.target.value, { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.libraryTimezone)} data-testid="superadmin_settings_library_configuration-library-timezone" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="library-currency">{tCopy('COPY.CURRENCY')}</Label>
          <Input id="library-currency" value={form.libraryCurrency} onChange={(e) => setValue('libraryCurrency', e.target.value, { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.libraryCurrency)} data-testid="superadmin_settings_library_configuration-library-currency" />
        </div>
      </CardContent>
      <CardFooter>
        <Button id="save-general-btn" disabled={isSaving} onClick={onSave} variant="primary" data-testid="superadmin_settings_library_configuration-save-general-btn">
          <Save size={16} aria-hidden="true" /> {saveLabel}
        </Button>
      </CardFooter>
    </Card>
  );
}
