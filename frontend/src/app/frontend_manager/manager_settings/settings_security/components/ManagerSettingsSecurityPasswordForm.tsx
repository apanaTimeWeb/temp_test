'use client';

import { ButtonLoader } from '@/app/frontend_manager/components/ManagerLoader';
import { ManagerSettingsSecurityPasswordRules } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityPasswordRules';
import { changePasswordSchema } from '@/app/frontend_manager/manager_settings/settings_security/schemas/ManagerSettingsSecuritySchema';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useManagerSettingsSecurityPassword } from '@/app/frontend_manager/manager_settings/settings_security/hooks/useManagerSettingsSecurityPassword';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { scrollAndFocusElement } from '@/lib/formValidationFocus';

export function ManagerSettingsSecurityPasswordForm() {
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

  const checks = useMemo(() => ({
    length: newPassword.length >= 8,
    upper: /[A-Z]/.test(newPassword),
    lower: /[a-z]/.test(newPassword),
    number: /[0-9]/.test(newPassword),
    symbol: /[^A-Za-z0-9]/.test(newPassword),
    matches: Boolean(newPassword && newPassword === confirmPassword),
  }), [newPassword, confirmPassword]);

  const strengthScore = useMemo(() => {
    if (!newPassword) return 0;
    let score = 0;
    if (checks.length) score += 25;
    if (checks.upper) score += 20;
    if (checks.lower) score += 15;
    if (checks.number) score += 20;
    if (checks.symbol) score += 20;
    return Math.min(100, score);
  }, [newPassword, checks]);

  const strengthLabel = useMemo(() => {
    if (strengthScore === 0) return { label: 'Empty', color: 'text-text-secondary' };
    if (strengthScore < 40) return { label: 'Weak', color: 'text-danger' };
    if (strengthScore < 75) return { label: 'Medium', color: 'text-warning' };
    return { label: 'Strong', color: 'text-success' };
  }, [strengthScore]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setInvalidField(null);
    const result = changePasswordSchema.safeParse({ currentPassword, newPassword, confirmPassword });
    if (!result.success) {
      const firstIssue = result.error.errors[0];
      const fieldKey = String(firstIssue?.path?.[0] ?? 'newPassword');
      const resolvedField =
        fieldKey === 'currentPassword' || fieldKey === 'confirmPassword' ? fieldKey : 'newPassword';
      const firstError = firstIssue?.message || 'Please check the form inputs.';
      setInvalidField(resolvedField);
      setStatusMessage({ type: 'error', text: firstError });
      toast.error(firstError, { id: 'manager-security-password-validation-error' });
      scrollAndFocusElement(document.getElementById(resolvedField));
      return;
    }

    setIsSubmitting(true);
    const outcome = await submitPasswordChange({ currentPassword, newPassword, confirmPassword });
    setIsSubmitting(false);
    if (!outcome.ok) {
      setStatusMessage({ type: 'error', text: outcome.error });
      return;
    }
    setStatusMessage({ type: 'success', text: 'Password updated successfully.' });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    if (forcePasswordReset) {
      router.replace('/manager');
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-text-primary" />
          <h2 className="text-sm sm:text-base font-bold text-text-primary">Change Password</h2>
        </div>
        {newPassword && (
          <span className={`text-xs font-semibold ${strengthLabel.color}`}>
            Strength: {strengthLabel.label}
          </span>
        )}
      </div>

      {statusMessage && (
        <div
          className={`flex items-center gap-2.5 rounded-lg border p-3 text-xs font-medium ${
            statusMessage.type === 'success'
              ? 'border-success bg-success-bg text-success'
              : 'border-danger bg-danger-bg text-danger'
          }`}
          role="alert"
        >
          {statusMessage.type === 'success' ? (
            <ShieldCheck className="h-4 w-4 shrink-0 text-success" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-danger" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="currentPassword" className="block text-xs font-semibold text-text-primary mb-1">
            Current Password
          </label>
          <div className="relative">
            <input
              maxLength={128} id="currentPassword" name="currentPassword"
              type={showCurrent ? 'text' : 'password'} value={currentPassword}
              aria-invalid={invalidField === 'currentPassword'}
              onChange={(e) => { setCurrentPassword(e.target.value); if (invalidField === 'currentPassword') setInvalidField(null); }}
              placeholder="Enter current password" autoComplete="current-password" required
              className={`w-full rounded-lg border bg-surface px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 ${invalidField === 'currentPassword' ? 'border-danger focus:border-danger focus:ring-danger' : 'border-border focus:border-primary focus:ring-primary'}`}
            />
            <button
              type="button" onClick={() => setShowCurrent(!showCurrent)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-0.5"
              aria-label={showCurrent ? 'Hide password' : 'Show password'}
            >
              {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="newPassword" className="block text-xs font-semibold text-text-primary mb-1">
            New Password
          </label>
          <div className="relative">
            <input
              maxLength={128} id="newPassword" name="newPassword"
              type={showNew ? 'text' : 'password'} value={newPassword}
              aria-invalid={invalidField === 'newPassword'}
              onChange={(e) => { setNewPassword(e.target.value); if (invalidField === 'newPassword') setInvalidField(null); }}
              placeholder="Minimum 8 characters with symbol & number" autoComplete="new-password" required
              className={`w-full rounded-lg border bg-surface px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 ${invalidField === 'newPassword' ? 'border-danger focus:border-danger focus:ring-danger' : 'border-border focus:border-primary focus:ring-primary'}`}
            />
            <button
              type="button" onClick={() => setShowNew(!showNew)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-0.5"
              aria-label={showNew ? 'Hide password' : 'Show password'}
            >
              {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <ManagerSettingsSecurityPasswordRules checks={checks} />
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-xs font-semibold text-text-primary mb-1">
            Confirm New Password
          </label>
          <div className="relative">
            <input
              maxLength={128} id="confirmPassword" name="confirmPassword"
              type={showConfirm ? 'text' : 'password'} value={confirmPassword}
              aria-invalid={invalidField === 'confirmPassword'}
              onChange={(e) => { setConfirmPassword(e.target.value); if (invalidField === 'confirmPassword') setInvalidField(null); }}
              placeholder="Re-enter new password" autoComplete="new-password" required
              className={`w-full rounded-lg border bg-surface px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 ${invalidField === 'confirmPassword' ? 'border-danger focus:border-danger focus:ring-danger' : 'border-border focus:border-primary focus:ring-primary'}`}
            />
            <button
              type="button" onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-0.5"
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
            >
              {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {confirmPassword && (
            <div className="mt-1">
              <span className={`text-micro font-medium inline-flex items-center gap-1 ${checks.matches ? 'text-success' : 'text-danger'}`}>
                {checks.matches ? <><CheckCircle2 size={11} /> Passwords match</> : <><XCircle size={11} /> Passwords do not match</>}
              </span>
            </div>
          )}
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-primary hover:opacity-90 border border-primary disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-xs font-bold text-on-primary motion-safe:transition-all cursor-pointer shadow-md"
          >
            {isSubmitting ? <ButtonLoader icon="key-round" /> : <ShieldCheck size={14} />}
            {isSubmitting ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
