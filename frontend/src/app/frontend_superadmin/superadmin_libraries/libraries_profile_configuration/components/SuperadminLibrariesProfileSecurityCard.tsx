'use client';

import React, { useRef, useState } from 'react';
import { Lock, KeyRound, Eye, EyeOff, Check, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  SuperadminLibrariesProfileConfigurationCard as Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCard';
import { formatProfileConfigurationErrorTag } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/utils/SuperadminLibrariesProfileConfigurationError';

interface SecurityCardProps {
  tCopy: (key: string, values?: Record<string, string | number>) => string;
  onChangePassword?: (currentPassword: string, newPassword: string) => Promise<string>;
  isChangingPassword?: boolean;
}

const PASSWORD_INPUT_CLS =
  'w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-all pr-12';
const PASSWORD_LABEL_CLS = 'flex items-center gap-1.5 text-xs font-medium text-text-secondary';
const TOGGLE_BTN_CLS =
  'absolute right-0 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer';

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
  const currentPasswordRef = useRef<HTMLInputElement | null>(null);
  const newPasswordRef = useRef<HTMLInputElement | null>(null);
  const confirmPasswordRef = useRef<HTMLInputElement | null>(null);

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setPasswordStatus({ message: tCopy('COPY.PROFILE_PWD_ERR_CURRENT_REQ'), isError: true });
      currentPasswordRef.current?.focus();
      return;
    }
    if (!newPassword || newPassword.length < 12) {
      setPasswordStatus({ message: tCopy('COPY.PROFILE_PWD_ERR_MIN_LEN'), isError: true });
      newPasswordRef.current?.focus();
      return;
    }
    if (!/[0-9]/.test(newPassword)) {
      setPasswordStatus({ message: tCopy('COPY.PROFILE_PWD_ERR_NUM_REQ'), isError: true });
      newPasswordRef.current?.focus();
      return;
    }
    if (!/[^A-Za-z0-9]/.test(newPassword)) {
      setPasswordStatus({ message: tCopy('COPY.PROFILE_PWD_ERR_SYM_REQ'), isError: true });
      newPasswordRef.current?.focus();
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordStatus({ message: tCopy('COPY.PROFILE_PWD_ERR_SAME'), isError: true });
      newPasswordRef.current?.focus();
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ message: tCopy('COPY.PROFILE_PWD_ERR_MISMATCH'), isError: true });
      confirmPasswordRef.current?.focus();
      return;
    }
    if (!onChangePassword) {
      setPasswordStatus({ message: tCopy('COPY.PROFILE_PWD_ERR_HANDLER'), isError: true });
      return;
    }
    try {
      const successMsg = await onChangePassword(currentPassword, newPassword);
      setPasswordStatus({ message: successMsg, isError: false });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      const detail = err instanceof Error && err.message.trim().length > 0 ? err.message.trim() : tCopy('COPY.PROFILE_PWD_ERR_FAILED');
      setPasswordStatus({
        message: `${detail}${formatProfileConfigurationErrorTag(err)}`,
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
              <Lock size={18} aria-hidden="true" />
            </div>
            <div>
              <CardTitle>{tCopy('COPY.CHANGE_PASSWORD')}</CardTitle>
              <CardDescription>{tCopy('COPY.UPDATE_YOUR_ACCOUNT_PASSWORD_REGULARLY_FOR_SECURITY')}</CardDescription>
            </div>
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-warning-bg text-warning-text border border-border">
            {tCopy('COPY.PROFILE_ROOT_SECURITY')}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <form id="superadmin-profile-password-form" noValidate onSubmit={(e) => { void handlePasswordUpdate(e); }} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="current-password" className={PASSWORD_LABEL_CLS}>
                <KeyRound size={12} className="text-warning-text" aria-hidden="true" />
                {tCopy('COPY.CURRENT_PASSWORD')}<span className="text-danger-text">*</span>
              </label>
              <div className="relative">
                <input
                  id="current-password"
                  name="currentPassword"
                  ref={currentPasswordRef}
                  type={showCurrentPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  maxLength={128}
                  aria-required="true"
                  value={currentPassword}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCurrentPassword(e.target.value)}
                  placeholder={tCopy('COPY.PROFILE_PWD_CURRENT_PLACEHOLDER')}
                  className={PASSWORD_INPUT_CLS}
                  data-testid="superadmin_libraries_profile_configuration-current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword((prev) => !prev)}
                  className={TOGGLE_BTN_CLS}
                  aria-label={showCurrentPassword ? tCopy('COPY.PROFILE_PWD_HIDE_CURRENT') : tCopy('COPY.PROFILE_PWD_SHOW_CURRENT')}
                  title={showCurrentPassword ? tCopy('COPY.PROFILE_PWD_HIDE') : tCopy('COPY.PROFILE_PWD_SHOW')}
                >
                  {showCurrentPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-password" className={PASSWORD_LABEL_CLS}>
                <KeyRound size={12} className="text-warning-text" aria-hidden="true" />
                {tCopy('COPY.NEW_PASSWORD')}<span className="text-danger-text">*</span>
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  name="newPassword"
                  ref={newPasswordRef}
                  type={showNewPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={128}
                  aria-required="true"
                  value={newPassword}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewPassword(e.target.value)}
                  placeholder={tCopy('COPY.PROFILE_PWD_NEW_PLACEHOLDER')}
                  className={PASSWORD_INPUT_CLS}
                  data-testid="superadmin_libraries_profile_configuration-new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className={TOGGLE_BTN_CLS}
                  aria-label={showNewPassword ? tCopy('COPY.PROFILE_PWD_HIDE_NEW') : tCopy('COPY.PROFILE_PWD_SHOW_NEW')}
                  title={showNewPassword ? tCopy('COPY.PROFILE_PWD_HIDE') : tCopy('COPY.PROFILE_PWD_SHOW')}
                >
                  {showNewPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirm-password" className={PASSWORD_LABEL_CLS}>
                <KeyRound size={12} className="text-warning-text" aria-hidden="true" />
                {tCopy('COPY.CONFIRM_NEW_PASSWORD')}<span className="text-danger-text">*</span>
              </label>
              <div className="relative">
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  ref={confirmPasswordRef}
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={128}
                  aria-required="true"
                  value={confirmPassword}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
                  placeholder={tCopy('COPY.PROFILE_PWD_CONFIRM_PLACEHOLDER')}
                  className={PASSWORD_INPUT_CLS}
                  data-testid="superadmin_libraries_profile_configuration-confirm-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className={TOGGLE_BTN_CLS}
                  aria-label={showConfirmPassword ? tCopy('COPY.PROFILE_PWD_HIDE_CONFIRM') : tCopy('COPY.PROFILE_PWD_SHOW_CONFIRM')}
                  title={showConfirmPassword ? tCopy('COPY.PROFILE_PWD_HIDE') : tCopy('COPY.PROFILE_PWD_SHOW')}
                >
                  {showConfirmPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-border bg-surface flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-text-secondary">
            <span className="font-semibold text-text-primary">{tCopy('COPY.PROFILE_PWD_CHECKLIST')}</span>
            <span className={`inline-flex items-center gap-1 ${newPassword.length >= 12 ? 'text-success-text font-medium' : 'text-text-secondary'}`}>
              <Check size={13} aria-hidden="true" /> {tCopy('COPY.PROFILE_PWD_RULE_LEN')}
            </span>
            <span className={`inline-flex items-center gap-1 ${/[0-9]/.test(newPassword) ? 'text-success-text font-medium' : 'text-text-secondary'}`}>
              <Check size={13} aria-hidden="true" /> {tCopy('COPY.PROFILE_PWD_RULE_NUM')}
            </span>
            <span className={`inline-flex items-center gap-1 ${/[^A-Za-z0-9]/.test(newPassword) ? 'text-success-text font-medium' : 'text-text-secondary'}`}>
              <Check size={13} aria-hidden="true" /> {tCopy('COPY.PROFILE_PWD_RULE_SYM')}
            </span>
          </div>

          {passwordStatus && (
            <div
              id="profile-password-status"
              className={`flex items-center gap-2.5 rounded-xl border p-4 text-xs sm:text-sm ${
                passwordStatus.isError ? 'border-danger bg-danger-bg text-danger-text' : 'border-border bg-success-bg text-success-text'
              }`}
              role={passwordStatus.isError ? 'alert' : 'status'}
            >
              {passwordStatus.isError ? (
                <AlertCircle size={18} className="text-danger-text shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 size={18} className="text-success-text shrink-0" aria-hidden="true" />
              )}
              <span className="font-medium">{passwordStatus.message}</span>
            </div>
          )}
        </form>
      </CardContent>
      <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border">
        <span className="text-xs text-text-secondary hidden sm:inline">
          {tCopy('COPY.PROFILE_PWD_NOTE')}
        </span>
        <button
          type="submit"
          form="superadmin-profile-password-form"
          id="change-password-btn"
          disabled={isChangingPassword}
          data-testid="superadmin_libraries_profile_configuration-change-password-btn"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary shadow-card motion-safe:transition-all hover:bg-primary-hover cursor-pointer disabled:opacity-50 w-full sm:w-auto"
        >
          <KeyRound size={15} aria-hidden="true" />
          {isChangingPassword ? tCopy('COPY.PROFILE_PWD_UPDATING') : tCopy('COPY.PROFILE_PWD_UPDATE_BTN')}
        </button>
      </CardFooter>
    </Card>
  );
}
