// RESPONSIBILITY: Renders the 6-field account registration form, inline validation errors, server alert, and submit button.
'use client';

import type { RefObject } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import type { FieldErrors, SubmitErrorHandler, UseFormHandleSubmit, UseFormRegister } from 'react-hook-form';
import PublicAuthRegistrationPasswordFields from '@/app/public_auth/auth_account_registration/components/PublicAuthRegistrationPasswordFields';
import {
  PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS,
  type PublicAuthRegistrationFormData,
} from '@/app/public_auth/auth_account_registration/schemas/PublicAuthRegistrationValidationSchemas';

interface PublicAuthRegistrationFormProps {
  t: (key: string) => string;
  formRef: RefObject<HTMLFormElement>;
  isBusy: boolean;
  password: string;
  confirmPassword: string;
  register: UseFormRegister<PublicAuthRegistrationFormData>;
  errors: FieldErrors<PublicAuthRegistrationFormData>;
  handleSubmit: UseFormHandleSubmit<PublicAuthRegistrationFormData>;
  onSubmit: (values: PublicAuthRegistrationFormData) => Promise<void>;
  onInvalid: SubmitErrorHandler<PublicAuthRegistrationFormData>;
}

const INPUT_BASE_CLASS =
  'min-h-11 w-full rounded-xl border border-border bg-input px-4 py-2.5 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:border-border-focus focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors motion-safe:duration-base disabled:cursor-not-allowed disabled:opacity-60';

const INPUT_ERROR_CLASS = 'border-danger focus-visible:border-danger focus-visible:ring-danger';

/** Accessible 6-field registration form using pure semantic Tailwind tokens and DTO-matched field limits. */
export default function PublicAuthRegistrationForm({
  t,
  formRef,
  isBusy,
  password,
  confirmPassword,
  register,
  errors,
  handleSubmit,
  onSubmit,
  onInvalid,
}: PublicAuthRegistrationFormProps) {
  return (
    <form ref={formRef} data-testid="auth-signup-form" onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="auth-signup-owner" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
            {t('SIGNUP.ownerName')}
            <span aria-hidden="true" className="ms-1 text-danger-text">*</span>
            <span className="sr-only">{t('COMMON.required')}</span>
          </label>
          <input
            maxLength={PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.OWNER_NAME_MAX}
            id="auth-signup-owner"
            data-testid="auth-signup-owner-name-input"
            required
            type="text"
            autoComplete="name"
            placeholder={t('SIGNUP.placeholders.ownerName')}
            disabled={isBusy}
            {...register('ownerName')}
            aria-invalid={Boolean(errors.ownerName)}
            aria-describedby={errors.ownerName ? 'auth-signup-owner-error' : undefined}
            className={`${INPUT_BASE_CLASS} ${errors.ownerName ? INPUT_ERROR_CLASS : ''}`}
          />
          {errors.ownerName && (
            <p id="auth-signup-owner-error" data-testid="auth-signup-owner-validation-error" className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger-text" role="alert">
              <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{errors.ownerName.message}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="auth-signup-library" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
            {t('SIGNUP.libraryName')}
            <span aria-hidden="true" className="ms-1 text-danger-text">*</span>
            <span className="sr-only">{t('COMMON.required')}</span>
          </label>
          <input
            maxLength={PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.LIBRARY_NAME_MAX}
            id="auth-signup-library"
            data-testid="auth-signup-library-name-input"
            required
            type="text"
            autoComplete="organization"
            placeholder={t('SIGNUP.placeholders.libraryName')}
            disabled={isBusy}
            {...register('libraryName')}
            aria-invalid={Boolean(errors.libraryName)}
            aria-describedby={errors.libraryName ? 'auth-signup-library-error' : undefined}
            className={`${INPUT_BASE_CLASS} ${errors.libraryName ? INPUT_ERROR_CLASS : ''}`}
          />
          {errors.libraryName && (
            <p id="auth-signup-library-error" data-testid="auth-signup-library-validation-error" className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger-text" role="alert">
              <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{errors.libraryName.message}</span>
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="auth-signup-email" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
            {t('SIGNUP.email')}
            <span aria-hidden="true" className="ms-1 text-danger-text">*</span>
            <span className="sr-only">{t('COMMON.required')}</span>
          </label>
          <input
            maxLength={PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.EMAIL_MAX}
            id="auth-signup-email"
            data-testid="auth-signup-email-input"
            required
            type="email"
            autoComplete="email"
            placeholder={t('SIGNUP.placeholders.email')}
            disabled={isBusy}
            {...register('email')}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'auth-signup-email-error' : undefined}
            className={`${INPUT_BASE_CLASS} ${errors.email ? INPUT_ERROR_CLASS : ''}`}
          />
          {errors.email && (
            <p id="auth-signup-email-error" data-testid="auth-signup-email-validation-error" className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger-text" role="alert">
              <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{errors.email.message}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="auth-signup-phone" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
            {t('SIGNUP.phone')}
            <span aria-hidden="true" className="ms-1 text-danger-text">*</span>
            <span className="sr-only">{t('COMMON.required')}</span>
          </label>
          <input
            id="auth-signup-phone"
            data-testid="auth-signup-phone-input"
            required
            type="tel"
            autoComplete="tel"
            placeholder={t('SIGNUP.placeholders.phone')}
            maxLength={PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.PHONE_MAX}
            disabled={isBusy}
            {...register('phone', {
              onChange: (event) => {
                const raw = String(event.target.value ?? '');
                event.target.value = raw.replace(/[^\d+\s-]/g, '');
              },
            })}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'auth-signup-phone-error' : 'auth-signup-phone-help'}
            className={`${INPUT_BASE_CLASS} ${errors.phone ? INPUT_ERROR_CLASS : ''}`}
          />
          {errors.phone ? (
            <p id="auth-signup-phone-error" data-testid="auth-signup-phone-validation-error" className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger-text" role="alert">
              <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{errors.phone.message}</span>
            </p>
          ) : (
            <p id="auth-signup-phone-help" className="text-xs text-text-secondary">
              {t('SIGNUP.phoneHelp')}
            </p>
          )}
        </div>
      </div>

      <PublicAuthRegistrationPasswordFields
        t={t}
        isBusy={isBusy}
        password={password}
        confirmPassword={confirmPassword}
        register={register}
        errors={errors}
        inputBaseClass={INPUT_BASE_CLASS}
        inputErrorClass={INPUT_ERROR_CLASS}
      />

      {errors.root?.server?.message && (
        <p data-testid="auth-signup-server-error-state" className="flex items-center gap-2 rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text sm:text-sm" role="alert" aria-live="assertive">
          <AlertTriangle size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
          <span>{errors.root.server.message}</span>
        </p>
      )}

      <button
        id="auth-signup-submit"
        data-testid="auth-signup-submit"
        type="submit"
        disabled={isBusy}
        className="mt-4 flex min-h-12 w-full min-w-44 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-black text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isBusy && <Loader2 size={18} strokeWidth={2} className="shrink-0 motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />}
        <span>{isBusy ? t('SIGNUP.submitting') : t('SIGNUP.submit')}</span>
      </button>
    </form>
  );
}
