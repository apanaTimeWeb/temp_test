// RESPONSIBILITY: Renders the 6-digit OTP verification and password reset form with focus management and unsaved guard.
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Loader2, ShieldCheck } from 'lucide-react';
import { useForm, type SubmitErrorHandler } from 'react-hook-form';
import { focusFirstInvalidFieldInForm } from '@/lib/formValidationFocus';
import PublicAuthPasswordResetBrandBanner from '@/app/frontend_public_auth/auth_password_reset/components/PublicAuthPasswordResetBrandBanner';
import PublicAuthPasswordResetErrorBoundary from '@/app/frontend_public_auth/auth_password_reset/components/PublicAuthPasswordResetErrorBoundary';
import PublicAuthPasswordResetOtpInput from '@/app/frontend_public_auth/auth_password_reset/components/PublicAuthPasswordResetOtpInput';
import PublicAuthPasswordResetPasswordFields from '@/app/frontend_public_auth/auth_password_reset/components/PublicAuthPasswordResetPasswordFields';
import PublicAuthPasswordResetSuccessView from '@/app/frontend_public_auth/auth_password_reset/components/PublicAuthPasswordResetSuccessView';
import { PUBLIC_AUTH_PASSWORD_RESET_ROUTES } from '@/app/frontend_public_auth/auth_password_reset/config/public_auth_password_reset.url_config';
import { usePublicAuthPasswordResetIdempotencyKey } from '@/app/frontend_public_auth/auth_password_reset/hooks/usePublicAuthPasswordResetIdempotencyKey';
import {
  extractPublicAuthPasswordResetValidationErrors,
  resolvePublicAuthPasswordResetErrorMessage,
  usePublicAuthPasswordResetMutation,
} from '@/app/frontend_public_auth/auth_password_reset/hooks/usePublicAuthPasswordResetMutation';
import { usePublicAuthPasswordResetUnsavedGuard } from '@/app/frontend_public_auth/auth_password_reset/hooks/usePublicAuthPasswordResetUnsavedGuard';
import { createPublicAuthResetPasswordSchema, PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS } from '@/app/frontend_public_auth/auth_password_reset/schemas/public_auth_password_reset.schemas';
import type { PublicAuthResetPasswordFormData } from '@/app/frontend_public_auth/auth_password_reset/types/public_auth_password_reset.types';

const INPUT_BASE_CLASS =
  'min-h-11 w-full rounded-xl border border-border-input bg-input px-4 py-2.5 pe-12 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base disabled:cursor-not-allowed disabled:opacity-60';

const INPUT_ERROR_CLASS = 'border-danger focus-visible:border-danger focus-visible:ring-danger';

/** Six-digit OTP verification and password reset form with password strength hint and retry support. */
export default function PublicAuthResetPasswordPage() {
  const t = useTranslations('AUTH');
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [completed, setCompleted] = useState(false);
  const { getKey, clearKey } = usePublicAuthPasswordResetIdempotencyKey();
  const resetMutation = usePublicAuthPasswordResetMutation();

  const validationSchema = useMemo(
    () =>
      createPublicAuthResetPasswordSchema({
        identityRequired: t('VALIDATION.identityRequired'),
        identityMax: t('VALIDATION.identityMax'),
        otpLength: t('VALIDATION.otpLength'),
        otpDigits: t('VALIDATION.otpDigits'),
        passwordMin: t('VALIDATION.passwordMin'),
        passwordMax: t('VALIDATION.passwordMax'),
        passwordUppercase: t('VALIDATION.passwordUppercase'),
        passwordNumber: t('VALIDATION.passwordNumber'),
        confirmPasswordRequired: t('VALIDATION.confirmPasswordRequired'),
        passwordMismatch: t('VALIDATION.passwordMismatch'),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PublicAuthResetPasswordFormData>({
    resolver: zodResolver(validationSchema),
    shouldFocusError: false,
    defaultValues: { identity: '', otp: '', newPassword: '', confirmPassword: '' },
  });

  // Clear the idempotency key whenever form values change so new intents generate a fresh UUIDv4.
  useEffect(() => {
    const subscription = watch(() => clearKey());
    return () => subscription.unsubscribe();
  }, [watch, clearKey]);

  const { confirmLeaveOpen, cancelButtonRef, confirmButtonRef, handleLeaveClick, closeLeaveDialog } =
    usePublicAuthPasswordResetUnsavedGuard(isDirty, completed);

  const newPassword = watch('newPassword');
  const confirmPassword = watch('confirmPassword');
  const otpValue = watch('otp');
  const isBusy = resetMutation.isPending || isSubmitting;

  const focusFirstInvalidControl = (hasIdentityError: boolean, hasOtpError: boolean) => {
    setTimeout(() => {
      if (!hasIdentityError && hasOtpError) {
        const firstOtpInput = formRef.current?.querySelector<HTMLInputElement>('#auth-reset-otp-1');
        if (firstOtpInput && !firstOtpInput.disabled) {
          firstOtpInput.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          firstOtpInput.focus({ preventScroll: true });
          return;
        }
      }
      focusFirstInvalidFieldInForm(formRef.current);
    }, 0);
  };

  const handleInvalid: SubmitErrorHandler<PublicAuthResetPasswordFormData> = (fieldErrors) => {
    focusFirstInvalidControl(Boolean(fieldErrors.identity), Boolean(fieldErrors.otp));
  };

  const handleResetSubmit = async (values: PublicAuthResetPasswordFormData) => {
    const payload = { identity: values.identity.trim(), otp: values.otp, newPassword: values.newPassword };
    try {
      await resetMutation.mutateAsync({ payload, idempotencyKey: await getKey() });
      clearKey();
      setCompleted(true);
    } catch (error) {
      const fieldMap: Record<string, keyof PublicAuthResetPasswordFormData> = { identity: 'identity', otp: 'otp', newPassword: 'newPassword' };
      const validationErrors = extractPublicAuthPasswordResetValidationErrors(error);
      let hasUnknownField = false;
      let hasMappedField = false;
      let hasIdentityFieldError = false;
      let hasOtpFieldError = false;
      for (const validationError of validationErrors) {
        const field = fieldMap[validationError.field];
        if (field) {
          hasMappedField = true;
          if (field === 'identity') hasIdentityFieldError = true;
          if (field === 'otp') hasOtpFieldError = true;
          setError(field, { type: 'server', message: t('errors.requestFailed') });
        } else {
          hasUnknownField = true;
        }
      }
      if (hasMappedField) {
        focusFirstInvalidControl(hasIdentityFieldError, hasOtpFieldError);
      }
      if (validationErrors.length === 0 || hasUnknownField) {
        setError('root.server', {
          type: 'server',
          message: resolvePublicAuthPasswordResetErrorMessage(error, {
            configuration: t('errors.configuration'),
            connection: t('errors.connection'),
            requestFailed: t('errors.requestFailed'),
            unexpected: t('errors.unexpected'),
            otpInvalidOrExpired: t('errors.otpInvalidOrExpired'),
            otpAttemptsExceeded: t('errors.otpAttemptsExceeded'),
            idempotencyConflict: t('errors.idempotencyConflict'),
            databaseUnavailable: t('errors.databaseUnavailable'),
            rateLimited: t('errors.rateLimited'),
          }),
        });
      }
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-x-clip bg-page p-2 text-text-primary sm:p-8">
      <div className="my-8 w-full max-w-lg space-y-5">
        <PublicAuthPasswordResetBrandBanner brandName={t('BRAND')} />

        <section className="rounded-3xl border border-border bg-card px-2 py-6 shadow-dialog sm:p-8" aria-labelledby="auth-reset-title">
          <PublicAuthPasswordResetErrorBoundary
            title={t('errors.boundary.title')}
            description={t('errors.boundary.description')}
            retryLabel={t('errors.boundary.retry')}
          >
            {!completed ? (
              <>
                <header className="mb-6 space-y-3 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-primary-subtle shadow-card">
                    <ShieldCheck size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
                  </div>
                  <h1 id="auth-reset-title" className="text-2xl font-black tracking-tight text-text-primary">
                    {t('RESET.title')}
                  </h1>
                  <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">{t('RESET.description')}</p>
                </header>

                <form ref={formRef} data-testid="auth-reset-form" onSubmit={handleSubmit(handleResetSubmit, handleInvalid)} noValidate className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="auth-reset-identity" className="block text-xs font-bold uppercase tracking-wider text-text-secondary">
                      {t('RESET.identityLabel')}<span className="sr-only"> {t('COMMON.required')}</span>
                    </label>
                    <input
                      id="auth-reset-identity"
                      data-testid="auth-reset-identity-input"
                      type="text"
                      autoComplete="username"
                      disabled={isBusy}
                      required
                      maxLength={PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.IDENTITY_MAX}
                      aria-invalid={Boolean(errors.identity)}
                      aria-describedby={errors.identity ? 'auth-reset-identity-error' : undefined}
                      placeholder={t('RESET.placeholders.identity')}
                      className={`${INPUT_BASE_CLASS} pe-4 ${errors.identity ? INPUT_ERROR_CLASS : ''}`}
                      {...register('identity')}
                    />
                    {errors.identity && <p id="auth-reset-identity-error" data-testid="auth-reset-identity-validation-error" className="mt-1 text-xs font-medium text-danger-text" role="alert">{errors.identity.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <PublicAuthPasswordResetOtpInput
                      value={otpValue}
                      disabled={isBusy}
                      invalid={Boolean(errors.otp)}
                      errorId={errors.otp ? 'auth-reset-otp-error' : undefined}
                      label={t('RESET.otpLabel')}
                      digitLabel={t('RESET.otpDigit')}
                      requiredLabel={t('COMMON.required')}
                      onChange={(otp) => setValue('otp', otp, { shouldValidate: true, shouldDirty: true })}
                    />
                    <input data-testid="auth-reset-otp-value" type="hidden" {...register('otp')} />
                    {errors.otp && <p id="auth-reset-otp-error" data-testid="auth-reset-otp-validation-error" className="mt-1 text-center text-xs font-medium text-danger-text" role="alert">{errors.otp.message}</p>}
                    <p className="text-center text-xs text-text-secondary">{t('RESET.otpHelp')}</p>
                  </div>

                  <PublicAuthPasswordResetPasswordFields
                    t={t}
                    isBusy={isBusy}
                    newPassword={newPassword}
                    confirmPassword={confirmPassword}
                    register={register}
                    errors={errors}
                    inputBaseClass={INPUT_BASE_CLASS}
                    inputErrorClass={INPUT_ERROR_CLASS}
                  />

                  {errors.root?.server?.message && (
                    <p data-testid="auth-reset-server-error-state" className="flex items-center gap-2 rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text sm:text-sm" role="alert" aria-live="assertive">
                      <AlertTriangle size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                      <span>{errors.root.server.message}</span>
                    </p>
                  )}

                  <button
                    data-testid="auth-reset-submit"
                    type="submit"
                    disabled={isBusy}
                    className="mt-2 flex min-h-12 w-full min-w-44 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-black text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isBusy && <Loader2 size={18} strokeWidth={2} className="shrink-0 motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />}
                    <span>{isBusy ? t('RESET.submitting') : t('RESET.submit')}</span>
                  </button>
                </form>

                <p className="mt-5 text-center text-xs text-text-secondary sm:text-sm">
                  <Link
                    data-testid="auth-reset-request-new-code-link"
                    href={PUBLIC_AUTH_PASSWORD_RESET_ROUTES.forgotPassword}
                    onClick={handleLeaveClick}
                    className="inline-flex min-h-11 items-center rounded px-1 font-bold text-primary-text hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast"
                  >
                    {t('RESET.requestNewCode')}
                  </Link>
                </p>

                {confirmLeaveOpen && (
                  <div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="auth-reset-leave-title"
                    data-testid="auth-reset-leave-dialog"
                    className="mt-4 space-y-3 rounded-2xl border border-warning bg-warning-bg p-4 text-start text-xs text-text-primary shadow-popover sm:text-sm"
                  >
                    <p id="auth-reset-leave-title">{t('RESET.leaveConfirm')}</p>
                    <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
                      <button ref={cancelButtonRef} type="button" data-testid="auth-reset-leave-cancel" onClick={closeLeaveDialog} className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast">{t('COMMON.cancel')}</button>
                      <button ref={confirmButtonRef} type="button" data-testid="auth-reset-leave-confirm" onClick={() => router.push(PUBLIC_AUTH_PASSWORD_RESET_ROUTES.forgotPassword)} className="min-h-11 rounded-lg bg-primary px-4 py-2 font-bold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast">{t('COMMON.confirm')}</button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <PublicAuthPasswordResetSuccessView
                title={t('RESET.successTitle')}
                description={t('RESET.successDescription')}
                backToLoginLabel={t('RESET.backToLogin')}
                loginHref={PUBLIC_AUTH_PASSWORD_RESET_ROUTES.login}
              />
            )}
          </PublicAuthPasswordResetErrorBoundary>
        </section>
      </div>
    </main>
  );
}
