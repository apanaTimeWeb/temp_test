'use client';

import { ManagerSettingsSecurityPasswordRules } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityPasswordRules';
import { useManagerSettingsSecurityPassword } from '@/app/frontend_manager/manager_settings/settings_security/hooks/useManagerSettingsSecurityPassword';
import {
  buildChangePasswordSchema,
  DEFAULT_MANAGER_PASSWORD_POLICY,
} from '@/app/frontend_manager/manager_settings/settings_security/schemas/ManagerSettingsSecuritySchema';
import type { ManagerPasswordPolicyRule } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { clearAuthState, revokeSessionBestEffort } from '@/lib/auth';
import { scrollAndFocusElement } from '@/lib/formValidationFocus';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, ShieldCheck, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useMemo, useState } from 'react';
import { MANAGER_SETTINGS_SECURITY_ROUTES } from '@/app/frontend_manager/manager_settings/settings_security/config/manager_settings_security.url_config';
import { toast } from '@/lib/toast';

interface ManagerSettingsSecurityPasswordFormProps {
  passwordPolicy?: ManagerPasswordPolicyRule | null;
}

export function ManagerSettingsSecurityPasswordForm({ passwordPolicy }: ManagerSettingsSecurityPasswordFormProps = {}) {
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const router = useRouter();
  const searchParams = useSearchParams();
  const forcePasswordReset = searchParams?.get('forcePasswordReset') === '1';
  const { submitPasswordChange } = useManagerSettingsSecurityPassword();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [invalidField, setInvalidField] = useState<'currentPassword' | 'newPassword' | 'confirmPassword' | null>(null);

  const activePolicy = useMemo<ManagerPasswordPolicyRule>(
    () => ({
      minLength: Math.min(128, Math.max(8, passwordPolicy?.minLength ?? DEFAULT_MANAGER_PASSWORD_POLICY.minLength)),
      requireUpper: passwordPolicy?.requireUpper ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireUpper,
      requireLower: passwordPolicy?.requireLower ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireLower,
      requireNumbers: passwordPolicy?.requireNumbers ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireNumbers,
      requireSymbol: passwordPolicy?.requireSymbol ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireSymbol,
      expiryDays: passwordPolicy?.expiryDays ?? DEFAULT_MANAGER_PASSWORD_POLICY.expiryDays,
    }),
    [passwordPolicy],
  );

  const dynamicSchema = useMemo(() => buildChangePasswordSchema(activePolicy), [activePolicy]);

  const checks = useMemo(() => ({
    length: newPassword.length >= activePolicy.minLength && newPassword.length <= 128,
    upper: !activePolicy.requireUpper || /[A-Z]/.test(newPassword),
    lower: !activePolicy.requireLower || /[a-z]/.test(newPassword),
    number: !activePolicy.requireNumbers || /[0-9]/.test(newPassword),
    symbol: !activePolicy.requireSymbol || /[^A-Za-z0-9]/.test(newPassword),
    matches: Boolean(newPassword && newPassword === confirmPassword),
  }), [newPassword, confirmPassword, activePolicy]);

  const strengthScore = useMemo(() => {
    if (!newPassword) return 0;
    const weights: Array<{ ok: boolean; weight: number }> = [
      { ok: checks.length, weight: 25 },
      ...(activePolicy.requireUpper ? [{ ok: checks.upper, weight: 20 }] : []),
      ...(activePolicy.requireLower ? [{ ok: checks.lower, weight: 15 }] : []),
      ...(activePolicy.requireNumbers ? [{ ok: checks.number, weight: 20 }] : []),
      ...(activePolicy.requireSymbol ? [{ ok: checks.symbol, weight: 20 }] : []),
    ];
    const totalPossible = weights.reduce((acc, item) => acc + item.weight, 0) || 100;
    const earned = weights.reduce((acc, item) => acc + (item.ok ? item.weight : 0), 0);
    return Math.min(100, Math.round((earned / totalPossible) * 100));
  }, [newPassword, checks, activePolicy]);

  const strengthInfo = strengthScore < 40
    ? { label: tUi('strength_weak'), color: 'text-danger-text' }
    : strengthScore < 75
      ? { label: tUi('strength_fair'), color: 'text-warning-text' }
      : { label: tUi('strength_strong'), color: 'text-success-text' };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setInvalidField(null);
    const result = dynamicSchema.safeParse({ currentPassword, newPassword, confirmPassword });
    if (!result.success) {
      const firstIssue = result.error.errors[0];
      const fieldKey = String(firstIssue?.path?.[0] ?? 'newPassword');
      const resolvedField = fieldKey === 'currentPassword' || fieldKey === 'confirmPassword' ? fieldKey : 'newPassword';
      const firstError = firstIssue?.message || tUi('password_subheading');
      setInvalidField(resolvedField);
      setStatusMessage({ type: 'error', text: firstError });
      toast.error(firstError, { id: 'manager-security-password-validation-error' });
      scrollAndFocusElement(document.getElementById(resolvedField));
      return;
    }

    setIsSubmitting(true);
    const outcome = await submitPasswordChange({ currentPassword, newPassword, confirmPassword });
    setIsSubmitting(false);
    if (!outcome.ok) { setStatusMessage({ type: 'error', text: outcome.error }); return; }
    setStatusMessage({ type: 'success', text: tUi('password_updated_success') });
    setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    await revokeSessionBestEffort('manager');
    clearAuthState('manager');
    router.replace('/auth/login');
  };

  return (
    <div data-testid="manager_settings_security-password-form" className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-text-primary" />
          <h2 className="text-sm sm:text-base font-bold text-text-primary">{tUi('password_heading')}</h2>
        </div>
        {newPassword && (
          <span className={`text-xs font-semibold ${strengthInfo.color}`}>
            {tUi('password_strength')}: {strengthInfo.label}
          </span>
        )}
      </div>

      {statusMessage && (
        <div id="password-form-status" className={`flex items-center gap-2.5 rounded-lg border p-3 text-xs font-medium ${statusMessage.type === 'success' ? 'border-success bg-success-bg text-success-text' : 'border-danger bg-danger-bg text-danger-text'}`} role="alert">
          {statusMessage.type === 'success' ? <ShieldCheck className="h-4 w-4 shrink-0 text-success-text" /> : <AlertCircle className="h-4 w-4 shrink-0 text-danger-text" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <div>
          <label htmlFor="currentPassword" className="block text-xs font-semibold text-text-primary mb-1">{tUi('current_password')}</label>
          <div className="relative">
            <input
              maxLength={128} id="currentPassword" name="currentPassword" data-testid="manager_settings_security-input-current-password"
              type={showCurrent ? 'text' : 'password'} value={currentPassword}
              aria-invalid={invalidField === 'currentPassword'}
              aria-describedby={invalidField === 'currentPassword' ? 'password-form-status' : undefined}
              onChange={(e) => { setCurrentPassword(e.target.value); if (invalidField === 'currentPassword') setInvalidField(null); }}
              placeholder={tUi('current_password_placeholder')} autoComplete="current-password" required
              className={`min-h-11 w-full rounded-lg border bg-surface px-3.5 pr-12 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 ${invalidField === 'currentPassword' ? 'border-danger focus:border-danger focus:ring-danger' : 'border-border focus:border-primary focus:ring-primary'}`}
            />
            <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer" aria-label={showCurrent ? tUi('hide_password') : tUi('show_password')}>
              {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="newPassword" className="block text-xs font-semibold text-text-primary mb-1">{tUi('new_password')}</label>
          <div className="relative">
            <input
              maxLength={128} id="newPassword" name="newPassword" data-testid="manager_settings_security-input-new-password"
              type={showNew ? 'text' : 'password'} value={newPassword}
              aria-invalid={invalidField === 'newPassword'}
              aria-describedby={invalidField === 'newPassword' ? 'password-form-status' : undefined}
              onChange={(e) => { setNewPassword(e.target.value); if (invalidField === 'newPassword') setInvalidField(null); }}
              placeholder={tUi('new_password_placeholder')} autoComplete="new-password" required
              className={`min-h-11 w-full rounded-lg border bg-surface px-3.5 pr-12 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 ${invalidField === 'newPassword' ? 'border-danger focus:border-danger focus:ring-danger' : 'border-border focus:border-primary focus:ring-primary'}`}
            />
            <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer" aria-label={showNew ? tUi('hide_password') : tUi('show_password')}>
              {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <ManagerSettingsSecurityPasswordRules checks={checks} passwordPolicy={activePolicy} />
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-xs font-semibold text-text-primary mb-1">{tUi('confirm_password')}</label>
          <div className="relative">
            <input
              maxLength={128} id="confirmPassword" name="confirmPassword" data-testid="manager_settings_security-input-confirm-password"
              type={showConfirm ? 'text' : 'password'} value={confirmPassword}
              aria-invalid={invalidField === 'confirmPassword'}
              aria-describedby={invalidField === 'confirmPassword' ? 'password-form-status' : undefined}
              onChange={(e) => { setConfirmPassword(e.target.value); if (invalidField === 'confirmPassword') setInvalidField(null); }}
              placeholder={tUi('confirm_password_placeholder')} autoComplete="new-password" required
              className={`min-h-11 w-full rounded-lg border bg-surface px-3.5 pr-12 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 ${invalidField === 'confirmPassword' ? 'border-danger focus:border-danger focus:ring-danger' : 'border-border focus:border-primary focus:ring-primary'}`}
            />
            <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer" aria-label={showConfirm ? tUi('hide_password') : tUi('show_password')}>
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {confirmPassword && (
            <div className="mt-1">
              <span className={`text-xs font-medium inline-flex items-center gap-1 ${checks.matches ? 'text-success-text' : 'text-danger-text'}`}>
                {checks.matches ? <><CheckCircle2 size={11} /> {tUi('rule_match')}</> : <><XCircle size={11} /> {tUi('passwords_do_not_match')}</>}
              </span>
            </div>
          )}
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit" data-testid="manager_settings_security-btn-update-password" disabled={isSubmitting}
            className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-primary hover:opacity-90 border border-primary disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-xs font-bold text-on-primary cursor-pointer shadow-md"
          >
            {isSubmitting ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <ShieldCheck size={14} />}
            {isSubmitting ? tUi('btn_updating') : tUi('btn_update_password')}
          </button>
        </div>
      </form>
    </div>
  );
}
