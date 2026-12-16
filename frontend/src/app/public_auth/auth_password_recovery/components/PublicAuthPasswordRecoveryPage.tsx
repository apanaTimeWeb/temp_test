// RESPONSIBILITY: Renders the password recovery request form and enumeration-safe confirmation state.
'use client';

import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, BookOpen, Send, KeyRound } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  extractPublicAuthPasswordRecoveryValidationErrors,
  resolvePublicAuthPasswordRecoveryErrorMessage,
  usePublicAuthPasswordRecoveryMutation,
} from '@/app/public_auth/auth_password_recovery/hooks/usePublicAuthPasswordRecoveryMutation';
import { PUBLIC_AUTH_PASSWORD_RECOVERY_URLS } from '@/app/public_auth/auth_password_recovery/config/public_auth_password_recovery_url_config';
import '@/app/public_auth/auth_password_recovery/components/PublicAuthPasswordRecoveryStyles.css';
import { usePublicAuthPasswordRecoveryIdempotencyKey } from '@/app/public_auth/auth_password_recovery/hooks/usePublicAuthPasswordRecoveryIdempotencyKey';
import {
  createPublicAuthPasswordRecoverySchema,
  type PublicAuthPasswordRecoveryFormData,
} from '@/app/public_auth/auth_password_recovery/schemas/PublicAuthPasswordRecoveryValidationSchemas';

/** Password recovery identity request screen returning generic enumeration-safe confirmation. */
export default function PublicAuthPasswordRecoveryPage() {
  const t = useTranslations('AUTH');
  const router = useRouter();
  const [requestAccepted, setRequestAccepted] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const { getKey, clearKey } = usePublicAuthPasswordRecoveryIdempotencyKey();
  const recoveryMutation = usePublicAuthPasswordRecoveryMutation();
  const validationSchema = useMemo(
    () =>
      createPublicAuthPasswordRecoverySchema({
        identityRequired: t('VALIDATION.identityRequired'),
      }),
    [t]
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

  useEffect(() => {
    const subscription = watch(() => clearKey());
    return () => subscription.unsubscribe();
  }, [watch, clearKey]);

  useEffect(() => {
    if (!isDirty || requestAccepted || typeof window === 'undefined') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, requestAccepted]);

  const isBusy = recoveryMutation.isPending || isSubmitting;

  const handleLeaveClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isDirty || requestAccepted) return;
    event.preventDefault();
    setConfirmLeaveOpen(true);
  };

  const onSubmit = async (values: PublicAuthPasswordRecoveryFormData) => {
    try {
      await recoveryMutation.mutateAsync({ payload: values, idempotencyKey: await getKey() });
      clearKey();
      setConfirmationMessage(t('FORGOT.accepted'));
      setRequestAccepted(true);
    } catch (error) {
      const fieldMap: Record<string, keyof PublicAuthPasswordRecoveryFormData> = { identity: 'identity' };
      const validationErrors = extractPublicAuthPasswordRecoveryValidationErrors(error);
      let hasUnknownField = false;
      for (const validationError of validationErrors) {
        const field = fieldMap[validationError.field];
        if (field) {
          setError(field, { type: 'server', message: t('errors.requestFailed') });
        } else {
          hasUnknownField = true;
        }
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
            rateLimited: t('errors.rateLimited'),
          }),
        });
      }
    }
  };

  return (
    <main className="rec-bg relative min-h-screen flex items-center justify-center p-4 sm:p-8 text-text-primary overflow-hidden">
      <div className="absolute inset-0 rec-dot-grid opacity-50" />
      <div className="rec-aurora-orb-1" />
      <div className="rec-aurora-orb-2" />

      <div className="w-full max-w-md relative z-10 space-y-5 my-8">
        <Link
          data-testid="auth-forgot-back-to-login-link"
          href={PUBLIC_AUTH_PASSWORD_RECOVERY_URLS.LOGIN}
          onClick={handleLeaveClick}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-primary-subtle px-4 py-2 text-xs font-bold text-primary-text hover:opacity-90 motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" /> {t('COMMON.backToLogin')}
        </Link>

        {confirmLeaveOpen && (
          <div
            role="alertdialog"
            aria-modal="true"
            data-testid="auth-forgot-leave-dialog"
            className="rounded-2xl border border-warning bg-warning-bg p-4 text-xs sm:text-sm text-text-primary space-y-3"
          >
            <p>{t('FORGOT.leaveConfirm')}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                data-testid="auth-forgot-leave-cancel"
                onClick={() => setConfirmLeaveOpen(false)}
                className="min-h-9 rounded-lg border border-border bg-card px-3 py-1.5 font-semibold text-text-primary hover:opacity-90"
              >
                {t('COMMON.cancel')}
              </button>
              <button
                type="button"
                data-testid="auth-forgot-leave-confirm"
                onClick={() => router.push(PUBLIC_AUTH_PASSWORD_RECOVERY_URLS.LOGIN)}
                className="min-h-9 rounded-lg bg-primary px-3 py-1.5 font-bold text-on-primary hover:opacity-90"
              >
                {t('COMMON.confirm')}
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center justify-center gap-2">
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11">
              <div className="absolute inset-0 bg-primary rounded-xl blur-md opacity-40" />
              <div className="relative w-11 h-11 bg-primary rounded-xl flex items-center justify-center shadow-lg border border-border">
                <BookOpen className="w-5 h-5 text-on-primary" />
              </div>
            </div>
            <span className="text-2xl font-black tracking-tight text-text-primary">
              Library<span className="rec-gradient-text">OS</span>
            </span>
          </div>
        </div>

        <section className="rec-glass-card rounded-3xl p-6 sm:p-8" aria-labelledby="auth-forgot-title">
          {!requestAccepted ? (
            <>
              <header className="mb-6 space-y-3 text-center">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-subtle border border-border mx-auto shadow-lg">
                  <KeyRound size={22} className="text-primary-text" />
                </div>
                <h1 id="auth-forgot-title" className="text-2xl font-black tracking-tight text-text-primary">
                  {t('FORGOT.title')}
                </h1>
                <p className="text-xs sm:text-sm leading-relaxed text-secondary">{t('FORGOT.description')}</p>
              </header>

              <form data-testid="auth-forgot-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                <div className="space-y-1.5">
                  <label htmlFor="auth-forgot-identity" className="block text-xs font-bold text-text-primary uppercase tracking-wider">
                    {t('FORGOT.identityLabel')}
                    <span aria-hidden="true" className="ml-1 text-primary-text">*</span>
                    <span className="sr-only">{t('COMMON.required')}</span>
                  </label>
                  <input
                    maxLength={255}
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
                    className={`rec-input-field min-h-11 w-full rounded-xl px-4 py-3 text-sm ${errors.identity ? 'rec-input-error' : ''}`}
                  />
                  {errors.identity ? (
                    <p id="auth-forgot-identity-error" data-testid="auth-forgot-identity-validation-error" className="text-xs text-danger-text font-medium flex items-center gap-1 mt-1" role="alert">
                      <span aria-hidden="true">⚠</span>{errors.identity.message}
                    </p>
                  ) : (
                    <p id="auth-forgot-identity-help" className="text-xs text-secondary">{t('FORGOT.helper')}</p>
                  )}
                </div>

                {errors.root?.server?.message && (
                  <p data-testid="auth-forgot-server-error-state" className="rounded-xl border border-danger bg-danger-bg p-3 text-xs sm:text-sm text-danger-text flex items-center gap-2" role="alert">
                    <span aria-hidden="true">⚠</span>
                    <span>{errors.root.server.message}</span>
                  </p>
                )}

                <button
                  data-testid="auth-forgot-submit"
                  type="submit"
                  disabled={isBusy}
                  className="rec-shimmer-btn rec-glow-indigo flex min-h-12 min-w-44 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black text-on-primary hover:opacity-95 motion-safe:active:scale-95 motion-safe:transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer shadow-lg mt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  {isBusy && <span className="h-4 w-4 motion-safe:animate-spin rounded-full border-2 border-on-primary border-r-transparent" aria-hidden="true" />}
                  <Send size={16} strokeWidth={2} aria-hidden="true" />
                  <span>{isBusy ? t('FORGOT.submitting') : t('FORGOT.submit')}</span>
                </button>
              </form>
            </>
          ) : (
            <div data-testid="auth-forgot-accepted-state" className="space-y-4 text-center py-2" role="status" aria-live="polite">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-success-bg border border-success text-success-text mx-auto text-xl font-black" aria-hidden="true">
                ✓
              </span>
              <h1 id="auth-forgot-title" className="text-2xl font-black text-text-primary tracking-tight">
                {t('FORGOT.acceptedTitle')}
              </h1>
              <p className="text-xs sm:text-sm leading-relaxed text-text-primary">{confirmationMessage}</p>
              <p className="text-xs text-secondary">{t('FORGOT.securityNote')}</p>
              <div className="pt-2">
                <Link
                  data-testid="auth-forgot-continue-to-reset-link"
                  href={PUBLIC_AUTH_PASSWORD_RECOVERY_URLS.RESET_PASSWORD}
                  className="rec-shimmer-btn rec-glow-indigo flex min-h-11 min-w-44 items-center justify-center rounded-xl px-4 py-3 font-bold text-sm text-on-primary hover:opacity-95 motion-safe:transition-all"
                >
                  {t('FORGOT.continueToReset')}
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
