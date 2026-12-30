// RESPONSIBILITY: Renders the public sign-in page shell, role selector, error boundary, and form submission flow without direct token storage.
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BookOpen, Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { focusFirstInvalidFieldInForm } from '@/lib/formValidationFocus';
import PublicAuthSignInBlockerOverlay from '@/app/frontend_public_auth/auth_sign_in/components/PublicAuthSignInBlockerOverlay';
import PublicAuthSignInErrorBoundary from '@/app/frontend_public_auth/auth_sign_in/components/PublicAuthSignInErrorBoundary';
import PublicAuthSignInForm from '@/app/frontend_public_auth/auth_sign_in/components/PublicAuthSignInForm';
import PublicAuthSignInHero from '@/app/frontend_public_auth/auth_sign_in/components/PublicAuthSignInHero';
import PublicAuthSignInMfaForm from '@/app/frontend_public_auth/auth_sign_in/components/PublicAuthSignInMfaForm';
import PublicAuthSignInRoleSelector from '@/app/frontend_public_auth/auth_sign_in/components/PublicAuthSignInRoleSelector';
import { PUBLIC_AUTH_SIGN_IN_ROUTES } from '@/app/frontend_public_auth/auth_sign_in/config/public_auth_sign_in.url_config';
import { usePublicAuthIdempotencyKey } from '@/app/frontend_public_auth/auth_sign_in/hooks/usePublicAuthSignInIdempotencyKey';
import {
  extractPublicAuthLoginValidationErrors,
  resolvePublicAuthLoginErrorMessage,
  usePublicAuthLoginMutation,
  usePublicAuthMfaVerifyMutation,
} from '@/app/frontend_public_auth/auth_sign_in/hooks/usePublicAuthSignInMutation';
import { createPublicAuthLoginSchema } from '@/app/frontend_public_auth/auth_sign_in/schemas/public_auth_sign_in.schemas';
import {
  PUBLIC_AUTH_FORCE_MFA_ENROLLMENT_REDIRECTS,
  PUBLIC_AUTH_FORCE_PASSWORD_RESET_REDIRECTS,
  PUBLIC_AUTH_ROLE_REDIRECTS,
} from '@/app/frontend_public_auth/auth_sign_in/constants/public_auth_sign_in.constants';
import type {
  PublicAuthLoginFormData,
  RoleOptionConfig,
} from '@/app/frontend_public_auth/auth_sign_in/types/public_auth_sign_in.types';

const DEFAULT_ROLE: RoleOptionConfig = { id: 'superadmin', label: 'superadmin' };
const ROLES: readonly RoleOptionConfig[] = [
  DEFAULT_ROLE,
  { id: 'admin', label: 'admin' },
  { id: 'manager', label: 'manager' },
] as const;

const REDIRECT_FALLBACK_DELAY_MS = 1000;

/** Library OS multi-branch sign-in screen with role selection, validation, and session bootstrap. */
export default function PublicAuthSignInPage() {
  const t = useTranslations('AUTH');
  const router = useRouter();
  const [showPw, setShowPw] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleOptionConfig>(DEFAULT_ROLE);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [registeredNotice, setRegisteredNotice] = useState(false);
  const [mfaChallengeToken, setMfaChallengeToken] = useState<string | null>(null);
  const [mfaError, setMfaError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const redirectTimeoutRef = useRef<number | null>(null);
  const focusTimeoutRef = useRef<number | null>(null);

  // Read `?registered=1` once on mount and clean up pending redirect/focus timers on unmount.
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('registered') === '1') {
        setRegisteredNotice(true);
      }
    }
    return () => {
      if (redirectTimeoutRef.current !== null) window.clearTimeout(redirectTimeoutRef.current);
      if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
    };
  }, []);

  const { getKey, clearKey } = usePublicAuthIdempotencyKey();
  const loginMutation = usePublicAuthLoginMutation();
  const mfaVerifyMutation = usePublicAuthMfaVerifyMutation();

  const validationSchema = useMemo(
    () =>
      createPublicAuthLoginSchema({
        emailRequired: t('VALIDATION.emailRequired'),
        emailMax: t('VALIDATION.emailMax'),
        passwordRequired: t('VALIDATION.passwordRequired'),
        passwordMax: t('VALIDATION.passwordMax'),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PublicAuthLoginFormData>({
    resolver: zodResolver(validationSchema),
    shouldFocusError: false,
    defaultValues: {
      email: '',
      password: '',
      role: 'superadmin',
    },
  });

  // Reset the idempotency key whenever form values change so each edited intent gets a fresh UUIDv4.
  useEffect(() => {
    const subscription = watch(() => clearKey());
    return () => subscription.unsubscribe();
  }, [watch, clearKey]);

  const scheduleInvalidFocus = () => {
    if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
    focusTimeoutRef.current = window.setTimeout(() => {
      focusFirstInvalidFieldInForm(formRef.current);
    }, 0);
  };

  const handleRoleSelect = (role: RoleOptionConfig) => {
    setSelectedRole(role);
    setValue('role', role.id, { shouldValidate: true, shouldDirty: true });
  };

  const isBusy = loginMutation.isPending || mfaVerifyMutation.isPending || isSubmitting;

  const completeAuthenticatedRedirect = (
    effectiveRole: RoleOptionConfig['id'],
    mustChangePassword: boolean,
    mfaEnrollmentRequired = false,
  ) => {
    setLoginSuccess(true);
    const mfaTarget = PUBLIC_AUTH_FORCE_MFA_ENROLLMENT_REDIRECTS[effectiveRole];
    const forcedTarget = PUBLIC_AUTH_FORCE_PASSWORD_RESET_REDIRECTS[effectiveRole];
    const target =
      mfaEnrollmentRequired && mfaTarget
        ? mfaTarget
        : mustChangePassword && forcedTarget
          ? forcedTarget
          : (PUBLIC_AUTH_ROLE_REDIRECTS[effectiveRole] ?? PUBLIC_AUTH_ROLE_REDIRECTS.admin);
    router.replace(target);
    if (redirectTimeoutRef.current !== null) window.clearTimeout(redirectTimeoutRef.current);
    redirectTimeoutRef.current = window.setTimeout(() => {
      if (
        typeof window !== 'undefined' &&
        (window.location.pathname.startsWith('/frontend_public_auth') || window.location.pathname.startsWith('/auth'))
      ) {
        window.location.href = target;
      }
    }, REDIRECT_FALLBACK_DELAY_MS);
  };

  const handleMfaVerify = async (code: string, isRecoveryCode: boolean) => {
    if (!mfaChallengeToken) return;
    setMfaError(null);
    try {
      const envelope = await mfaVerifyMutation.mutateAsync({ mfaChallengeToken, code, isRecoveryCode });
      const data = envelope?.success ? envelope.data : null;
      completeAuthenticatedRedirect(data?.role ?? selectedRole.id, Boolean(data?.mustChangePassword));
    } catch (error) {
      setMfaError(
        resolvePublicAuthLoginErrorMessage(error, {
          configuration: t('errors.configuration'),
          connection: t('errors.connection'),
          requestFailed: t('errors.requestFailed'),
          unexpected: t('errors.unexpected'),
          invalidCredentials: t('errors.mfaInvalidCode'),
          rateLimited: t('errors.rateLimited'),
        }),
      );
    }
  };

  const onSubmit = async (data: PublicAuthLoginFormData) => {
    try {
      const idempotencyKey = await getKey();
      const loginEnvelope = await loginMutation.mutateAsync({
        payload: { email: data.email, password: data.password, role: data.role },
        idempotencyKey,
      });
      clearKey();

      if (loginEnvelope?.success && loginEnvelope.data?.mfaRequired && loginEnvelope.data.mfaChallengeToken) {
        setMfaError(null);
        setMfaChallengeToken(loginEnvelope.data.mfaChallengeToken);
        return;
      }

      const mustChangePassword = Boolean(
        loginEnvelope?.success && loginEnvelope.data && loginEnvelope.data.mustChangePassword,
      );
      const mfaEnrollmentRequired = Boolean(
        loginEnvelope?.success && loginEnvelope.data && loginEnvelope.data.mfaEnrollmentRequired,
      );
      const effectiveRole =
        loginEnvelope?.success && loginEnvelope.data ? loginEnvelope.data.role : data.role;
      completeAuthenticatedRedirect(effectiveRole, mustChangePassword, mfaEnrollmentRequired);
    } catch (error) {
      const fieldMap: Record<string, keyof PublicAuthLoginFormData> = {
        email: 'email',
        password: 'password',
        role: 'role',
      };
      const validationErrors = extractPublicAuthLoginValidationErrors(error);
      let hasMappedField = false;
      let hasUnknownField = false;
      for (const validationError of validationErrors) {
        const field = fieldMap[validationError.field];
        if (field) {
          setError(field, { type: 'server', message: t('errors.requestFailed') });
          hasMappedField = true;
        } else {
          hasUnknownField = true;
        }
      }
      if (hasMappedField) {
        scheduleInvalidFocus();
      }
      if (validationErrors.length === 0 || hasUnknownField) {
        setError('root.server', {
          type: 'server',
          message: resolvePublicAuthLoginErrorMessage(error, {
            configuration: t('errors.configuration'),
            connection: t('errors.connection'),
            requestFailed: t('errors.requestFailed'),
            unexpected: t('errors.unexpected'),
            invalidCredentials: t('errors.invalidCredentials'),
            accountLocked: t('errors.accountLocked'),
            accountInactive: t('errors.accountInactive'),
            libraryInactive: t('errors.libraryInactive'),
            roleNotAssigned: t('errors.roleNotAssigned'),
            idempotencyConflict: t('errors.idempotencyConflict'),
            databaseUnavailable: t('errors.databaseUnavailable'),
            rateLimited: t('errors.rateLimited'),
          }),
        });
      }
    }
  };

  return (
    <main className="relative flex min-h-screen overflow-x-clip bg-page text-text-primary">
      {loginSuccess && <PublicAuthSignInBlockerOverlay />}

      <PublicAuthSignInHero />

      <section className="relative z-10 flex min-h-screen w-full items-center justify-center p-4 sm:p-6 lg:w-5/12 lg:p-8 xl:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-5 flex items-center justify-center gap-2.5 lg:hidden">
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary shadow-card"
              aria-hidden="true"
            >
              <BookOpen size={18} strokeWidth={2} className="text-on-primary" />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-text-primary">
              {t('BRAND')}
            </span>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-7">
            <PublicAuthSignInErrorBoundary
              title={t('errors.boundary.title')}
              description={t('errors.boundary.description')}
              retryLabel={t('errors.boundary.retry')}
            >
              <div className="mb-4 text-center">
                <div className="mb-2.5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-primary-subtle shadow-card">
                  <Lock size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
                </div>
                <h1 className="text-xl font-extrabold tracking-tight text-text-primary">{t('LOGIN.formTitle')}</h1>
                <p className="mt-0.5 text-xs text-text-secondary">{t('LOGIN.intro')}</p>
              </div>

              {registeredNotice && (
                <p
                  data-testid="auth-login-registered-banner"
                  role="status"
                  className="mb-3 rounded-xl border border-success bg-success-bg px-3 py-2 text-center text-xs text-success-text"
                >
                  {t('LOGIN.registeredSuccess')}
                </p>
              )}

              {mfaChallengeToken ? (
                <PublicAuthSignInMfaForm
                  isBusy={isBusy}
                  errorMessage={mfaError}
                  onVerify={handleMfaVerify}
                  onCancel={() => {
                    setMfaChallengeToken(null);
                    setMfaError(null);
                  }}
                />
              ) : (
                <>
                  <PublicAuthSignInRoleSelector
                    roles={ROLES}
                    selectedRole={selectedRole}
                    disabled={isBusy}
                    onSelect={handleRoleSelect}
                  />

                  <PublicAuthSignInForm
                    formRef={formRef}
                    selectedRoleId={selectedRole.id}
                    isBusy={isBusy}
                    loginSuccess={loginSuccess}
                    showPw={showPw}
                    onTogglePw={() => setShowPw((prev) => !prev)}
                    forgotPasswordHref={PUBLIC_AUTH_SIGN_IN_ROUTES.forgotPassword}
                    signupHref={PUBLIC_AUTH_SIGN_IN_ROUTES.signup}
                    requiredLabel={t('COMMON.required')}
                    hidePasswordLabel={t('PASSWORD.hide')}
                    showPasswordLabel={t('PASSWORD.show')}
                    register={register}
                    errors={errors}
                    handleSubmit={handleSubmit}
                    onSubmit={onSubmit}
                    onInvalid={scheduleInvalidFocus}
                  />
                </>
              )}
            </PublicAuthSignInErrorBoundary>
          </div>
        </div>
      </section>
    </main>
  );
}
