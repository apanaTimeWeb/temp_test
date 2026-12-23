'use client';
// RESPONSIBILITY: Live edit form for library profile metadata with read-only Plan link and DTO-matched maxLengths.
import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import type { SuperadminLibrariesEditFormValues } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema';
import { useTranslations } from 'next-intl';

interface SuperadminLibrariesOverviewPanelEditFormProps {
  register: UseFormRegister<SuperadminLibrariesEditFormValues>;
  errors: FieldErrors<SuperadminLibrariesEditFormValues>;
  isSubmitting: boolean;
  saved: boolean;
  planName: string;
  firstInputRef: React.RefObject<HTMLInputElement | null>;
  translateValidationMessage: (msg?: string) => string;
  onCancel: () => void;
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
}

const INPUT_CLS =
  'w-full px-3.5 py-2.5 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:ring-1 focus:ring-focus-ring outline-none motion-safe:transition-all';
const LABEL_CLS = 'block text-xs font-semibold text-text-secondary mb-1.5';
const ERR_CLS = 'text-xs text-danger-text mt-1';

export default function SuperadminLibrariesOverviewPanelEditForm({
  register,
  errors,
  isSubmitting,
  saved,
  planName,
  firstInputRef,
  translateValidationMessage,
  onCancel,
  onSubmit,
}: SuperadminLibrariesOverviewPanelEditFormProps) {
  const t = useTranslations('SUPERADMIN_LIBRARIES');

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate data-testid="superadmin-superadmin-libraries-overview-panel-form-line-139">
      <input type="hidden" {...register('plan')} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="superadmin-libraries-name" className={LABEL_CLS}>
            {t('COPY.LIBRARY_NAME')} *
          </label>
          <input
            maxLength={120}
            id="superadmin-libraries-name"
            className={INPUT_CLS}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'superadmin-libraries-name-error' : undefined}
            {...register('name')}
            ref={(el) => {
              register('name').ref(el);
              if (firstInputRef) (firstInputRef as { current: HTMLInputElement | null }).current = el;
            }}
            data-testid="superadmin-libraries-libraries-superadmin-libraries-name-3"
          />
          {errors.name?.message && (
            <p id="superadmin-libraries-name-error" className={ERR_CLS} role="alert">
              {translateValidationMessage(errors.name.message)}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="superadmin-libraries-owner" className={LABEL_CLS}>
            {t('COPY.OWNER_NAME')}
          </label>
          <input
            maxLength={120}
            id="superadmin-libraries-owner"
            className={INPUT_CLS}
            aria-invalid={Boolean(errors.owner)}
            aria-describedby={errors.owner ? 'superadmin-libraries-owner-error' : undefined}
            {...register('owner')}
            data-testid="superadmin-libraries-libraries-superadmin-libraries-owner-4"
          />
          {errors.owner?.message && (
            <p id="superadmin-libraries-owner-error" className={ERR_CLS} role="alert">
              {translateValidationMessage(errors.owner.message)}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="superadmin-libraries-email" className={LABEL_CLS}>
            {t('COPY.EMAIL')}
          </label>
          <input
            maxLength={254}
            id="superadmin-libraries-email"
            type="email"
            autoComplete="email"
            className={INPUT_CLS}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'superadmin-libraries-email-error' : undefined}
            {...register('email')}
            data-testid="superadmin-libraries-libraries-superadmin-libraries-email-5"
          />
          {errors.email?.message && (
            <p id="superadmin-libraries-email-error" className={ERR_CLS} role="alert">
              {translateValidationMessage(errors.email.message)}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="superadmin-libraries-phone" className={LABEL_CLS}>
            {t('COPY.PHONE')}
          </label>
          <input
            maxLength={32}
            id="superadmin-libraries-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            className={INPUT_CLS}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'superadmin-libraries-phone-error' : undefined}
            {...register('phone')}
            data-testid="superadmin-libraries-libraries-superadmin-libraries-phone-6"
          />
          {errors.phone?.message && (
            <p id="superadmin-libraries-phone-error" className={ERR_CLS} role="alert">
              {translateValidationMessage(errors.phone.message)}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="superadmin-libraries-gst" className={LABEL_CLS}>
            GST / Tax Reg. No.
          </label>
          <input
            maxLength={32}
            id="superadmin-libraries-gst"
            className={`${INPUT_CLS} font-mono uppercase`}
            aria-invalid={Boolean(errors.gstNumber)}
            aria-describedby={errors.gstNumber ? 'superadmin-libraries-gst-error' : undefined}
            {...register('gstNumber')}
            data-testid="superadmin-libraries-libraries-superadmin-libraries-gst-7"
          />
          {errors.gstNumber?.message && (
            <p id="superadmin-libraries-gst-error" className={ERR_CLS} role="alert">
              {translateValidationMessage(errors.gstNumber.message)}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="superadmin-libraries-location" className={LABEL_CLS}>
            {t('COPY.LOCATION')} (City) *
          </label>
          <input
            maxLength={120}
            id="superadmin-libraries-location"
            placeholder="e.g. Patna"
            className={INPUT_CLS}
            aria-invalid={Boolean(errors.location)}
            aria-describedby={errors.location ? 'superadmin-libraries-location-error' : undefined}
            {...register('location')}
            data-testid="superadmin-libraries-libraries-superadmin-libraries-location-8"
          />
          {errors.location?.message && (
            <p id="superadmin-libraries-location-error" className={ERR_CLS} role="alert">
              {translateValidationMessage(errors.location.message)}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div>
          <span className="block text-text-secondary font-semibold">{t('COPY.SAAS_PLAN')}</span>
          <span className="font-bold text-text-primary">{planName}</span>
          <span className="text-text-secondary ms-2">(Managed via Subscriptions)</span>
        </div>
        <Link
          href="/superadmin/superadmin_subscriptions/subscriptions_overview"
          data-testid="superadmin_libraries_overview-edit-change-plan-link"
          className="inline-flex items-center gap-1 font-bold text-primary-text hover:underline"
        >
          <span>Change Plan</span>
          <ArrowUpRight size={14} strokeWidth={2} />
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-3">
        <button
          type="button"
          className="px-4 py-2.5 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
          onClick={onCancel}
          data-testid="superadmin-libraries-libraries-cancel-10"
        >
          {t('COPY.CANCEL')}
        </button>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card cursor-pointer disabled:opacity-50 motion-safe:transition-all"
          disabled={isSubmitting}
          data-testid="superadmin-libraries-libraries-applying-preview-11"
        >
          {isSubmitting ? 'Saving...' : saved ? 'Update Settings' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
