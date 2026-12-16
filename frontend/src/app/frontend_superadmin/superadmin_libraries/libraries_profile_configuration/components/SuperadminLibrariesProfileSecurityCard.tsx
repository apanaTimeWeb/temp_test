'use client';

import React, { useState } from 'react';
import {
  Lock, KeyRound, Eye, EyeOff, Check, AlertCircle, CheckCircle2,
} from 'lucide-react';
import {
  SuperadminLibrariesProfileConfigurationCard as Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCard';

interface SecurityCardProps {
  tCopy: (key: string) => string;
  onChangePassword?: (currentPassword: string, newPassword: string) => Promise<string>;
  isChangingPassword?: boolean;
}

const PASSWORD_INPUT_CLS =
  'w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-all pr-10';
const PASSWORD_LABEL_CLS = 'flex items-center gap-1.5 text-xs font-medium text-text-secondary';
const TOGGLE_BTN_CLS =
  'absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer';

export default function SuperadminLibrariesProfileSecurityCard({
  tCopy,
  onChangePassword,
  isChangingPassword = false,
}: SecurityCardProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{ message: string; isError: boolean } | null>(null);

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setPasswordStatus({ message: 'Please enter your current master password.', isError: true });
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setPasswordStatus({ message: 'New password must be at least 8 characters long.', isError: true });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ message: 'New password and confirm password do not match.', isError: true });
      return;
    }
    if (!onChangePassword) {
      setPasswordStatus({ message: 'Password update handler is not available.', isError: true });
      return;
    }
    try {
      const successMsg = await onChangePassword(currentPassword, newPassword);
      setPasswordStatus({ message: successMsg, isError: false });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordStatus({
        message: err instanceof Error ? err.message : 'Failed to update master password.',
        isError: true,
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning-bg border border-border text-warning-text shrink-0">
              <Lock size={18} />
            </div>
            <div>
              <CardTitle>{tCopy("COPY.CHANGE_PASSWORD")}</CardTitle>
              <CardDescription>{tCopy("COPY.UPDATE_YOUR_ACCOUNT_PASSWORD_REGULARLY_FOR_SECURITY")}</CardDescription>
            </div>
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-warning-bg text-warning-text border border-border">
            Root Security
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={handlePasswordUpdate} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Current Password */}
            <div className="space-y-1.5">
              <label htmlFor="current-password" className={PASSWORD_LABEL_CLS}>
                <KeyRound size={12} className="text-warning-text" />
                {tCopy("COPY.CURRENT_PASSWORD")}<span className="text-danger-text">*</span>
              </label>
              <div className="relative">
                <input
                  id="current-password"
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCurrentPassword(e.target.value)}
                  placeholder="Current master password"
                  className={PASSWORD_INPUT_CLS}
                  data-testid="superadmin_libraries_profile_configuration-current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword((prev) => !prev)}
                  className={TOGGLE_BTN_CLS}
                  title={showCurrentPassword ? 'Hide password' : 'Show password'}
                >
                  {showCurrentPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="space-y-1.5">
              <label htmlFor="new-password" className={PASSWORD_LABEL_CLS}>
                <KeyRound size={12} className="text-warning-text" />
                {tCopy("COPY.NEW_PASSWORD")}<span className="text-danger-text">*</span>
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className={PASSWORD_INPUT_CLS}
                  data-testid="superadmin_libraries_profile_configuration-new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className={TOGGLE_BTN_CLS}
                  title={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label htmlFor="confirm-password" className={PASSWORD_LABEL_CLS}>
                <KeyRound size={12} className="text-warning-text" />
                {tCopy("COPY.CONFIRM_NEW_PASSWORD")}<span className="text-danger-text">*</span>
              </label>
              <div className="relative">
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={PASSWORD_INPUT_CLS}
                  data-testid="superadmin_libraries_profile_configuration-confirm-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className={TOGGLE_BTN_CLS}
                  title={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          </div>

          {/* Password Requirement Tips */}
          <div className="p-3.5 rounded-xl border border-border bg-surface flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-text-secondary">
            <span className="font-semibold text-text-primary">Password Checklist:</span>
            <span className={`inline-flex items-center gap-1 ${newPassword.length >= 8 ? 'text-success-text font-medium' : 'text-text-secondary'}`}>
              <Check size={13} className={newPassword.length >= 8 ? 'text-success-text' : 'text-text-secondary'} /> At least 8 characters
            </span>
            <span className={`inline-flex items-center gap-1 ${/[0-9]/.test(newPassword) ? 'text-success-text font-medium' : 'text-text-secondary'}`}>
              <Check size={13} className={/[0-9]/.test(newPassword) ? 'text-success-text' : 'text-text-secondary'} /> Contains number (0-9)
            </span>
            <span className={`inline-flex items-center gap-1 ${/[^A-Za-z0-9]/.test(newPassword) ? 'text-success-text font-medium' : 'text-text-secondary'}`}>
              <Check size={13} className={/[^A-Za-z0-9]/.test(newPassword) ? 'text-success-text' : 'text-text-secondary'} /> Contains special symbol
            </span>
          </div>

          {passwordStatus && (
            <div
              className={`flex items-center gap-2.5 rounded-xl border border-border p-4 text-xs sm:text-sm ${
                passwordStatus.isError
                  ? 'bg-danger-bg text-danger-text'
                  : 'bg-success-bg text-success-text'
              }`}
              role="status"
            >
              {passwordStatus.isError ? (
                <AlertCircle size={18} className="text-danger-text shrink-0" />
              ) : (
                <CheckCircle2 size={18} className="text-success-text shrink-0" />
              )}
              <span className="font-medium">{passwordStatus.message}</span>
            </div>
          )}
        </form>
      </CardContent>
      <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border">
        <span className="text-xs text-text-secondary hidden sm:inline">
          Password updates take effect on subsequent logins across all sessions.
        </span>
        <button
          type="button"
          id="change-password-btn"
          disabled={isChangingPassword}
          onClick={(e) => { void handlePasswordUpdate(e); }}
          data-testid="superadmin_libraries_profile_configuration-change-password-btn"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary shadow-card motion-safe:transition-all hover:bg-primary-hover cursor-pointer disabled:opacity-50 w-full sm:w-auto"
        >
          <KeyRound size={15} />
          {isChangingPassword ? 'Updating...' : 'Update Master Password'}
        </button>
      </CardFooter>
    </Card>
  );
}
