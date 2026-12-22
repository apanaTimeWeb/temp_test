'use client';
// RESPONSIBILITY: Late-fee and auto-suspend tab panels for Library Configuration defaults.

import type { FieldErrors, UseFormSetValue } from 'react-hook-form';
import { Save } from 'lucide-react';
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
import { SuperadminSettingsGeneralSettingsLibraryConfigurationSwitch as Switch } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationSwitch';

interface Props {
  active: 'late-fee' | 'auto-suspend';
  tCopy: (key: string) => string;
  form: SuperadminSystemSettingsFormValues;
  errors: FieldErrors<SuperadminSystemSettingsFormValues>;
  setValue: UseFormSetValue<SuperadminSystemSettingsFormValues>;
  isSaving: boolean;
  saveLabel: string;
  onSave: () => void;
}

export default function SuperadminSettingsLibraryConfigRulesPanel({
  active, tCopy, form, errors, setValue, isSaving, saveLabel, onSave,
}: Props) {
  if (active === 'late-fee') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tCopy('COPY.LATE_FEE_RULES')}</CardTitle>
          <CardDescription>{tCopy('COPY.DEFINE_PENALTY_RULES_FOR_OVERDUE_PAYMENTS')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
            <div>
              <p id="enable-late-fees-label" className="text-sm font-medium text-text-primary">{tCopy('COPY.ENABLE_LATE_FEES')}</p>
              <p className="text-xs text-text-secondary">{tCopy('COPY.AUTOMATICALLY_APPLY_PENALTIES_AFTER_DUE_DATE')}</p>
            </div>
            <Switch id="enable-late-fees" aria-labelledby="enable-late-fees-label" checked={form.enableLateFees} onCheckedChange={(v) => setValue('enableLateFees', v, { shouldDirty: true, shouldValidate: true })} data-testid="superadmin-system-settings_library_configuration-switch-1" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="grace-period">{tCopy('COPY.GRACE_PERIOD')}</Label>
              <div className="flex items-center gap-2">
                <Input id="grace-period" type="number" value={Number.isFinite(form.gracePeriod) ? form.gracePeriod : ''} min={0} max={365} step={1} inputMode="numeric" onChange={(e) => setValue('gracePeriod', e.target.value === '' ? Number.NaN : Number(e.target.value), { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.gracePeriod)} data-testid="superadmin_settings_library_configuration-grace-period" />
                <span className="text-sm text-text-secondary whitespace-nowrap">{tCopy('COPY.DAYS')}</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="penalty-per-day">{tCopy('COPY.PENALTY_PER_DAY')}</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-text-secondary">₹</span>
                <Input id="penalty-per-day" type="number" value={Number.isFinite(form.penaltyPerDay) ? form.penaltyPerDay : ''} min={0} step="0.01" onChange={(e) => setValue('penaltyPerDay', e.target.value === '' ? Number.NaN : Number(e.target.value), { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.penaltyPerDay)} data-testid="superadmin_settings_library_configuration-penalty-per-day" />
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button id="save-latefee-btn" disabled={isSaving} onClick={onSave} variant="primary" data-testid="superadmin_settings_library_configuration-save-latefee-btn">
            <Save size={16} aria-hidden="true" /> {saveLabel}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tCopy('COPY.AUTO_SUSPEND_RULES')}</CardTitle>
        <CardDescription>{tCopy('COPY.CONFIGURE_AUTOMATIC_SEAT_SUSPENSION_FOR_DEFAULTERS')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
          <div>
            <p id="enable-auto-suspend-label" className="text-sm font-medium text-text-primary">{tCopy('COPY.ENABLE_AUTO_SUSPEND')}</p>
            <p className="text-xs text-text-secondary">{tCopy('COPY.SUSPEND_SEATS_AFTER_PAYMENT_OVERDUE')}</p>
          </div>
          <Switch id="enable-auto-suspend" aria-labelledby="enable-auto-suspend-label" checked={form.enableAutoSuspend} onCheckedChange={(v) => setValue('enableAutoSuspend', v, { shouldDirty: true, shouldValidate: true })} data-testid="superadmin-system-settings_library_configuration-switch-2" />
        </div>
        <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
          <div>
            <p id="enable-auto-restore-label" className="text-sm font-medium text-text-primary">{tCopy('COPY.AUTO_RESTORE_ON_PAYMENT')}</p>
            <p className="text-xs text-text-secondary">{tCopy('COPY.AUTOMATICALLY_RESTORE_WHEN_PAYMENT_IS_RECEIVED')}</p>
          </div>
          <Switch id="enable-auto-restore" aria-labelledby="enable-auto-restore-label" checked={form.enableAutoRestore} onCheckedChange={(v) => setValue('enableAutoRestore', v, { shouldDirty: true, shouldValidate: true })} data-testid="superadmin-system-settings_library_configuration-switch-3" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="days-before-suspend">{tCopy('COPY.DAYS_BEFORE_SUSPEND')}</Label>
          <div className="flex items-center gap-2">
            <Input id="days-before-suspend" type="number" value={Number.isFinite(form.daysBefore) ? form.daysBefore : ''} min={0} max={365} step={1} inputMode="numeric" onChange={(e) => setValue('daysBefore', e.target.value === '' ? Number.NaN : Number(e.target.value), { shouldDirty: true, shouldValidate: true })} aria-invalid={Boolean(errors.daysBefore)} className="max-w-30" data-testid="superadmin_settings_library_configuration-days-before-suspend" />
            <span className="text-sm text-text-secondary">{tCopy('COPY.DAYS_AFTER_DUE_DATE')}</span>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button id="save-autosuspend-btn" disabled={isSaving} onClick={onSave} variant="primary" data-testid="superadmin_settings_library_configuration-save-autosuspend-btn">
          <Save size={16} aria-hidden="true" /> {saveLabel}
        </Button>
      </CardFooter>
    </Card>
  );
}
