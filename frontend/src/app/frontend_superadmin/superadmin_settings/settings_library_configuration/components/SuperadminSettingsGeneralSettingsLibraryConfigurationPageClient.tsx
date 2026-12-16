'use client';
// RESPONSIBILITY: Top-level client view for Library Configuration defaults; delegates form & API persistence to module hook.
// FLOW: Route -> PageClient -> useSuperadminSettingsGeneralSettingsLibraryConfigurationForm -> backend REST APIs -> PostgreSQL

import { useRef, useState, type ChangeEvent } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { AlertTriangle, RefreshCw, Save, Trash2, Upload } from 'lucide-react';
import { type SuperadminSystemSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/schemas/SuperadminSettingsGeneralSettingsLibraryConfigurationSchema';
import { useSuperadminSettingsGeneralSettingsLibraryConfigurationForm } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationForm';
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
import SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton';
import SuperadminSystemSettingsNotificationsSettingsPanel from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationNotificationsSettingsPanel';
import SuperadminSystemSettingsNavigation from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/components/SuperadminSettingsGeneralSettingsLibraryConfigurationNavigation';

const MAX_IMAGE_BYTES = 256 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']);

export default function SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const [active, setActive] = useState('branding');
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  const {
    form,
    errors,
    loading,
    isRefreshing,
    errorMessage,
    saveNotice,
    setValue,
    handleSave,
    isSaving,
    handleTestConnection,
    isTestingConnection,
    lastConnectionResult,
    refetch,
  } = useSuperadminSettingsGeneralSettingsLibraryConfigurationForm();

  const handleImageSelected = (
    event: ChangeEvent<HTMLInputElement>,
    urlField: 'logoUrl' | 'upiQrUrl',
    nameField: 'logoFileName' | 'upiQrFileName',
    label: string,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error(`${label}: only PNG, JPG, WEBP, or SVG images are allowed.`);
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(`${label} must be 256 KB or smaller.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const encoded = typeof reader.result === 'string' ? reader.result : '';
      if (!encoded.startsWith('data:image/')) {
        toast.error('Invalid image file encoding.');
        return;
      }
      setValue(urlField, encoded, { shouldDirty: true, shouldValidate: true });
      setValue(nameField, file.name, { shouldDirty: true, shouldValidate: true });
      toast.success(`Selected ${file.name}. Click Save Settings to persist.`);
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return <SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton />;
  }

  const saveLabel = isSaving ? 'Saving...' : tCopy('COPY.SAVE_SETTINGS');

  return (
    <div className="w-full max-w-full min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Library Configuration Defaults</h1>
          <p className="text-xs text-text-secondary">
            Manage baseline branding, late fees, auto-suspension rules, UPI payment defaults, and notifications.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          disabled={isRefreshing}
          onClick={() => void refetch()}
          data-testid="superadmin_settings_library_configuration-refresh-btn"
        >
          <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
        </Button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-3 text-sm text-danger"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{errorMessage}</span>
          </span>
          <Button type="button" variant="ghost" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}

      {saveNotice && (
        <p className="rounded-lg border border-border bg-warning-bg p-3 text-sm text-warning" role="status">
          {saveNotice}
        </p>
      )}
      {Object.keys(errors).length > 0 && (
        <p className="rounded-lg border border-border bg-danger-bg p-3 text-sm text-danger" role="alert">
          Please correct the highlighted validation errors before saving.
        </p>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        <SuperadminSystemSettingsNavigation active={active} onActiveChange={setActive} />

        <div className="flex-1 min-w-0">
          {active === 'branding' && (
            <Card>
              <CardHeader>
                <CardTitle>{tCopy('COPY.BRANDING')}</CardTitle>
                <CardDescription>{tCopy('COPY.CUSTOMIZE_HOW_YOUR_LIBRARY_APPEARS_TO_USERS')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="logo-upload">{tCopy('COPY.LOGO')}</Label>
                  <div
                    id="logo-upload"
                    className="flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl p-6 group text-center"
                  >
                    {form.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={form.logoUrl} alt={tCopy('COPY.LOGO')} className="h-16 w-16 object-contain mb-3 rounded-lg" />
                    ) : (
                      <Upload
                        size={24}
                        className="text-secondary group-hover:text-primary motion-safe:transition-colors motion-reduce:transition-none mb-2"
                      />
                    )}
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={(e) => handleImageSelected(e, 'logoUrl', 'logoFileName', 'Brand Logo')}
                      className="hidden"
                      aria-label={tCopy('COPY.LOGO')}
                    />
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button type="button" variant="secondary" onClick={() => logoInputRef.current?.click()}>
                        <Upload size={14} />
                        <span>{form.logoFileName ?? 'Upload Logo (PNG/JPG/WEBP/SVG)'}</span>
                      </Button>
                      {form.logoUrl && (
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => {
                            if (logoInputRef.current) logoInputRef.current.value = '';
                            setValue('logoUrl', null, { shouldDirty: true, shouldValidate: true });
                            setValue('logoFileName', null, { shouldDirty: true, shouldValidate: true });
                          }}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="app-name">{tCopy('COPY.APP_NAME')}</Label>
                  <Input
                    id="app-name"
                    value={form.appName}
                    onChange={(e) => setValue('appName', e.target.value, { shouldDirty: true, shouldValidate: true })}
                    aria-invalid={Boolean(errors.appName)}
                    data-testid="superadmin_settings_library_configuration-app-name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="primary-color">{tCopy('COPY.PRIMARY_COLOR')}</Label>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label={tCopy('COPY.PRIMARY_COLOR_2')}
                        type="color"
                        id="primary-color"
                        value={form.primaryColor}
                        onChange={(e) => setValue('primaryColor', e.target.value, { shouldDirty: true, shouldValidate: true })}
                        aria-invalid={Boolean(errors.primaryColor)}
                        className="h-10 w-12 rounded-lg border border-border bg-transparent cursor-pointer"
                        data-testid="superadmin-system-system-settings-primary-color-1"
                      />
                      <Input
                        aria-label={tCopy('COPY.PRIMARY_COLOR_TOKEN_VALUE')}
                        value={form.primaryColor}
                        onChange={(e) => setValue('primaryColor', e.target.value, { shouldDirty: true, shouldValidate: true })}
                        aria-invalid={Boolean(errors.primaryColor)}
                        className="font-mono text-xs"
                        data-testid="superadmin-system-system-settings-page-client-input-1"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="secondary-color">{tCopy('COPY.SECONDARY_COLOR')}</Label>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label={tCopy('COPY.SECONDARY_COLOR_2')}
                        type="color"
                        id="secondary-color"
                        value={form.secondaryColor}
                        onChange={(e) => setValue('secondaryColor', e.target.value, { shouldDirty: true, shouldValidate: true })}
                        aria-invalid={Boolean(errors.secondaryColor)}
                        className="h-10 w-12 rounded-lg border border-border bg-transparent cursor-pointer"
                        data-testid="superadmin-system-system-settings-secondary-color-2"
                      />
                      <Input
                        aria-label={tCopy('COPY.SECONDARY_COLOR_TOKEN_VALUE')}
                        value={form.secondaryColor}
                        onChange={(e) => setValue('secondaryColor', e.target.value, { shouldDirty: true, shouldValidate: true })}
                        aria-invalid={Boolean(errors.secondaryColor)}
                        className="font-mono text-xs"
                        data-testid="superadmin-system-system-settings-page-client-input-2"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  id="save-branding-btn"
                  disabled={isSaving}
                  onClick={() => {
                    void handleSave();
                  }}
                  variant="primary"
                  data-testid="superadmin_settings_library_configuration-save-branding-btn"
                >
                  <Save size={16} /> {saveLabel}
                </Button>
              </CardFooter>
            </Card>
          )}

          {active === 'late-fee' && (
            <Card>
              <CardHeader>
                <CardTitle>{tCopy('COPY.LATE_FEE_RULES')}</CardTitle>
                <CardDescription>{tCopy('COPY.DEFINE_PENALTY_RULES_FOR_OVERDUE_PAYMENTS')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
                  <div>
                    <p id="enable-late-fees-label" className="text-sm font-medium text-primary">
                      {tCopy('COPY.ENABLE_LATE_FEES')}
                    </p>
                    <p className="text-xs text-secondary">{tCopy('COPY.AUTOMATICALLY_APPLY_PENALTIES_AFTER_DUE_DATE')}</p>
                  </div>
                  <Switch
                    id="enable-late-fees"
                    aria-labelledby="enable-late-fees-label"
                    checked={form.enableLateFees}
                    onCheckedChange={(v) => setValue('enableLateFees', v, { shouldDirty: true, shouldValidate: true })}
                    data-testid="superadmin-system-settings_library_configuration-switch-1"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="grace-period">{tCopy('COPY.GRACE_PERIOD')}</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="grace-period"
                        type="number"
                        value={Number.isFinite(form.gracePeriod) ? form.gracePeriod : ''}
                        min={0}
                        max={365}
                        step={1}
                        inputMode="numeric"
                        onChange={(e) =>
                          setValue('gracePeriod', e.target.value === '' ? Number.NaN : Number(e.target.value), {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                        aria-invalid={Boolean(errors.gracePeriod)}
                        data-testid="superadmin_settings_library_configuration-grace-period"
                      />
                      <span className="text-sm text-secondary whitespace-nowrap">{tCopy('COPY.DAYS')}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="penalty-per-day">{tCopy('COPY.PENALTY_PER_DAY')}</Label>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-secondary">₹</span>
                      <Input
                        id="penalty-per-day"
                        type="number"
                        value={Number.isFinite(form.penaltyPerDay) ? form.penaltyPerDay : ''}
                        min={0}
                        step="0.01"
                        onChange={(e) =>
                          setValue('penaltyPerDay', e.target.value === '' ? Number.NaN : Number(e.target.value), {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                        aria-invalid={Boolean(errors.penaltyPerDay)}
                        data-testid="superadmin_settings_library_configuration-penalty-per-day"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  id="save-latefee-btn"
                  disabled={isSaving}
                  onClick={() => {
                    void handleSave();
                  }}
                  variant="primary"
                  data-testid="superadmin_settings_library_configuration-save-latefee-btn"
                >
                  <Save size={16} /> {saveLabel}
                </Button>
              </CardFooter>
            </Card>
          )}

          {active === 'auto-suspend' && (
            <Card>
              <CardHeader>
                <CardTitle>{tCopy('COPY.AUTO_SUSPEND_RULES')}</CardTitle>
                <CardDescription>{tCopy('COPY.CONFIGURE_AUTOMATIC_SEAT_SUSPENSION_FOR_DEFAULTERS')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
                  <div>
                    <p id="enable-auto-suspend-label" className="text-sm font-medium text-primary">
                      {tCopy('COPY.ENABLE_AUTO_SUSPEND')}
                    </p>
                    <p className="text-xs text-secondary">{tCopy('COPY.SUSPEND_SEATS_AFTER_PAYMENT_OVERDUE')}</p>
                  </div>
                  <Switch
                    id="enable-auto-suspend"
                    aria-labelledby="enable-auto-suspend-label"
                    checked={form.enableAutoSuspend}
                    onCheckedChange={(v) => setValue('enableAutoSuspend', v, { shouldDirty: true, shouldValidate: true })}
                    data-testid="superadmin-system-settings_library_configuration-switch-2"
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
                  <div>
                    <p id="enable-auto-restore-label" className="text-sm font-medium text-primary">
                      {tCopy('COPY.AUTO_RESTORE_ON_PAYMENT')}
                    </p>
                    <p className="text-xs text-secondary">{tCopy('COPY.AUTOMATICALLY_RESTORE_WHEN_PAYMENT_IS_RECEIVED')}</p>
                  </div>
                  <Switch
                    id="enable-auto-restore"
                    aria-labelledby="enable-auto-restore-label"
                    checked={form.enableAutoRestore}
                    onCheckedChange={(v) => setValue('enableAutoRestore', v, { shouldDirty: true, shouldValidate: true })}
                    data-testid="superadmin-system-settings_library_configuration-switch-3"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="days-before-suspend">{tCopy('COPY.DAYS_BEFORE_SUSPEND')}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="days-before-suspend"
                      type="number"
                      value={Number.isFinite(form.daysBefore) ? form.daysBefore : ''}
                      min={0}
                      max={365}
                      step={1}
                      inputMode="numeric"
                      onChange={(e) =>
                        setValue('daysBefore', e.target.value === '' ? Number.NaN : Number(e.target.value), {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      aria-invalid={Boolean(errors.daysBefore)}
                      className="max-w-30"
                      data-testid="superadmin_settings_library_configuration-days-before-suspend"
                    />
                    <span className="text-sm text-secondary">{tCopy('COPY.DAYS_AFTER_DUE_DATE')}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  id="save-autosuspend-btn"
                  disabled={isSaving}
                  onClick={() => {
                    void handleSave();
                  }}
                  variant="primary"
                  data-testid="superadmin_settings_library_configuration-save-autosuspend-btn"
                >
                  <Save size={16} /> {saveLabel}
                </Button>
              </CardFooter>
            </Card>
          )}

          {active === 'upi' && (
            <Card>
              <CardHeader>
                <CardTitle>{tCopy('COPY.UPI_PAYMENT')}</CardTitle>
                <CardDescription>{tCopy('COPY.CONFIGURE_PAYMENT_METHODS_ACCEPTED_AT_YOUR_LIBRARY')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="upi-qr">{tCopy('COPY.UPI_QR_CODE')}</Label>
                  <div
                    id="upi-qr"
                    className="flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl p-6 text-center"
                  >
                    {form.upiQrUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={form.upiQrUrl} alt={tCopy('COPY.UPI_QR_CODE')} className="h-24 w-24 object-contain mb-3 rounded-lg" />
                    ) : (
                      <Upload size={24} className="text-secondary mb-2" />
                    )}
                    <input
                      ref={qrInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={(e) => handleImageSelected(e, 'upiQrUrl', 'upiQrFileName', 'UPI QR Image')}
                      className="hidden"
                      aria-label={tCopy('COPY.UPI_QR_CODE')}
                    />
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button type="button" variant="secondary" onClick={() => qrInputRef.current?.click()}>
                        <Upload size={14} />
                        <span>{form.upiQrFileName ?? 'Upload UPI QR Image'}</span>
                      </Button>
                      {form.upiQrUrl && (
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => {
                            if (qrInputRef.current) qrInputRef.current.value = '';
                            setValue('upiQrUrl', null, { shouldDirty: true, shouldValidate: true });
                            setValue('upiQrFileName', null, { shouldDirty: true, shouldValidate: true });
                          }}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="upi-id">{tCopy('COPY.UPI_ID')}</Label>
                  <Input
                    id="upi-id"
                    placeholder={tCopy('COPY.OWNER_UPI')}
                    value={form.upiId}
                    onChange={(e) => setValue('upiId', e.target.value, { shouldDirty: true, shouldValidate: true })}
                    aria-invalid={Boolean(errors.upiId)}
                    data-testid="superadmin_settings_library_configuration-upi-id"
                  />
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
                      <input
                        type="checkbox"
                        id={`payment-${key}`}
                        checked={Boolean(form[key as keyof SuperadminSystemSettingsFormValues])}
                        onChange={(e) =>
                          setValue(key as 'acceptCash' | 'acceptUpi' | 'acceptCard' | 'acceptBank', e.target.checked, {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                        className="h-4 w-4 rounded border-border bg-card accent-primary"
                        data-testid={`superadmin-system-system-settings-field-3-${String(key)}`}
                      />
                      <span className="text-sm text-primary">{label}</span>
                    </label>
                  ))}
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  id="save-upi-btn"
                  disabled={isSaving}
                  onClick={() => {
                    void handleSave();
                  }}
                  variant="primary"
                  data-testid="superadmin_settings_library_configuration-save-upi-btn"
                >
                  <Save size={16} /> {saveLabel}
                </Button>
              </CardFooter>
            </Card>
          )}

          {active === 'notifications' && (
            <SuperadminSystemSettingsNotificationsSettingsPanel
              notificationsEnabled={form.notificationsEnabled ?? true}
              notificationChannel={form.notificationChannel ?? 'EMAIL'}
              notificationSenderId={form.notificationSenderId ?? ''}
              onToggleNotifications={(v) =>
                setValue('notificationsEnabled', v, { shouldDirty: true, shouldValidate: true })
              }
              onChannelChange={(v) =>
                setValue('notificationChannel', v, { shouldDirty: true, shouldValidate: true })
              }
              onSenderIdChange={(v) =>
                setValue('notificationSenderId', v, { shouldDirty: true, shouldValidate: true })
              }
              isSaving={isSaving}
              onSave={() => {
                void handleSave();
              }}
              onTestConnection={handleTestConnection}
              isTestingConnection={isTestingConnection}
              lastConnectionResult={lastConnectionResult}
            />
          )}

          {active === 'general' && (
            <Card>
              <CardHeader>
                <CardTitle>{tCopy('COPY.GENERAL')}</CardTitle>
                <CardDescription>{tCopy('COPY.BASIC_LIBRARY_CONFIGURATION')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="library-name">{tCopy('COPY.LIBRARY_NAME')}</Label>
                  <Input
                    id="library-name"
                    value={form.libraryName}
                    onChange={(e) => setValue('libraryName', e.target.value, { shouldDirty: true, shouldValidate: true })}
                    aria-invalid={Boolean(errors.libraryName)}
                    data-testid="superadmin_settings_library_configuration-library-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="library-timezone">{tCopy('COPY.TIMEZONE')}</Label>
                  <Input
                    id="library-timezone"
                    value={form.libraryTimezone}
                    onChange={(e) => setValue('libraryTimezone', e.target.value, { shouldDirty: true, shouldValidate: true })}
                    aria-invalid={Boolean(errors.libraryTimezone)}
                    data-testid="superadmin_settings_library_configuration-library-timezone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="library-currency">{tCopy('COPY.CURRENCY')}</Label>
                  <Input
                    id="library-currency"
                    value={form.libraryCurrency}
                    onChange={(e) => setValue('libraryCurrency', e.target.value, { shouldDirty: true, shouldValidate: true })}
                    aria-invalid={Boolean(errors.libraryCurrency)}
                    data-testid="superadmin_settings_library_configuration-library-currency"
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  id="save-general-btn"
                  disabled={isSaving}
                  onClick={() => {
                    void handleSave();
                  }}
                  variant="primary"
                  data-testid="superadmin_settings_library_configuration-save-general-btn"
                >
                  <Save size={16} /> {saveLabel}
                </Button>
              </CardFooter>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
