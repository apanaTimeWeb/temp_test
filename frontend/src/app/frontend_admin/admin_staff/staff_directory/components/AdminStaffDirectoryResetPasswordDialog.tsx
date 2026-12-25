'use client';

import type {
  AdminStaffResetPasswordPayload,
  AdminStaffResetPasswordResult,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.api';
import {
  type AdminStaffDirectoryManager,
  type AdminStaffDirectoryResetPasswordFormValues,
  createAdminStaffDirectoryResetPasswordSchema,
} from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Copy, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from '@/lib/toast';

interface AdminStaffDirectoryResetPasswordDialogProps {
  manager: AdminStaffDirectoryManager | null;
  onClose: () => void;
  onSubmit?: (managerId: string, payload: AdminStaffResetPasswordPayload) => Promise<AdminStaffResetPasswordResult>;
  isPending?: boolean;
}

export function AdminStaffDirectoryResetPasswordDialog({
  manager,
  onClose,
  onSubmit,
  isPending = false,
}: AdminStaffDirectoryResetPasswordDialogProps) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const [showPassword, setShowPassword] = useState(false);
  const [resetResult, setResetResult] = useState<AdminStaffResetPasswordResult | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const schema = useMemo(
    () => createAdminStaffDirectoryResetPasswordSchema(t('RESET_PASSWORD_VALIDATION')),
    [t],
  );

  const form = useForm<AdminStaffDirectoryResetPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      mode: 'auto',
      password: '',
      requirePasswordChange: true,
    },
  });

  const mode = form.watch('mode');
  const passwordError = form.formState.errors.password?.message;

  useEffect(() => {
    form.reset({ mode: 'auto', password: '', requirePasswordChange: true });
    setShowPassword(false);
    setResetResult(null);
    setCopied(false);
  }, [manager?.id, form]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const submitForm = form.handleSubmit(
    async (values) => {
      if (!manager || !onSubmit) return;
      try {
        const result = await onSubmit(manager.id, {
          mode: values.mode,
          ...(values.mode === 'manual' && values.password ? { password: values.password.trim() } : {}),
          requirePasswordChange: values.requirePasswordChange,
        });
        setResetResult(result);
      } catch {
        // Mutation hook surfaces localized error toast; prevent unhandled rejection.
      }
    },
    () => {
      window.requestAnimationFrame(() => {
        const el = document.getElementById('admin-staff-reset-manual-password');
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el?.focus();
      });
    },
  );

  return (
    <Dialog
      open={Boolean(manager)}
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
    >
      <DialogContent className="space-y-4 max-w-lg max-h-[90vh] overflow-y-auto">
        {resetResult ? (
          <>
            <div className="flex items-center gap-2 text-primary-text font-bold text-base">
              <ShieldCheck size={20} className="text-success-text shrink-0" />
              <DialogTitle>{t('RESET_PASSWORD_DONE_TITLE')}</DialogTitle>
            </div>
            <DialogDescription>{t('RESET_PASSWORD_DONE_DESC')}</DialogDescription>

            <div className="space-y-3 rounded-xl border border-border bg-surface-highlight p-4 text-xs">
              <div className="flex justify-between gap-2 border-b border-border pb-2">
                <span className="text-text-secondary">{t('CREDS_APPOINTED_MANAGER')}</span>
                <span className="font-semibold text-text-primary">{resetResult.name}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-border pb-2">
                <span className="text-text-secondary">{t('RESET_PASSWORD_EMAIL_LABEL')}</span>
                <span className="font-mono font-semibold text-text-primary break-all">{resetResult.email}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-border pb-2">
                <span className="text-text-secondary">{t('CREDS_LOGIN_USERNAME')}</span>
                <span className="font-mono font-bold text-text-primary">@{resetResult.username}</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                <span className="text-text-secondary">{t('CREDS_TEMP_PASSWORD')}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-info-text bg-info-bg px-2 py-0.5 rounded border border-info">
                    {resetResult.temporaryPassword}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!navigator?.clipboard) {
                        toast.error('Clipboard access is unavailable in this browser.', { id: 'admin-staff-reset-pwd-copy-err' });
                        return;
                      }
                      try {
                        await navigator.clipboard.writeText(resetResult.temporaryPassword);
                        setCopied(true);
                        toast.success(t('CREDS_PASSWORD_COPIED'), { id: 'admin-staff-reset-pwd-copy' });
                        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
                        copyTimerRef.current = window.setTimeout(() => {
                          setCopied(false);
                          copyTimerRef.current = null;
                        }, 2000);
                      } catch {
                        toast.error('Could not copy password. Please copy it manually.', { id: 'admin-staff-reset-pwd-copy-err' });
                      }
                    }}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center rounded text-text-secondary hover:text-text-primary"
                    aria-label={t('CREDS_COPY_PASSWORD')}
                    title={t('CREDS_COPY_PASSWORD')}
                  >
                    {copied ? <Check size={14} className="text-success-text" /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
              <div className="rounded-lg bg-warning-bg border border-warning p-2.5 text-xs text-warning-text">
                {resetResult.mustChangePassword ? t('RESET_PASSWORD_FORCE_NOTE') : t('RESET_PASSWORD_DIRECT_NOTE')}
              </div>
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover"
              >
                {t('CREDS_DONE')}
              </button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={submitForm} noValidate className="space-y-4">
            <div className="flex items-center gap-2 font-semibold text-text-primary">
              <KeyRound size={18} className="text-primary-text shrink-0" />
              <DialogTitle>{t('RESET_PASSWORD_MODAL_TITLE')}</DialogTitle>
            </div>
            <DialogDescription>
              {manager ? t('RESET_PASSWORD_MODAL_DESC', { name: manager.name, username: manager.username }) : ''}
            </DialogDescription>

            <div className="space-y-4">
              <div>
                <label htmlFor="admin-staff-reset-mode" className="admin-label">
                  {t('RESET_PASSWORD_MODE_LABEL')}
                </label>
                <select
                  id="admin-staff-reset-mode"
                  className="admin-input"
                  {...form.register('mode', {
                    onChange: () => {
                      form.clearErrors('password');
                    },
                  })}
                >
                  <option value="auto">{t('RESET_PASSWORD_MODE_AUTO')}</option>
                  <option value="manual">{t('RESET_PASSWORD_MODE_MANUAL')}</option>
                </select>
              </div>

              {mode === 'manual' && (
                <div>
                  <label htmlFor="admin-staff-reset-manual-password" className="admin-label">
                    {t('RESET_PASSWORD_MANUAL_LABEL')}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-staff-reset-manual-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      maxLength={128}
                      placeholder={t('RESET_PASSWORD_MANUAL_PLACEHOLDER')}
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby={passwordError ? 'admin-staff-reset-manual-password-error' : undefined}
                      className="admin-input pr-11"
                      {...form.register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded text-text-secondary hover:text-text-primary"
                      aria-label={showPassword ? t('RESET_PASSWORD_HIDE') : t('RESET_PASSWORD_SHOW')}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {passwordError && (
                    <p id="admin-staff-reset-manual-password-error" className="admin-error mt-1" role="alert">
                      {passwordError}
                    </p>
                  )}
                </div>
              )}

              <label className="flex min-h-11 items-center gap-2.5 text-sm text-text-primary cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
                  {...form.register('requirePasswordChange')}
                />
                <span>{t('RESET_PASSWORD_REQUIRE_CHANGE')}</span>
              </label>
            </div>

            <DialogFooter className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={onClose}
                className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover disabled:opacity-50"
              >
                {t('DELETE_CANCEL')}
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
              >
                {isPending ? t('RESET_PASSWORD_SUBMITTING') : t('RESET_PASSWORD_SUBMIT')}
              </button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
