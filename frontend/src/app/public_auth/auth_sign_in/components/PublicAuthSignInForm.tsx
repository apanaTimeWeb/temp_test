// RESPONSIBILITY: Renders the accessible credential sign-in form, safe error banners, submit state, and signup/enquiry links.
'use client';

import type { RefObject } from 'react';
import Link from 'next/link';
import { AlertTriangle, Eye, EyeOff, Lock, MessageCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { FieldErrors, UseFormHandleSubmit, UseFormRegister } from 'react-hook-form';
import PublicAuthSignInLoader from '@/app/public_auth/auth_sign_in/components/PublicAuthSignInLoader';
import {
  PUBLIC_AUTH_SIGN_IN_FIELD_LIMITS,
  type PublicAuthLoginFormData,
} from '@/app/public_auth/auth_sign_in/schemas/PublicAuthSignInValidationSchemas';
import {
  PUBLIC_AUTH_WHATSAPP_ENQUIRY_URL,
  type PublicAuthRole,
} from '@/app/public_auth/auth_sign_in/utils/PublicAuthSignInConstants';

interface PublicAuthSignInFormProps {
  formRef: RefObject<HTMLFormElement>;
  selectedRoleId: PublicAuthRole;
  isBusy: boolean;
  loginSuccess: boolean;
  showPw: boolean;
  onTogglePw: () => void;
  forgotPasswordHref: string;
  signupHref: string;
  requiredLabel: string;
  hidePasswordLabel: string;
  showPasswordLabel: string;
  register: UseFormRegister<PublicAuthLoginFormData>;
  errors: FieldErrors<PublicAuthLoginFormData>;
  handleSubmit: UseFormHandleSubmit<PublicAuthLoginFormData>;
  onSubmit: (data: PublicAuthLoginFormData) => Promise<void>;
  onInvalid: () => void;
}

/** Accessible Sign-In credential form, error feedback, submit loader, and signup/enquiry links. */
export default function PublicAuthSignInForm({
  formRef,
  selectedRoleId,
  isBusy,
  loginSuccess,
  showPw,
  onTogglePw,
  forgotPasswordHref,
  signupHref,
  requiredLabel,
  hidePasswordLabel,
  showPasswordLabel,
  register,
  errors,
  handleSubmit,
  onSubmit,
  onInvalid,
}: PublicAuthSignInFormProps) {
  const t = useTranslations('AUTH');

  const inputBaseClass =
    'min-h-11 w-full rounded-lg border bg-input px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <>
      <form
        ref={formRef}
        data-testid="auth-login-form"
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        noValidate
        className="space-y-3"
      >
        <input type="hidden" data-testid="auth-login-role-value" {...register('role')} value={selectedRoleId} />

        <div className="space-y-1">
          <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
            {t('LOGIN.emailLabel')}
            <span aria-hidden="true" className="ms-1 text-danger-text">
              *
            </span>
            <span className="sr-only">{requiredLabel}</span>
          </label>
          <input
            maxLength={PUBLIC_AUTH_SIGN_IN_FIELD_LIMITS.EMAIL_MAX}
            id="login-email"
            data-testid="auth-login-email-input"
            type="email"
            required
            autoComplete="username"
            placeholder={t('LOGIN.emailPlaceholder')}
            disabled={isBusy}
            {...register('email')}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'auth-login-email-error' : undefined}
            className={`${inputBaseClass} ${errors.email ? 'border-danger' : 'border-border-input'}`}
          />
          {errors.email && (
            <p
              id="auth-login-email-error"
              data-testid="auth-login-email-validation-error"
              className="mt-1 flex items-center gap-1 text-xs font-medium text-danger-text"
              role="alert"
            >
              <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{errors.email.message}</span>
            </p>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="block text-xs font-bold uppercase tracking-wider text-text-primary"
            >
              {t('LOGIN.passwordLabel')}
              <span aria-hidden="true" className="ms-1 text-danger-text">
                *
              </span>
              <span className="sr-only">{requiredLabel}</span>
            </label>
            <Link
              href={forgotPasswordHref}
              className="rounded text-xs font-medium text-primary-text hover:opacity-80 motion-safe:transition-opacity motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {t('LOGIN.forgotPassword')}
            </Link>
          </div>
          <div className="relative">
            <input
              maxLength={PUBLIC_AUTH_SIGN_IN_FIELD_LIMITS.PASSWORD_MAX}
              id="login-password"
              data-testid="auth-login-password-input"
              type={showPw ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder={t('LOGIN.passwordPlaceholder')}
              disabled={isBusy}
              {...register('password')}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'auth-login-password-error' : undefined}
              className={`${inputBaseClass} pe-12 ${errors.password ? 'border-danger' : 'border-border-input'}`}
            />
            <button
              type="button"
              data-testid="auth-login-password-toggle"
              disabled={isBusy}
              aria-label={showPw ? hidePasswordLabel : showPasswordLabel}
              aria-pressed={showPw}
              onClick={onTogglePw}
              className="absolute end-0 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-text-secondary hover:text-text-primary motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-60"
            >
              {showPw ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
            </button>
          </div>
          {errors.password && (
            <p
              id="auth-login-password-error"
              data-testid="auth-login-password-validation-error"
              className="mt-1 flex items-center gap-1 text-xs font-medium text-danger-text"
              role="alert"
            >
              <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{errors.password.message}</span>
            </p>
          )}
        </div>

        {errors.root?.server?.message && (
          <div
            data-testid="auth-login-server-error-state"
            className="flex items-start gap-2 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text"
            role="alert"
          >
            <AlertTriangle size={16} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errors.root.server.message}</span>
          </div>
        )}

        <button
          id="login-submit-btn"
          data-testid="auth-login-submit"
          type="submit"
          disabled={isBusy || loginSuccess}
          className="mt-1 flex min-h-11 min-w-44 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-bold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isBusy || loginSuccess ? (
            <>
              <PublicAuthSignInLoader />
              <span>{t('LOGIN.submitting')}</span>
            </>
          ) : (
            <>
              <Lock size={16} strokeWidth={2} aria-hidden="true" />
              <span>{t('LOGIN.submit')}</span>
            </>
          )}
        </button>
      </form>

      <div className="mt-4 space-y-2.5 border-t border-border pt-3 text-xs">
        <p className="text-center text-text-secondary">
          {t('LOGIN.noAccount')}{' '}
          <Link
            href={signupHref}
            data-testid="auth-login-signup-link"
            className="rounded font-bold text-primary-text hover:opacity-80 motion-safe:transition-opacity motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {t('LOGIN.createAccount')}
          </Link>
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-text-secondary">{t('LOGIN.needAccess')}</span>
          <a
            href={PUBLIC_AUTH_WHATSAPP_ENQUIRY_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="auth-login-whatsapp-enquiry"
            aria-label={t('LOGIN.whatsappLabel')}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-success bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text shadow-card hover:opacity-90 motion-safe:transition-opacity motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <MessageCircle size={16} strokeWidth={2} className="text-success-text" aria-hidden="true" />
            <span>{t('LOGIN.whatsappCta')}</span>
          </a>
        </div>
      </div>
    </>
  );
}
