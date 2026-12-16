// RESPONSIBILITY: Renders the account registration page shell, validation wiring, and unsaved-changes guard.
'use client';

import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  extractPublicAuthRegistrationValidationErrors,
  resolvePublicAuthRegistrationErrorMessage,
  usePublicAuthRegistrationMutation,
} from '@/app/public_auth/auth_account_registration/hooks/usePublicAuthRegistrationMutation';
import { PUBLIC_AUTH_REGISTRATION_URLS } from '@/app/public_auth/auth_account_registration/config/public_auth_registration_url_config';
import PublicAuthRegistrationForm from '@/app/public_auth/auth_account_registration/components/PublicAuthRegistrationForm';
import PublicAuthRegistrationHeader, {
  PublicAuthRegistrationBrandBanner,
} from '@/app/public_auth/auth_account_registration/components/PublicAuthRegistrationHeader';
import '@/app/public_auth/auth_account_registration/components/PublicAuthRegistrationStyles.css';
import { usePublicAuthRegistrationIdempotencyKey } from '@/app/public_auth/auth_account_registration/hooks/usePublicAuthRegistrationIdempotencyKey';
import {
  createPublicAuthRegistrationSchema,
  type PublicAuthRegistrationFormData,
} from '@/app/public_auth/auth_account_registration/schemas/PublicAuthRegistrationValidationSchemas';
import type { PublicAuthRegistrationRequest } from '@/app/public_auth/auth_account_registration/types/PublicAuthRegistrationApiTypes';

/** Library owner account registration screen wired to RHF + Zod validation and idempotent signup API. */
export default function PublicAuthRegistrationPage() {
  const t = useTranslations('AUTH');
  const router = useRouter();
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const { getKey, clearKey } = usePublicAuthRegistrationIdempotencyKey();
  const signupMutation = usePublicAuthRegistrationMutation();
  const validationSchema = useMemo(
    () =>
      createPublicAuthRegistrationSchema({
        ownerNameMin: t('VALIDATION.ownerNameMin'),
        libraryNameRequired: t('VALIDATION.libraryNameRequired'),
        emailRequired: t('VALIDATION.emailRequired'),
        emailInvalid: t('VALIDATION.emailInvalid'),
        phoneRequired: t('VALIDATION.phoneRequired'),
        phoneInvalid: t('VALIDATION.phoneInvalid'),
        passwordMin: t('VALIDATION.passwordMin'),
        passwordUppercase: t('VALIDATION.passwordUppercase'),
        passwordNumber: t('VALIDATION.passwordNumber'),
        confirmPasswordRequired: t('VALIDATION.confirmPasswordRequired'),
        passwordMismatch: t('VALIDATION.passwordMismatch'),
      }),
    [t]
  );
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PublicAuthRegistrationFormData>({
    resolver: zodResolver(validationSchema),
    defaultValues: { ownerName: '', libraryName: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  useEffect(() => {
    const subscription = watch(() => clearKey());
    return () => subscription.unsubscribe();
  }, [watch, clearKey]);

  // Prevent accidental browser-tab loss while the registration form has unsaved edits (Rule 46 / Rule 79).
  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const password = watch('password');
  const confirmPassword = watch('confirmPassword');
  const isBusy = signupMutation.isPending || isSubmitting;

  const handleLeaveClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isDirty) return;
    event.preventDefault();
    setConfirmLeaveOpen(true);
  };

  const onSubmit = async (values: PublicAuthRegistrationFormData) => {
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
      router.replace(PUBLIC_AUTH_REGISTRATION_URLS.POST_SUCCESS);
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
          message: resolvePublicAuthRegistrationErrorMessage(error, {
            configuration: t('errors.configuration'),
            connection: t('errors.connection'),
            requestFailed: t('errors.requestFailed'),
            unexpected: t('errors.unexpected'),
            emailAlreadyRegistered: t('errors.emailAlreadyRegistered'),
            phoneAlreadyRegistered: t('errors.phoneAlreadyRegistered'),
            idempotencyConflict: t('errors.idempotencyConflict'),
            rateLimited: t('errors.rateLimited'),
          }),
        });
      }
    }
  };

  return (
    <main className="reg-bg relative min-h-screen flex items-center justify-center p-4 sm:p-8 text-text-primary overflow-hidden">
      <div className="absolute inset-0 reg-dot-grid opacity-50" />
      <div className="reg-aurora-orb-1" />
      <div className="reg-aurora-orb-2" />

      <div className="w-full max-w-2xl relative z-10 space-y-6 my-8">
        <PublicAuthRegistrationBrandBanner tagline={t('BRAND_TAGLINE')} />

        <section className="reg-glass-card rounded-3xl p-6 sm:p-10" aria-labelledby="auth-signup-title">
          <PublicAuthRegistrationHeader
            title={t('SIGNUP.title')}
            description={t('SIGNUP.description')}
          />

          <PublicAuthRegistrationForm
            t={t}
            isBusy={isBusy}
            password={password}
            confirmPassword={confirmPassword}
            register={register}
            errors={errors}
            handleSubmit={handleSubmit}
            onSubmit={onSubmit}
          />

          <div className="mt-8 pt-6 border-t border-border text-center">
            <p className="text-xs sm:text-sm text-secondary">
              {t('SIGNUP.alreadyAccount')}{' '}
              <Link
                data-testid="auth-signup-back-to-login-link"
                href={PUBLIC_AUTH_REGISTRATION_URLS.LOGIN}
                onClick={handleLeaveClick}
                className="font-bold text-primary-text hover:opacity-80 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
              >
                {t('SIGNUP.login')}
              </Link>
            </p>
            {confirmLeaveOpen && (
              <div
                role="alertdialog"
                aria-modal="true"
                data-testid="auth-signup-leave-dialog"
                className="mt-4 rounded-2xl border border-warning bg-warning-bg p-4 text-left text-xs sm:text-sm text-text-primary space-y-3"
              >
                <p>{t('SIGNUP.leaveConfirm')}</p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    data-testid="auth-signup-leave-cancel"
                    onClick={() => setConfirmLeaveOpen(false)}
                    className="min-h-9 rounded-lg border border-border bg-card px-3 py-1.5 font-semibold text-text-primary hover:opacity-90"
                  >
                    {t('COMMON.cancel')}
                  </button>
                  <button
                    type="button"
                    data-testid="auth-signup-leave-confirm"
                    onClick={() => router.push(PUBLIC_AUTH_REGISTRATION_URLS.LOGIN)}
                    className="min-h-9 rounded-lg bg-primary px-3 py-1.5 font-bold text-on-primary hover:opacity-90"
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
