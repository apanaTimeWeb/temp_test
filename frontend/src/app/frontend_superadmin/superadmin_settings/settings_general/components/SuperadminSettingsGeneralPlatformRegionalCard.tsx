'use client';
// RESPONSIBILITY: Renders the Platform Identity, Regional Defaults, and Localization configuration card.
// DATA FLOW: RHF context -> SuperadminSettingsGeneralPlatformRegionalCard -> user input -> form state
import { useMemo } from 'react';
import type { FC } from 'react';
import { useFormContext } from 'react-hook-form';
import { Globe, DollarSign, Clock, Languages, Upload } from 'lucide-react';
import type { SuperadminSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_general/types/SuperadminSettingsGeneralTypes';
import {
  AVAILABLE_TIMEZONES,
  AVAILABLE_LANGUAGES,
  AVAILABLE_CURRENCIES,
} from '@/app/frontend_superadmin/superadmin_settings/settings_general/constants/SuperadminSettingsGeneralConstants';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

export const SuperadminSettingsGeneralPlatformRegionalCard: FC = () => {
  const { register, watch, setValue, formState: { errors } } = useFormContext<SuperadminSettingsFormValues>();
  const timezoneValue = watch('generalConfig.timezone');
  const languageValue = watch('generalConfig.defaultLanguage');
  const currencyValue = watch('generalConfig.currency');

  const timezoneOptions = useMemo<ComboboxOption[]>(() =>
    AVAILABLE_TIMEZONES.map((tz) => ({ value: tz.value, label: tz.label })), []);
  const languageOptions = useMemo<ComboboxOption[]>(() =>
    AVAILABLE_LANGUAGES.map((lang) => ({ value: lang.code, label: `${lang.flag} ${lang.name}` })), []);
  const currencyOptions = useMemo<ComboboxOption[]>(() =>
    AVAILABLE_CURRENCIES.map((curr) => ({ value: curr.code, label: `${curr.code} — ${curr.name}` })), []);

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card p-6 space-y-6 hover:border-border-focus motion-safe:transition-all">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 border border-border text-indigo-400">
            <Globe size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-primary">1. Platform Identity & Regional Defaults</h2>
            <p className="text-xs text-text-secondary">Platform branding name, logo, default timezone, language, and currency.</p>
          </div>
        </div>
        <span className="rounded-full bg-indigo-500/15 border border-border px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
          Core Engine
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Platform Name */}
        <div className="space-y-1.5 md:col-span-2">
          <label htmlFor="settings-platform-name" className="text-xs font-bold uppercase tracking-wider text-text-primary">
            Platform Name <span className="text-rose-600 dark:text-rose-400">*</span>
          </label>
          <input maxLength={30}
            id="settings-platform-name"
            type="text"
            className="w-full rounded-xl border border-indigo-500/25 bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary motion-safe:transition-all focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            placeholder="e.g. Library OS"
            {...register('generalConfig.platformName')}
            data-testid="superadmin-settings-platform-name-input"
          />
          {errors.generalConfig?.platformName?.message && (
            <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">{errors.generalConfig.platformName.message}</p>
          )}
        </div>

        {/* Support Email */}
        <div className="space-y-1.5">
          <label htmlFor="settings-support-email" className="text-xs font-bold uppercase tracking-wider text-text-primary">
            Global Support Email <span className="text-rose-600 dark:text-rose-400">*</span>
          </label>
          <input maxLength={30}
            id="settings-support-email"
            type="email"
            className="w-full rounded-xl border border-indigo-500/25 bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary motion-safe:transition-all focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            placeholder="support@example.com"
            {...register('generalConfig.supportEmail')}
            data-testid="superadmin-settings-support-email-input"
          />
          {errors.generalConfig?.supportEmail?.message && (
            <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">{errors.generalConfig.supportEmail.message}</p>
          )}
        </div>

        {/* Support Hotline */}
        <div className="space-y-1.5">
          <label htmlFor="settings-support-phone" className="text-xs font-bold uppercase tracking-wider text-text-primary">
            Platform Support Hotline
          </label>
          <input
            id="settings-support-phone" type="tel" maxLength={15} inputMode="tel"
            className="w-full rounded-xl border border-indigo-500/25 bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary motion-safe:transition-all focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            placeholder="+91 98765 43210"
            {...register('generalConfig.supportPhone')}
            data-testid="superadmin-settings-support-phone-input"
          />
        </div>

        {/* Default Timezone */}
        <div className="space-y-1.5">
          <label htmlFor="settings-default-timezone" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
            <Clock size={13} className="text-indigo-600 dark:text-indigo-400" />
            Default Timezone <span className="text-rose-600 dark:text-rose-400">*</span>
          </label>
          <SearchableCombobox
            id="settings-default-timezone"
            options={timezoneOptions}
            value={timezoneValue}
            onChange={(val) => setValue('generalConfig.timezone', val as SuperadminSettingsFormValues['generalConfig']['timezone'], { shouldDirty: true, shouldValidate: true })}
            placeholder="Select timezone..."
            searchPlaceholder="Search timezone..."
            clearable={false}
            countLabel="timezones"
            data-testid="superadmin-settings-timezone-select"
          />
        </div>

        {/* Default Language */}
        <div className="space-y-1.5">
          <label htmlFor="settings-default-language" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
            <Languages size={13} className="text-indigo-600 dark:text-indigo-400" />
            Default Language <span className="text-rose-600 dark:text-rose-400">*</span>
          </label>
          <SearchableCombobox
            id="settings-default-language"
            options={languageOptions}
            value={languageValue}
            onChange={(val) => setValue('generalConfig.defaultLanguage', val as SuperadminSettingsFormValues['generalConfig']['defaultLanguage'], { shouldDirty: true, shouldValidate: true })}
            placeholder="Select language..."
            searchPlaceholder="Search language..."
            clearable={false}
            countLabel="languages"
            data-testid="superadmin-settings-language-select"
          />
        </div>

        {/* Default Currency */}
        <div className="space-y-1.5">
          <label htmlFor="settings-default-currency" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-primary">
            <DollarSign size={13} className="text-amber-600 dark:text-amber-400" />
            Default Currency <span className="text-rose-600 dark:text-rose-400">*</span>
          </label>
          <SearchableCombobox
            id="settings-default-currency"
            options={currencyOptions}
            value={currencyValue}
            onChange={(val) => setValue('generalConfig.currency', val as SuperadminSettingsFormValues['generalConfig']['currency'], { shouldDirty: true, shouldValidate: true })}
            placeholder="Select currency..."
            searchPlaceholder="Search currency..."
            clearable={false}
            countLabel="currencies"
            data-testid="superadmin-settings-currency-select"
          />
        </div>

        {/* Platform Logo & Favicon Assets */}
        <div className="space-y-2 md:col-span-2 rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
              <Upload size={14} className="text-indigo-600 dark:text-indigo-400" /> Platform Logo & App Favicon
            </span>
            <span className="text-xs text-text-secondary font-medium">SVG / PNG / WebP</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label htmlFor="settings-platform-logo-url" className="text-xs font-medium text-text-secondary">
                Logo Asset URL / SVG Path
              </label>
              <input maxLength={30}
                id="settings-platform-logo-url"
                type="text"
                className="mt-1 w-full rounded-xl border border-indigo-500/25 bg-input px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary motion-safe:transition-all focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                placeholder="/images/library-os-logo.svg"
                {...register('generalConfig.platformLogoUrl')}
                data-testid="superadmin-settings-logo-url-input"
              />
            </div>
            <div>
              <label htmlFor="settings-favicon-url" className="text-xs font-medium text-text-secondary">
                Favicon Asset URL
              </label>
              <input maxLength={30}
                id="settings-favicon-url"
                type="text"
                className="mt-1 w-full rounded-xl border border-indigo-500/25 bg-input px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary motion-safe:transition-all focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                placeholder="/favicon.ico"
                {...register('generalConfig.faviconUrl')}
                data-testid="superadmin-settings-favicon-url-input"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
