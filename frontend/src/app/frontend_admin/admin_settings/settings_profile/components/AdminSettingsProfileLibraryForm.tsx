'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { useAdminSettingsProfileRecord } from '@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileData';
import { useAdminSettingsProfileMutations } from '@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileMutations';
import {
  AdminProfileLibrarySchema,
  type AdminProfileLibraryFormValues,
} from '@/app/frontend_admin/admin_settings/settings_profile/schemas/AdminSettingsProfileSchema';
import type { AdminSettingsProfileFormProps } from '@/app/frontend_admin/admin_settings/settings_profile/types/AdminSettingsProfileTypes';

export default function AdminSettingsProfileLibraryForm({ onDirtyChange }: AdminSettingsProfileFormProps) {
  const t = useTranslations('ADMIN_PROFILE');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const profile = useAdminSettingsProfileRecord(true);
  const { saveProfile, isSaving } = useAdminSettingsProfileMutations();

  const form = useForm<AdminProfileLibraryFormValues>({
    resolver: zodResolver(AdminProfileLibrarySchema),
    defaultValues: {
      libraryName: '',
      businessTimezone: 'Asia/Kolkata',
      currencyCode: 'INR',
      initials: '',
      logoUrl: '',
    },
  });

  useEffect(() => {
    if (!profile) return;
    form.reset({
      libraryName: String(profile.libraryName ?? ''),
      businessTimezone: String(profile.businessTimezone ?? 'Asia/Kolkata'),
      currencyCode: String(profile.currencyCode ?? 'INR').toUpperCase(),
      initials: String(profile.initials ?? ''),
      logoUrl: String(profile.logoUrl ?? ''),
    });
  }, [profile, form]);

  useEffect(() => {
    onDirtyChange(form.formState.isDirty);
    return () => onDirtyChange(false);
  }, [form.formState.isDirty, onDirtyChange]);

  const onSubmit = form.handleSubmit(async (values) => {
    const contactEmail = String(profile?.contactEmail ?? '').trim();
    const contactPhone = String(profile?.contactPhone ?? '').trim();
    try {
      await saveProfile({
        libraryName: values.libraryName.trim(),
        contactEmail,
        contactPhone,
        businessTimezone: values.businessTimezone.trim(),
        currencyCode: values.currencyCode.trim().toUpperCase(),
        initials: values.initials.trim(),
        logoUrl: values.logoUrl.trim(),
      });
      form.reset(values);
      toast.success(tOr('LIBRARY_DETAILS_SAVED', 'Library details updated successfully.'), { id: 'admin-library-saved' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tOr('LIBRARY_DETAILS_ERROR', 'Failed to save library details.'), {
        id: 'admin-library-save-error',
      });
    }
  });

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8" aria-labelledby="admin-library-details-title">
      <div className="flex items-center gap-3 border-b border-border pb-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text">
          <Building2 size={18} aria-hidden="true" />
        </div>
        <div>
          <h2 id="admin-library-details-title" className="text-base font-bold text-text-primary sm:text-lg">
            {tOr('LIBRARY_DETAILS_TITLE', 'Library Details')}
          </h2>
          <p className="mt-0.5 text-xs text-text-secondary sm:text-sm">
            {tOr('LIBRARY_DETAILS_SUBTITLE', 'Manage your library name, timezone, default currency, initials, and logo.')}
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="lib-profile-name" className="block text-sm font-medium text-text-secondary">
            {tOr('FIELD_LIBRARY_NAME', 'Library Name')}
          </label>
          <input
            id="lib-profile-name"
            maxLength={120}
            className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            {...form.register('libraryName')}
          />
          {form.formState.errors.libraryName && <p role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.libraryName.message}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="lib-profile-tz" className="block text-sm font-medium text-text-secondary">
              {tOr('FIELD_BUSINESS_TIMEZONE', 'Business Timezone')}
            </label>
            <input
              id="lib-profile-tz"
              maxLength={64}
              placeholder="Asia/Kolkata"
              className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              {...form.register('businessTimezone')}
            />
            {form.formState.errors.businessTimezone && <p role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.businessTimezone.message}</p>}
          </div>

          <div>
            <label htmlFor="lib-profile-currency" className="block text-sm font-medium text-text-secondary">
              {tOr('FIELD_CURRENCY_CODE', 'Currency Code')}
            </label>
            <input
              id="lib-profile-currency"
              maxLength={3}
              placeholder="INR"
              className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 py-2 font-mono uppercase text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              {...form.register('currencyCode')}
            />
            {form.formState.errors.currencyCode && <p role="alert" className="mt-1 text-xs text-danger-text">{form.formState.errors.currencyCode.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="lib-profile-initials" className="block text-sm font-medium text-text-secondary">
              {tOr('FIELD_INITIALS', 'Library Initials')}
            </label>
            <input
              id="lib-profile-initials"
              maxLength={8}
              placeholder="CL"
              className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 py-2 font-mono text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              {...form.register('initials')}
            />
          </div>

          <div>
            <label htmlFor="lib-profile-logo" className="block text-sm font-medium text-text-secondary">
              {tOr('FIELD_LOGO_URL', 'Logo URL')}
            </label>
            <input
              id="lib-profile-logo"
              maxLength={512}
              placeholder="https://example.com/logo.png"
              className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 py-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              {...form.register('logoUrl')}
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving || form.formState.isSubmitting}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
          >
            {(isSaving || form.formState.isSubmitting) && <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />}
            {tOr('BTN_SAVE_LIBRARY_DETAILS', 'Save Library Details')}
          </button>
        </div>
      </form>
    </section>
  );
}
