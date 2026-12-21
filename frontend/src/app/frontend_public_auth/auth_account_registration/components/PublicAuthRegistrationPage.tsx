// RESPONSIBILITY: Renders the account registration page shell, RHF + Zod validation wiring, invalid-field focus, and unsaved-changes guard.
'use client';

import { useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitErrorHandler } from 'react-hook-form';
import { focusFirstInvalidFieldInForm } from '@/lib/formValidationFocus';
import {
  extractPublicAuthRegistrationValidationErrors,
  resolvePublicAuthRegistrationErrorMessage,
  usePublicAuthRegistrationMutation,
} from '@/app/frontend_public_auth/auth_account_registration/hooks/usePublicAuthRegistrationMutation';
import { usePublicAuthRegistrationIdempotencyKey } from '@/app/frontend_public_auth/auth_account_registration/hooks/usePublicAuthRegistrationIdempotencyKey';
import { usePublicAuthRegistrationUnsavedGuard } from '@/app/frontend_public_auth/auth_account_registration/hooks/usePublicAuthRegistrationUnsavedGuard';
import { PUBLIC_AUTH_REGISTRATION_ROUTES } from '@/app/frontend_public_auth/auth_account_registration/config/public_auth_registration.url_config';
import PublicAuthRegistrationBrandBanner from '@/app/frontend_public_auth/auth_account_registration/components/PublicAuthRegistrationBrandBanner';
import PublicAuthRegistrationErrorBoundary from '@/app/frontend_public_auth/auth_account_registration/components/PublicAuthRegistrationErrorBoundary';
import PublicAuthRegistrationForm from '@/app/frontend_public_auth/auth_account_registration/components/PublicAuthRegistrationForm';
import PublicAuthRegistrationHeader from '@/app/frontend_public_auth/auth_account_registration/components/PublicAuthRegistrationHeader';
import { createPublicAuthRegistrationSchema } from '@/app/frontend_public_auth/auth_account_registration/schemas/public_auth_registration.schemas';
import type {
  PublicAuthRegistrationFormData,
  PublicAuthRegistrationRequest,
} from '@/app/frontend_public_auth/auth_account_registration/types/public_auth_registration.types';

/** Library owner account registration screen wired to RHF + Zod validation and idempotent signup API. */
export default function PublicAuthRegistrationPage() {
  const t = useTranslations('AUTH');
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const { getKey, clearKey } = usePublicAuthRegistrationIdempotencyKey();
  const signupMutation = usePublicAuthRegistrationMutation();

  const validationSchema = useMemo(
    () =>
      createPublicAuthRegistrationSchema({
        ownerNameMin: t('VALIDATION.ownerNameMin'),
        ownerNameMax: t('VALIDATION.ownerNameMax'),
        libraryNameRequired: t('VALIDATION.libraryNameRequired'),
        libraryNameMax: t('VALIDATION.libraryNameMax'),
        emailRequired: t('VALIDATION.emailRequired'),
        emailInvalid: t('VALIDATION.emailInvalid'),
        emailMax: t('VALIDATION.emailMax'),
        phoneRequired: t('VALIDATION.phoneRequired'),
        phoneInvalid: t('VALIDATION.phoneInvalid'),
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
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PublicAuthRegistrationFormData>({
    resolver: zodResolver(validationSchema),
    defaultValues: {
      ownerName: '',
      libraryName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  // Clear the idempotency key whenever form values change so new intents generate a fresh UUIDv4.
  useEffect(() => {
    const subscription = watch(() => clearKey());
    return () => subscription.unsubscribe();
  }, [watch, clearKey]);

  const { confirmLeaveOpen, cancelButtonRef, confirmButtonRef, handleLeaveClick, closeLeaveDialog } =
    usePublicAuthRegistrationUnsavedGuard(isDirty);

  const password = watch('password');
  const confirmPassword = watch('confirmPassword');
  const isBusy = signupMutation.isPending || isSubmitting;

  const handleInvalid: SubmitErrorHandler<PublicAuthRegistrationFormData> = () => {
    // Scroll to and focus the topmost invalid control after RHF marks aria-invalid attributes.
    queueMicrotask(() => {
      focusFirstInvalidFieldInForm(formRef.current);
    });
  };

  const handleConfirmLeave = () => {
    router.push(PUBLIC_AUTH_REGISTRATION_ROUTES.login);
  };

  const handleRegistrationSubmit = async (values: PublicAuthRegistrationFormData) => {
    const payload: PublicAuthRegistrationRequest = {
      ownerName: values.ownerName,
      libraryName: values.libraryName,
      email: values.email,
      phone: values.phone,
      password: values.password,
    };
    try {
      await signupMutation.mutateAsync({ payload, idempotencyKey: await getKey() });
      clearKey();
      router.replace(PUBLIC_AUTH_REGISTRATION_ROUTES.postSuccess);
    } catch (error) {
      const fieldMap: Record<string, keyof PublicAuthRegistrationFormData> = {
        ownerName: 'ownerName',
        libraryName: 'libraryName',
        email: 'email',
        phone: 'phone',
        password: 'password',
      };
      const validationErrors = extractPublicAuthRegistrationValidationErrors(error);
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
          message: resolvePublicAuthRegistrationErrorMessage(error, {
            configuration: t('errors.configuration'),
            connection: t('errors.connection'),
            requestFailed: t('errors.requestFailed'),
            unexpected: t('errors.unexpected'),
            emailAlreadyRegistered: t('errors.emailAlreadyRegistered'),
            phoneAlreadyRegistered: t('errors.phoneAlreadyRegistered'),
            idempotencyConflict: t('errors.idempotencyConflict'),
            databaseUnavailable: t('errors.databaseUnavailable'),
            rateLimited: t('errors.rateLimited'),
          }),
        });
      }
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-x-clip bg-page p-4 text-text-primary sm:p-8">
      <div className="my-8 w-full max-w-2xl space-y-6">
        <PublicAuthRegistrationBrandBanner brandName={t('BRAND')} tagline={t('BRAND_TAGLINE')} />

        <section
          className="rounded-3xl border border-border bg-card p-6 shadow-dialog sm:p-10"
          aria-labelledby="auth-signup-title"
        >
          <PublicAuthRegistrationHeader title={t('SIGNUP.title')} description={t('SIGNUP.description')} />

          <PublicAuthRegistrationErrorBoundary
            title={t('errors.boundary.title')}
            description={t('errors.boundary.description')}
            retryLabel={t('errors.boundary.retry')}
          >
            <PublicAuthRegistrationForm
              t={t}
              formRef={formRef}
              isBusy={isBusy}
              password={password}
              confirmPassword={confirmPassword}
              register={register}
              errors={errors}
              handleSubmit={handleSubmit}
              onSubmit={handleRegistrationSubmit}
              onInvalid={handleInvalid}
            />
          </PublicAuthRegistrationErrorBoundary>

          <div className="mt-8 border-t border-border pt-6 text-center">
            <p className="text-xs text-text-secondary sm:text-sm">
              {t('SIGNUP.alreadyAccount')}{' '}
              <Link
                data-testid="auth-signup-back-to-login-link"
                href={PUBLIC_AUTH_REGISTRATION_ROUTES.login}
                onClick={handleLeaveClick}
                className="inline-flex min-h-11 items-center rounded px-1 font-bold text-primary-text hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast"
              >
                {t('SIGNUP.login')}
              </Link>
            </p>
            {confirmLeaveOpen && (
              <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="auth-signup-leave-title"
                data-testid="auth-signup-leave-dialog"
                className="mt-4 space-y-3 rounded-2xl border border-warning bg-warning-bg p-4 text-start text-xs text-text-primary shadow-popover sm:text-sm"
              >
                <p id="auth-signup-leave-title">{t('SIGNUP.leaveConfirm')}</p>
                <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
                  <button
                    ref={cancelButtonRef}
                    type="button"
                    data-testid="auth-signup-leave-cancel"
                    onClick={closeLeaveDialog}
                    className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast"
                  >
                    {t('COMMON.cancel')}
                  </button>
                  <button
                    ref={confirmButtonRef}
                    type="button"
                    data-testid="auth-signup-leave-confirm"
                    onClick={handleConfirmLeave}
                    className="min-h-11 rounded-lg bg-primary px-4 py-2 font-bold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast"
                  >
                    {t('COMMON.confirm')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
