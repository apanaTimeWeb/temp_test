// RESPONSIBILITY: Renders the password & confirm-password inputs with visibility toggles, inline errors, and strength meter.
'use client';

import { useState } from 'react';
import { AlertTriangle, Eye, EyeOff } from 'lucide-react';
import PublicAuthRegistrationPasswordStrengthMeter from '@/app/frontend_public_auth/auth_account_registration/components/PublicAuthRegistrationPasswordStrengthMeter';
import { PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS } from '@/app/frontend_public_auth/auth_account_registration/schemas/public_auth_registration.schemas';
import type { PublicAuthRegistrationPasswordFieldsProps } from '@/app/frontend_public_auth/auth_account_registration/types/public_auth_registration.types';

/** Password + confirmation inputs with 44x44px visibility toggles and WCAG AA strength meter. */
export default function PublicAuthRegistrationPasswordFields({
  t,
  isBusy,
  password,
  confirmPassword,
  register,
  errors,
  inputBaseClass,
  inputErrorClass,
}: PublicAuthRegistrationPasswordFieldsProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const isConfirmMatch = Boolean(confirmPassword && confirmPassword === password && !errors.confirmPassword);

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="auth-signup-password" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
            {t('SIGNUP.password')}
            <span aria-hidden="true" className="ms-1 text-danger-text">*</span>
            <span className="sr-only">{t('COMMON.required')}</span>
          </label>
          <div className="relative">
            <input
              maxLength={PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.PASSWORD_MAX}
              id="auth-signup-password"
              data-testid="auth-signup-password-input"
              required
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={t('SIGNUP.placeholders.password')}
              disabled={isBusy}
              {...register('password')}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'auth-signup-password-error' : undefined}
              className={`${inputBaseClass} pe-12 ${errors.password ? inputErrorClass : ''}`}
            />
            <button
              data-testid="auth-signup-password-toggle"
              type="button"
              disabled={isBusy}
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t('PASSWORD.hide') : t('PASSWORD.show')}
              aria-pressed={showPassword}
              className="absolute end-0 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast disabled:cursor-not-allowed disabled:opacity-60"
            >
              {showPassword ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
            </button>
          </div>
          {errors.password && (
            <p id="auth-signup-password-error" data-testid="auth-signup-password-validation-error" className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger-text" role="alert">
              <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{errors.password.message}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="auth-signup-confirm" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
            {t('SIGNUP.confirmPassword')}
            <span aria-hidden="true" className="ms-1 text-danger-text">*</span>
            <span className="sr-only">{t('COMMON.required')}</span>
          </label>
          <div className="relative">
            <input
              maxLength={PUBLIC_AUTH_REGISTRATION_FIELD_LIMITS.PASSWORD_MAX}
              id="auth-signup-confirm"
              data-testid="auth-signup-confirm-password-input"
              required
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={t('SIGNUP.placeholders.confirmPassword')}
              disabled={isBusy}
              {...register('confirmPassword')}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? 'auth-signup-confirm-error' : undefined}
              className={`${inputBaseClass} pe-12 ${errors.confirmPassword ? inputErrorClass : isConfirmMatch ? 'border-success' : ''}`}
            />
            <button
              data-testid="auth-signup-confirm-password-toggle"
              type="button"
              disabled={isBusy}
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? t('PASSWORD.hide') : t('PASSWORD.show')}
              aria-pressed={showConfirmPassword}
              className="absolute end-0 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast disabled:cursor-not-allowed disabled:opacity-60"
            >
              {showConfirmPassword ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p id="auth-signup-confirm-error" data-testid="auth-signup-confirm-validation-error" className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger-text" role="alert">
              <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{errors.confirmPassword.message}</span>
            </p>
          )}
        </div>
      </div>

      <div className="pt-1">
        <PublicAuthRegistrationPasswordStrengthMeter password={password} />
      </div>
    </>
  );
}
