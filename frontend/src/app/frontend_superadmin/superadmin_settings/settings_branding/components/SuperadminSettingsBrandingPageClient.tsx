'use client';

/** Responsibility: Superadmin System Branding Page Client; delegates form, API, and preview state to useSuperadminSettingsBranding. */
import { RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react';
import { useSuperadminSettingsBrandingValidationMessage } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/hooks/useSuperadminSettingsBrandingValidationMessage';
import {
  normalizeHexColor,
  useSuperadminSettingsBranding,
} from '@/app/frontend_superadmin/superadmin_settings/settings_branding/hooks/useSuperadminSettingsBranding';
import SuperadminSettingsBrandingListSkeleton from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingListSkeleton';
import { SuperadminSettingsBrandingCard as Card } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCard';
import { SuperadminSettingsBrandingCardHeader as CardHeader } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCardHeader';
import { SuperadminSettingsBrandingCardTitle as CardTitle } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCardTitle';
import { SuperadminSettingsBrandingCardDescription as CardDescription } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCardDescription';
import { SuperadminSettingsBrandingCardContent as CardContent } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCardContent';
import { SuperadminSettingsBrandingCardFooter as CardFooter } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingCardFooter';
import { SuperadminSettingsBrandingButton as Button } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingButton';
import { SuperadminSettingsBrandingInput as Input } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingInput';
import { SuperadminSettingsBrandingLabel as Label } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingLabel';
import { SuperadminSettingsBrandingLogoUpload } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingLogoUpload';
import { SuperadminSettingsBrandingHeaderBanner } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingHeaderBanner';
import { SuperadminSettingsBrandingThemePresets } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingThemePresets';
import SuperadminSettingsBrandingLivePreviewSection from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingLivePreviewSection';
import SuperadminSettingsBrandingSectionBoundary from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingSectionBoundary';

export default function SuperadminSettingsBrandingPageClient() {
  const translateValidationMessage = useSuperadminSettingsBrandingValidationMessage();
  const {
    tCopy,
    containerRef,
    loading,
    isSaving,
    errorMessage,
    validationMessage,
    activePreviewTab,
    setActivePreviewTab,
    form,
    register,
    errors,
    setValue,
    handleReset,
    applyPreset,
    handleLogoChange,
    handleSave,
    refetch,
  } = useSuperadminSettingsBranding();

  if (loading) {
    return <SuperadminSettingsBrandingListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-8 pb-12">
      {errorMessage && (
        <div
          className="flex items-start justify-between gap-3 rounded-2xl border border-danger bg-danger-bg p-4 text-sm text-danger-text"
          role="alert"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p className="min-w-0 flex-1 leading-relaxed">{tCopy('COPY.BRANDING_LOAD_ERROR')}</p>
          </div>
          <Button type="button" variant="ghost" onClick={() => void refetch()}>
            {tCopy('COPY.RETRY_MODULE_ROUTE')}
          </Button>
        </div>
      )}

      <SuperadminSettingsBrandingHeaderBanner
        title={tCopy('COPY.BRANDING_AND_WHITE_LABEL')}
        subtitle="Customize your platform brand identity, logo, and theme palette persisted in PostgreSQL."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left Column — Settings Form */}
        <div className="xl:col-span-5 space-y-6">
          <SuperadminSettingsBrandingSectionBoundary sectionName="branding_form">
          <Card>
            <CardHeader>
              <CardTitle>{tCopy('COPY.BRANDING_SETTINGS')}</CardTitle>
              <CardDescription>{tCopy('COPY.CONFIGURE_LOGO_NAME_COLORS_AND_TAGLINE')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form
                id="superadmin-system-branding-form"
                className="space-y-5"
                noValidate
                onSubmit={handleSave}
                data-testid="superadmin-superadmin-system-branding-page-client-form-line-110"
              >
                <SuperadminSettingsBrandingLogoUpload
                  label={tCopy('COPY.LIBRARY_LOGO')}
                  buttonText={tCopy('COPY.UPLOAD_LOGO_200_200PX')}
                  logoUrl={form.logoUrl ?? null}
                  logoFileName={form.logoFileName ?? null}
                  onLogoChange={handleLogoChange}
                />

                {/* Library Name */}
                <div className="space-y-1.5">
                  <Label htmlFor="branding-name">{tCopy('COPY.LIBRARY_NAME')}</Label>
                  <Input
                    id="branding-name"
                    {...register('libraryName')}
                    aria-invalid={Boolean(errors.libraryName)}
                    aria-describedby={errors.libraryName ? 'branding-name-error' : undefined}
                    data-testid="superadmin_settings_branding-branding-name"
                  />
                  {errors.libraryName && (
                    <p id="branding-name-error" className="text-xs text-danger-text font-medium mt-1" role="alert">
                      {translateValidationMessage(errors.libraryName.message)}
                    </p>
                  )}
                </div>

                {/* Tagline */}
                <div className="space-y-1.5">
                  <Label htmlFor="branding-tagline">
                    {tCopy('COPY.APP_TAGLINE')}&nbsp;<span className="text-text-secondary lowercase font-normal">{tCopy('COPY.OPTIONAL')}</span>
                  </Label>
                  <Input
                    id="branding-tagline"
                    placeholder={tCopy('COPY.YOUR_TAGLINE_HERE')}
                    {...register('tagline')}
                    aria-invalid={Boolean(errors.tagline)}
                    aria-describedby={errors.tagline ? 'branding-tagline-error' : undefined}
                    data-testid="superadmin_settings_branding-branding-tagline"
                  />
                  {errors.tagline && (
                    <p id="branding-tagline-error" className="text-xs text-danger-text font-medium mt-1" role="alert">
                      {translateValidationMessage(errors.tagline.message)}
                    </p>
                  )}
                </div>

                <SuperadminSettingsBrandingThemePresets activePrimary={form.primaryColor} onSelectPreset={applyPreset} />

                {/* Primary Color */}
                <div className="space-y-1.5">
                  <Label htmlFor="branding-primary-color-value">{tCopy('COPY.PRIMARY_COLOR')}</Label>
                  <div className="flex items-center gap-2.5">
                    {normalizeHexColor(form.primaryColor) && (
                      <input
                        aria-label={tCopy('COPY.PRIMARY_COLOR_PICKER')}
                        type="color"
                        id="branding-primary-color"
                        name="primaryColorPicker"
                        value={form.primaryColor}
                        onChange={(e) => setValue('primaryColor', e.target.value, { shouldValidate: true, shouldDirty: true })}
                        className="h-11 w-12 rounded-xl border border-border bg-input cursor-pointer p-1 shrink-0"
                        data-testid="superadmin-system-system-branding-branding-primary-color-2"
                      />
                    )}
                    <Input
                      id="branding-primary-color-value"
                      {...register('primaryColor')}
                      className="font-mono text-xs uppercase"
                      aria-label={tCopy('COPY.PRIMARY_COLOR_HEX_VALUE')}
                      aria-invalid={Boolean(errors.primaryColor)}
                      aria-describedby={errors.primaryColor ? 'branding-primary-color-error' : undefined}
                      data-testid="superadmin_settings_branding-branding-primary-color-value"
                    />
                    <div className="h-10 w-10 shrink-0 sys-preview-swatch-primary" title="Primary Color Live Swatch" />
                  </div>
                  {errors.primaryColor && (
                    <p id="branding-primary-color-error" className="text-xs text-danger-text font-medium mt-1" role="alert">
                      {translateValidationMessage(errors.primaryColor.message)}
                    </p>
                  )}
                </div>

                {/* Secondary Accent Color */}
                <div className="space-y-1.5">
                  <Label htmlFor="branding-accent-color-value">{tCopy('COPY.SECONDARY_ACCENT_COLOR')}</Label>
                  <div className="flex items-center gap-2.5">
                    {normalizeHexColor(form.accentColor) && (
                      <input
                        aria-label={tCopy('COPY.ACCENT_COLOR_PICKER')}
                        type="color"
                        id="branding-accent-color"
                        name="accentColorPicker"
                        value={form.accentColor}
                        onChange={(e) => setValue('accentColor', e.target.value, { shouldValidate: true, shouldDirty: true })}
                        className="h-11 w-12 rounded-xl border border-border bg-input cursor-pointer p-1 shrink-0"
                        data-testid="superadmin-system-system-branding-branding-accent-color-3"
                      />
                    )}
                    <Input
                      id="branding-accent-color-value"
                      {...register('accentColor')}
                      className="font-mono text-xs uppercase"
                      aria-label={tCopy('COPY.ACCENT_COLOR_HEX_VALUE')}
                      aria-invalid={Boolean(errors.accentColor)}
                      aria-describedby={errors.accentColor ? 'branding-accent-color-error' : undefined}
                      data-testid="superadmin_settings_branding-branding-accent-color-value"
                    />
                    <div className="h-10 w-10 shrink-0 sys-preview-swatch-accent" title="Accent Color Live Swatch" />
                  </div>
                  {errors.accentColor && (
                    <p id="branding-accent-color-error" className="text-xs text-danger-text font-medium mt-1" role="alert">
                      {translateValidationMessage(errors.accentColor.message)}
                    </p>
                  )}
                </div>
              </form>

              {validationMessage && (
                <div className="rounded-xl border border-warning bg-warning-bg p-3.5 text-xs text-warning-text flex items-start gap-2.5 shadow-sm" role="status">
                  <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                  <span>{validationMessage}</span>
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button
                type="submit"
                form="superadmin-system-branding-form"
                id="save-branding-page-btn"
                variant="primary"
                disabled={isSaving}
                data-testid="superadmin_settings_branding-save-branding-page-btn"
              >
                <CheckCircle2 size={15} />
                <span>{isSaving ? tCopy('COPY.BRANDING_SAVING_LABEL') : tCopy('COPY.BRANDING_SAVE_LABEL')}</span>
              </Button>
              <Button
                type="button"
                id="reset-branding-btn"
                variant="ghost"
                onClick={handleReset}
                data-testid="superadmin_settings_branding-reset-branding-btn"
              >
                <RotateCcw size={15} />
                <span>{tCopy('COPY.RESET_PREVIEW_TO_DEFAULTS')}</span>
              </Button>
            </CardFooter>
          </Card>
          </SuperadminSettingsBrandingSectionBoundary>
        </div>

        <SuperadminSettingsBrandingSectionBoundary sectionName="live_preview">
        <SuperadminSettingsBrandingLivePreviewSection
          containerRef={containerRef}
          activePreviewTab={activePreviewTab}
          setActivePreviewTab={setActivePreviewTab}
          libraryName={form.libraryName || ''}
          tagline={form.tagline || ''}
          logoUrl={form.logoUrl ?? null}
          tCopy={tCopy}
        />
        </SuperadminSettingsBrandingSectionBoundary>
      </div>
    </div>
  );
}
