// RESPONSIBILITY: Renders the public sign-in page shell, role selector, and form submission flow without direct token storage.
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { BookOpen, Lock } from 'lucide-react';
import PublicAuthSignInForm from '@/app/public_auth/auth_sign_in/components/PublicAuthSignInForm';
import PublicAuthSignInHero from '@/app/public_auth/auth_sign_in/components/PublicAuthSignInHero';
import PublicAuthSignInRoleSelector, {
  type RoleOptionConfig,
} from '@/app/public_auth/auth_sign_in/components/PublicAuthSignInRoleSelector';
import { PublicAuthBlockerOverlay } from '@/app/public_auth/auth_sign_in/components/PublicAuthSignInLoader';
import '@/app/public_auth/auth_sign_in/components/PublicAuthSignInStyles.css';
import {
  extractPublicAuthLoginValidationErrors,
  resolvePublicAuthLoginErrorMessage,
  usePublicAuthLoginMutation,
} from '@/app/public_auth/auth_sign_in/hooks/usePublicAuthSignInMutation';
import { usePublicAuthIdempotencyKey } from '@/app/public_auth/auth_sign_in/hooks/usePublicAuthSignInIdempotencyKey';
import {
  PUBLIC_AUTH_FORCE_PASSWORD_RESET_REDIRECTS,
  PUBLIC_AUTH_INTERNAL_URLS,
  PUBLIC_AUTH_ROLE_REDIRECTS,
} from '@/app/public_auth/auth_sign_in/config/public_auth_sign_in_url_config';
import {
  createPublicAuthLoginSchema,
  type PublicAuthLoginFormData,
} from '@/app/public_auth/auth_sign_in/schemas/PublicAuthSignInValidationSchemas';

const ROLES: RoleOptionConfig[] = [
  { id: 'superadmin', label: 'superadmin', icon: '👑' },
  { id: 'admin', label: 'admin', icon: '⚡' },
  { id: 'manager', label: 'manager', icon: '👥' },
];

/** LibraryOS multi-branch sign-in screen with role prefill, validation, and session bootstrap. */
export default function PublicAuthSignInPage() {
  const t = useTranslations('AUTH');
  const router = useRouter();
  const [showPw, setShowPw] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleOptionConfig>(ROLES[0]);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [registeredNotice, setRegisteredNotice] = useState(false);
  const redirectTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('registered') === '1') {
        setRegisteredNotice(true);
      }
    }
    return () => {
      if (redirectTimeoutRef.current !== null) {
        window.clearTimeout(redirectTimeoutRef.current);
      }
    };
  }, []);

  const { getKey, clearKey } = usePublicAuthIdempotencyKey();
  const loginMutation = usePublicAuthLoginMutation();

  const validationSchema = useMemo(
    () =>
      createPublicAuthLoginSchema({
        emailRequired: t('VALIDATION.emailRequired'),
        passwordRequired: t('VALIDATION.passwordRequired'),
      }),
    [t]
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
    defaultValues: {
      email: '',
      password: '',
      role: 'superadmin',
    },
  });

  useEffect(() => {
    const subscription = watch(() => clearKey());
    return () => subscription.unsubscribe();
  }, [watch, clearKey]);

  const handleRoleSelect = (role: RoleOptionConfig) => {
    setSelectedRole(role);
    setValue('role', role.id, { shouldValidate: true, shouldDirty: true });
  };

  const isBusy = loginMutation.isPending || isSubmitting;

  const onSubmit = async (data: PublicAuthLoginFormData) => {
    try {
      const idempotencyKey = await getKey();
      const loginEnvelope = await loginMutation.mutateAsync({
        payload: { email: data.email, password: data.password, role: data.role },
        idempotencyKey,
      });
      clearKey();

      const sessionData = loginEnvelope?.data as { mustChangePassword?: boolean } | undefined;
      const mustChangePassword = Boolean(sessionData?.mustChangePassword);

      setLoginSuccess(true);
      const target =
        mustChangePassword && PUBLIC_AUTH_FORCE_PASSWORD_RESET_REDIRECTS[data.role]
          ? PUBLIC_AUTH_FORCE_PASSWORD_RESET_REDIRECTS[data.role]!
          : (PUBLIC_AUTH_ROLE_REDIRECTS[data.role] ?? PUBLIC_AUTH_ROLE_REDIRECTS.admin);
      router.replace(target);

      if (redirectTimeoutRef.current !== null) {
        window.clearTimeout(redirectTimeoutRef.current);
      }
      redirectTimeoutRef.current = window.setTimeout(() => {
        if (
          typeof window !== 'undefined' &&
          (window.location.pathname.startsWith('/public_auth') || window.location.pathname.startsWith('/auth'))
        ) {
          window.location.href = target;
        }
      }, 1000);
    } catch (error) {
      const fieldMap: Record<string, keyof PublicAuthLoginFormData> = {
        email: 'email',
        password: 'password',
        role: 'role',
      };
      const validationErrors = extractPublicAuthLoginValidationErrors(error);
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
            message: resolvePublicAuthLoginErrorMessage(error, {
            configuration: t('errors.configuration'),
            connection: t('errors.connection'),
            requestFailed: t('errors.requestFailed'),
            unexpected: t('errors.unexpected'),
            invalidCredentials: t('errors.invalidCredentials'),
            accountLocked: t('errors.accountLocked'),
            accountInactive: t('errors.accountInactive'),
            roleNotAssigned: t('errors.roleNotAssigned'),
            idempotencyConflict: t('errors.idempotencyConflict'),
            rateLimited: t('errors.rateLimited'),
          }),
        });
      }
    }
  };

  return (
    <main className="login-bg min-h-screen lg:h-screen lg:max-h-screen overflow-x-hidden lg:overflow-hidden flex text-text-primary relative">
      <div className="absolute inset-0 dot-grid opacity-35 pointer-events-none" />
      <div className="aurora-orb-1" />
      <div className="aurora-orb-2" />

      {loginSuccess && <PublicAuthBlockerOverlay />}

      <PublicAuthSignInHero />

      <section className="w-full lg:w-5/12 xl:w-1/2 flex items-center justify-center p-4 sm:p-6 lg:p-8 h-full relative z-10">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex justify-center items-center gap-2.5 mb-5">
            <span className="brand-logo-mark" aria-hidden="true">
              <BookOpen size={18} strokeWidth={2.2} className="text-on-primary drop-shadow-xs" />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-text-primary flex items-center">
              <span>Library</span>
              <span className="text-primary-text font-black ml-0.5">OS</span>
            </span>
          </div>

          <div className="glass-login rounded-2xl p-6 sm:p-7">
            <div className="text-center mb-4">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary-subtle border border-border mb-2.5 shadow-md">
                <Lock size={18} className="text-primary-text" />
              </div>
              <h2 className="text-xl font-extrabold tracking-tight text-text-primary">{t('LOGIN.formTitle')}</h2>
              <p className="text-secondary text-xs mt-0.5">{t('LOGIN.intro')}</p>
            </div>

            {registeredNotice && (
              <p
                data-testid="auth-login-registered-banner"
                role="status"
                className="mb-3 rounded-xl border border-success bg-success-bg px-3 py-2 text-xs text-success-text text-center"
              >
                {t('LOGIN.registeredSuccess')}
              </p>
            )}

            <PublicAuthSignInRoleSelector
              roles={ROLES}
              selectedRole={selectedRole}
              disabled={isBusy}
              onSelect={handleRoleSelect}
            />

            <PublicAuthSignInForm
              selectedRoleId={selectedRole.id}
              isBusy={isBusy}
              loginSuccess={loginSuccess}
              showPw={showPw}
              onTogglePw={() => setShowPw((prev) => !prev)}
              forgotPasswordHref={PUBLIC_AUTH_INTERNAL_URLS.FORGOT_PASSWORD}
              signupHref={PUBLIC_AUTH_INTERNAL_URLS.SIGNUP}
              requiredLabel={t('COMMON.required')}
              hidePasswordLabel={t('PASSWORD.hide')}
              showPasswordLabel={t('PASSWORD.show')}
              register={register}
              errors={errors}
              handleSubmit={handleSubmit}
              onSubmit={onSubmit}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
