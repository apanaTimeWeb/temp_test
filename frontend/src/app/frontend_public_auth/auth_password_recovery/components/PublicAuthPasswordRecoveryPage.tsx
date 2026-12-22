// RESPONSIBILITY: Renders the password recovery request form and enumeration-safe confirmation state.
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowLeft, BookOpen, CheckCircle2, KeyRound, Loader2, Send } from 'lucide-react';
import { useForm, type SubmitErrorHandler } from 'react-hook-form';
import { focusFirstInvalidFieldInForm } from '@/lib/formValidationFocus';
import PublicAuthPasswordRecoveryErrorBoundary from '@/app/frontend_public_auth/auth_password_recovery/components/PublicAuthPasswordRecoveryErrorBoundary';
import { PUBLIC_AUTH_PASSWORD_RECOVERY_ROUTES } from '@/app/frontend_public_auth/auth_password_recovery/config/public_auth_password_recovery.url_config';
import { usePublicAuthPasswordRecoveryIdempotencyKey } from '@/app/frontend_public_auth/auth_password_recovery/hooks/usePublicAuthPasswordRecoveryIdempotencyKey';
import {
  extractPublicAuthPasswordRecoveryValidationErrors,
  resolvePublicAuthPasswordRecoveryErrorMessage,
  usePublicAuthPasswordRecoveryMutation,
} from '@/app/frontend_public_auth/auth_password_recovery/hooks/usePublicAuthPasswordRecoveryMutation';
import { usePublicAuthPasswordRecoveryUnsavedGuard } from '@/app/frontend_public_auth/auth_password_recovery/hooks/usePublicAuthPasswordRecoveryUnsavedGuard';
import {
  createPublicAuthPasswordRecoverySchema,
  PUBLIC_AUTH_PASSWORD_RECOVERY_FIELD_LIMITS,
} from '@/app/frontend_public_auth/auth_password_recovery/schemas/public_auth_password_recovery.schemas';
import type { PublicAuthPasswordRecoveryFormData } from '@/app/frontend_public_auth/auth_password_recovery/types/public_auth_password_recovery.types';

const INPUT_BASE_CLASS =
  'min-h-11 w-full rounded-xl border border-border-input bg-input px-4 py-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base disabled:cursor-not-allowed disabled:opacity-60';

const INPUT_ERROR_CLASS = 'border-danger focus-visible:border-danger focus-visible:ring-danger';

/** Password recovery identity request screen returning generic enumeration-safe confirmation. */
export default function PublicAuthPasswordRecoveryPage() {
  const t = useTranslations('AUTH');
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [requestAccepted, setRequestAccepted] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const { getKey, clearKey } = usePublicAuthPasswordRecoveryIdempotencyKey();
  const recoveryMutation = usePublicAuthPasswordRecoveryMutation();

  const validationSchema = useMemo(
    () =>
      createPublicAuthPasswordRecoverySchema({
        identityRequired: t('VALIDATION.identityRequired'),
        identityMax: t('VALIDATION.identityMax'),
      }),
    [t],
  );

  const {
    register,
    watch,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PublicAuthPasswordRecoveryFormData>({
    resolver: zodResolver(validationSchema),
    defaultValues: { identity: '' },
  });

  // Clear the idempotency key whenever form values change so new intents generate a fresh UUIDv4.
  useEffect(() => {
    const subscription = watch(() => clearKey());
    return () => subscription.unsubscribe();
  }, [watch, clearKey]);

  const { confirmLeaveOpen, cancelButtonRef, confirmButtonRef, handleLeaveClick, closeLeaveDialog } =
    usePublicAuthPasswordRecoveryUnsavedGuard(isDirty, requestAccepted);

  const isBusy = recoveryMutation.isPending || isSubmitting;

  const handleInvalid: SubmitErrorHandler<PublicAuthPasswordRecoveryFormData> = () => {
    queueMicrotask(() => {
      focusFirstInvalidFieldInForm(formRef.current);
    });
  };

  const handleRecoverySubmit = async (values: PublicAuthPasswordRecoveryFormData) => {
    try {
      await recoveryMutation.mutateAsync({ payload: values, idempotencyKey: await getKey() });
      clearKey();
      setConfirmationMessage(t('FORGOT.accepted'));
      setRequestAccepted(true);
    } catch (error) {
      const fieldMap: Record<string, keyof PublicAuthPasswordRecoveryFormData> = { identity: 'identity' };
      const validationErrors = extractPublicAuthPasswordRecoveryValidationErrors(error);
      let hasUnknownField = false;
      let hasMappedField = false;
      for (const validationError of validationErrors) {
        const field = fieldMap[validationError.field];
        if (field) {
          hasMappedField = true;
          setError(field, { type: 'server', message: t('errors.requestFailed') });
        } else {
          hasUnknownField = true;
        }
      }
      if (hasMappedField) {
        queueMicrotask(() => {
          focusFirstInvalidFieldInForm(formRef.current);
        });
      }
      if (validationErrors.length === 0 || hasUnknownField) {
        setError('root.server', {
          type: 'server',
          message: resolvePublicAuthPasswordRecoveryErrorMessage(error, {
            configuration: t('errors.configuration'),
            connection: t('errors.connection'),
            requestFailed: t('errors.requestFailed'),
            unexpected: t('errors.unexpected'),
            idempotencyConflict: t('errors.idempotencyConflict'),
            databaseUnavailable: t('errors.databaseUnavailable'),
            rateLimited: t('errors.rateLimited'),
          }),
        });
      }
    }
  };

  const handleConfirmLeave = () => {
    router.push(PUBLIC_AUTH_PASSWORD_RECOVERY_ROUTES.login);
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-x-clip bg-page p-4 text-text-primary sm:p-8">
      <div className="my-8 w-full max-w-md space-y-5">
        <Link
          data-testid="auth-forgot-back-to-login-link"
          href={PUBLIC_AUTH_PASSWORD_RECOVERY_ROUTES.login}
          onClick={handleLeaveClick}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-primary-subtle px-4 py-2 text-xs font-bold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast"
        >
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('COMMON.backToLogin')}</span>
        </Link>

        {confirmLeaveOpen && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="auth-forgot-leave-title"
            data-testid="auth-forgot-leave-dialog"
            className="space-y-3 rounded-2xl border border-warning bg-warning-bg p-4 text-start text-xs text-text-primary shadow-popover sm:text-sm"
          >
            <p id="auth-forgot-leave-title">{t('FORGOT.leaveConfirm')}</p>
            <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
              <button
                ref={cancelButtonRef}
                type="button"
                data-testid="auth-forgot-leave-cancel"
                onClick={closeLeaveDialog}
                className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast"
              >
                {t('COMMON.cancel')}
              </button>
              <button
                ref={confirmButtonRef}
                type="button"
                data-testid="auth-forgot-leave-confirm"
                onClick={handleConfirmLeave}
                className="min-h-11 rounded-lg bg-primary px-4 py-2 font-bold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast"
              >
                {t('COMMON.confirm')}
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center justify-center gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-primary shadow-card">
              <BookOpen size={18} strokeWidth={2} className="text-on-primary" aria-hidden="true" />
            </div>
            <span className="text-2xl font-black tracking-tight text-text-primary">{t('BRAND')}</span>
          </div>
        </div>

        <section className="rounded-3xl border border-border bg-card p-6 shadow-dialog sm:p-8" aria-labelledby="auth-forgot-title">
          <PublicAuthPasswordRecoveryErrorBoundary
            title={t('errors.boundary.title')}
            description={t('errors.boundary.description')}
            retryLabel={t('errors.boundary.retry')}
          >
            {!requestAccepted ? (
              <>
                <header className="mb-6 space-y-3 text-center">
                  <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-primary-subtle shadow-card">
                    <KeyRound size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
                  </div>
                  <h1 id="auth-forgot-title" className="text-2xl font-black tracking-tight text-text-primary">
                    {t('FORGOT.title')}
                  </h1>
                  <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">{t('FORGOT.description')}</p>
                </header>

                <form ref={formRef} data-testid="auth-forgot-form" onSubmit={handleSubmit(handleRecoverySubmit, handleInvalid)} noValidate className="space-y-5">
                  <div className="space-y-1.5">
                    <label htmlFor="auth-forgot-identity" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
                      {t('FORGOT.identityLabel')}
                      <span aria-hidden="true" className="ms-1 text-danger-text">*</span>
                      <span className="sr-only">{t('COMMON.required')}</span>
                    </label>
                    <input
                      maxLength={PUBLIC_AUTH_PASSWORD_RECOVERY_FIELD_LIMITS.IDENTITY_MAX}
                      id="auth-forgot-identity"
                      data-testid="auth-forgot-identity-input"
                      required
                      type="text"
                      autoComplete="username"
                      placeholder={t('FORGOT.identityPlaceholder')}
                      {...register('identity')}
                      aria-invalid={Boolean(errors.identity)}
                      aria-describedby={errors.identity ? 'auth-forgot-identity-error' : 'auth-forgot-identity-help'}
                      disabled={isBusy}
                      className={`${INPUT_BASE_CLASS} ${errors.identity ? INPUT_ERROR_CLASS : ''}`}
                    />
                    {errors.identity ? (
                      <p id="auth-forgot-identity-error" data-testid="auth-forgot-identity-validation-error" className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger-text" role="alert">
                        <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                        <span>{errors.identity.message}</span>
                      </p>
                    ) : (
                      <p id="auth-forgot-identity-help" className="text-xs text-text-secondary">
                        {t('FORGOT.helper')}
                      </p>
                    )}
                  </div>

                  {errors.root?.server?.message && (
                    <p data-testid="auth-forgot-server-error-state" className="flex items-center gap-2 rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text sm:text-sm" role="alert" aria-live="assertive">
                      <AlertTriangle size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                      <span>{errors.root.server.message}</span>
                    </p>
                  )}

                  <button
                    data-testid="auth-forgot-submit"
                    type="submit"
                    disabled={isBusy}
                    className="mt-2 flex min-h-12 w-full min-w-44 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-black text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isBusy ? (
                      <Loader2 size={18} strokeWidth={2} className="shrink-0 motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
                    ) : (
                      <Send size={18} strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{isBusy ? t('FORGOT.submitting') : t('FORGOT.submit')}</span>
                  </button>
                </form>
              </>
            ) : (
              <div data-testid="auth-forgot-accepted-state" className="space-y-4 py-2 text-center" role="status" aria-live="polite">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-success bg-success-bg text-success-text">
                  <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
                </div>
                <h1 id="auth-forgot-title" className="text-2xl font-black tracking-tight text-text-primary">
                  {t('FORGOT.acceptedTitle')}
                </h1>
                <p className="text-xs leading-relaxed text-text-primary sm:text-sm">{confirmationMessage}</p>
                <p className="text-xs text-text-secondary">{t('FORGOT.securityNote')}</p>
                <div className="pt-2">
                  <Link
                    data-testid="auth-forgot-continue-to-reset-link"
                    href={PUBLIC_AUTH_PASSWORD_RECOVERY_ROUTES.resetPassword}
                    className="flex min-h-11 w-full min-w-44 items-center justify-center rounded-xl bg-primary px-4 py-3 text-sm font-bold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base"
                  >
                    {t('FORGOT.continueToReset')}
                  </Link>
                </div>
              </div>
            )}
          </PublicAuthPasswordRecoveryErrorBoundary>
        </section>
      </div>
    </main>
  );
}
