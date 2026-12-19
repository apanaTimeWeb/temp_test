// RESPONSIBILITY: Renders new password and confirm password inputs with 44x44px visibility toggles and strength meter.
'use client';

import { useState } from 'react';
import { AlertTriangle, Eye, EyeOff } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import PublicAuthPasswordStrengthMeter from '@/app/public_auth/auth_password_reset/components/PublicAuthPasswordStrengthMeter';
import {
  PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS,
  type PublicAuthResetPasswordFormData,
} from '@/app/public_auth/auth_password_reset/schemas/PublicAuthPasswordResetValidationSchemas';

interface PublicAuthPasswordResetPasswordFieldsProps {
  t: (key: string) => string;
  isBusy: boolean;
  newPassword: string;
  confirmPassword: string;
  register: UseFormRegister<PublicAuthResetPasswordFormData>;
  errors: FieldErrors<PublicAuthResetPasswordFormData>;
  inputBaseClass: string;
  inputErrorClass: string;
}

/** New password & confirmation fields with accessible 44x44px visibility toggles and strength indicator. */
export default function PublicAuthPasswordResetPasswordFields({
  t,
  isBusy,
  newPassword,
  confirmPassword,
  register,
  errors,
  inputBaseClass,
  inputErrorClass,
}: PublicAuthPasswordResetPasswordFieldsProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const isConfirmMatch = Boolean(confirmPassword && confirmPassword === newPassword && !errors.confirmPassword);

  return (
    <>
      <div className="space-y-1.5">
        <label htmlFor="auth-reset-password" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
          {t('RESET.newPasswordLabel')}
          <span aria-hidden="true" className="ms-1 text-danger-text">*</span>
          <span className="sr-only">{t('COMMON.required')}</span>
        </label>
        <div className="relative">
          <input
            maxLength={PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.PASSWORD_MAX}
            id="auth-reset-password"
            data-testid="auth-reset-password-input"
            required
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder={t('RESET.placeholders.newPassword')}
            disabled={isBusy}
            {...register('newPassword')}
            aria-invalid={Boolean(errors.newPassword)}
            aria-describedby={errors.newPassword ? 'auth-reset-password-error' : undefined}
            className={`${inputBaseClass} ${errors.newPassword ? inputErrorClass : ''}`}
          />
          <button
            data-testid="auth-reset-password-toggle"
            type="button"
            disabled={isBusy}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? t('PASSWORD.hide') : t('PASSWORD.show')}
            aria-pressed={showPassword}
            className="absolute end-0 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors motion-safe:duration-fast disabled:cursor-not-allowed disabled:opacity-60"
          >
            {showPassword ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
        {errors.newPassword && (
          <p id="auth-reset-password-error" data-testid="auth-reset-password-validation-error" className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger-text" role="alert">
            <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            <span>{errors.newPassword.message}</span>
          </p>
        )}
        <PublicAuthPasswordStrengthMeter password={newPassword} />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="auth-reset-confirm" className="block text-xs font-bold uppercase tracking-wider text-text-primary">
          {t('RESET.confirmPasswordLabel')}
          <span aria-hidden="true" className="ms-1 text-danger-text">*</span>
          <span className="sr-only">{t('COMMON.required')}</span>
        </label>
        <div className="relative">
          <input
            maxLength={PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.PASSWORD_MAX}
            id="auth-reset-confirm"
            data-testid="auth-reset-confirm-password-input"
            required
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder={t('RESET.placeholders.confirmPassword')}
            disabled={isBusy}
            {...register('confirmPassword')}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? 'auth-reset-confirm-error' : undefined}
            className={`${inputBaseClass} ${isConfirmMatch ? 'border-success' : ''} ${errors.confirmPassword ? inputErrorClass : ''}`}
          />
          <button
            data-testid="auth-reset-confirm-password-toggle"
            type="button"
            disabled={isBusy}
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={showConfirmPassword ? t('PASSWORD.hide') : t('PASSWORD.show')}
            aria-pressed={showConfirmPassword}
            className="absolute end-0 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors motion-safe:duration-fast disabled:cursor-not-allowed disabled:opacity-60"
          >
            {showConfirmPassword ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p id="auth-reset-confirm-error" data-testid="auth-reset-confirm-validation-error" className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger-text" role="alert">
            <AlertTriangle size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            <span>{errors.confirmPassword.message}</span>
          </p>
        )}
      </div>
    </>
  );
}
