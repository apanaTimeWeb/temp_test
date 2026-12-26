'use client';
// RESPONSIBILITY: Renders and updates tenant login security policy (session timeout, max failed attempts, MFA requirement).
// DATA FLOW: AdminSettingsSecurityPage -> useAdminSecurityPolicyState -> PUT /api/v1/admin/settings/security/policy.

import { useAdminSecurityPolicyState } from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecurityTabState';
import { resolveAdminSettingsSecurityErrorMessage } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from '@/lib/toast';
import { z } from 'zod';

const IPV4_OR_CIDR_RE = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\/(?:3[0-2]|[12]?\d))?$/;
const IPV6_OR_CIDR_RE = /^[0-9a-fA-F:]+(?:\/(?:12[0-8]|1[01]\d|[1-9]?\d))?$/;

const PolicyFormSchema = z.object({
  maxFailedAttempts: z.coerce.number().int().min(3, 'Minimum 3 attempts').max(50, 'Maximum 50 attempts'),
  sessionTimeoutMinutes: z.coerce.number().int().min(5, 'Minimum 5 minutes').max(1440, 'Maximum 1440 minutes'),
  mfaRequired: z.boolean(),
  ipAllowlistText: z
    .string()
    .max(4000, 'IP allowlist is too long')
    .refine((val) => parseIpAllowlist(val).length <= 100, 'Maximum 100 IP or CIDR entries allowed')
    .refine(
      (val) => parseIpAllowlist(val).every((entry) => entry.length <= 64 && (IPV4_OR_CIDR_RE.test(entry) || (entry.includes(':') && IPV6_OR_CIDR_RE.test(entry)))),
      'Each entry must be a valid IPv4/IPv6 address or CIDR range',
    ),
});

function parseIpAllowlist(raw: string): string[] {
  return Array.from(new Set(raw.split(/[\n,]+/).map((item) => item.trim()).filter(Boolean)));
}

type PolicyFormValues = z.infer<typeof PolicyFormSchema>;

export default function AdminSettingsSecurityPolicyPanel() {
  const t = useTranslations('ADMIN_SECURITY');
  const { policy, isLoading, isError, error, reload, isSaving, savePolicy } = useAdminSecurityPolicyState();
  const [editing, setEditing] = useState(false);

  const form = useForm<PolicyFormValues>({
    resolver: zodResolver(PolicyFormSchema),
    defaultValues: {
      maxFailedAttempts: 5,
      sessionTimeoutMinutes: 60,
      mfaRequired: false,
      ipAllowlistText: '',
    },
  });

  useEffect(() => {
    if (!policy) return;
    form.reset({
      maxFailedAttempts: policy.maxFailedAttempts,
      sessionTimeoutMinutes: policy.sessionTimeoutMinutes,
      mfaRequired: policy.mfaRequired,
      ipAllowlistText: Array.isArray(policy.ipAllowlist) ? policy.ipAllowlist.join(', ') : '',
    });
  }, [form, policy]);

  const handleSave = async (values: PolicyFormValues) => {
    try {
      await savePolicy({
        maxFailedAttempts: values.maxFailedAttempts,
        sessionTimeoutMinutes: values.sessionTimeoutMinutes,
        mfaRequired: values.mfaRequired,
        ipAllowlist: parseIpAllowlist(values.ipAllowlistText),
      });
      toast.success(t('POLICY_SAVED_TOAST'), { id: 'admin-security-policy-saved' });
      setEditing(false);
    } catch (err) {
      toast.error(resolveAdminSettingsSecurityErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('TOAST_POLICY_UPDATE_ERROR') }), { id: 'admin-security-policy-error' });
    }
  };

  return (
    <section className="admin-card p-6" aria-labelledby="admin-security-policy-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="admin-security-policy-title" className="text-base font-semibold text-text-primary">
            {t('LOGIN_SECURITY_TITLE')}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            {t('LOGIN_SECURITY_DESCRIPTION')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          disabled={isLoading || isError || !policy}
          data-testid="admin_security-AdminSettingsSecurityMain-control-open-policy-editor"
          className="admin-btn-primary inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
        >
          <ShieldCheck size={16} aria-hidden="true" />
          <span>{t('EDIT_POLICY')}</span>
        </button>
      </div>

      {isError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSettingsSecurityErrorMessage(error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('ERROR_LOAD_POLICY') })}</span>
          <button type="button" onClick={() => void reload()} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            {t('RETRY')}
          </button>
        </div>
      )}

      {isLoading && !policy ? (
        <div role="status" className="mt-5 p-6 text-center text-sm text-text-secondary">{t('POLICY_LOADING')}</div>
      ) : (
        <div className="mt-5 space-y-3">
          <article className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
            <div>
              <h3 className="font-semibold text-text-primary">{t('POLICY_PASSWORD_TITLE')}</h3>
              <p className="mt-1 text-sm text-text-secondary">
                {t('POLICY_LOCKOUT_DESC', { count: policy?.maxFailedAttempts ?? 5 })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(true)}
              disabled={isError || !policy}
              data-testid="admin_security-AdminSettingsSecurityMain-control-edit-password-policy"
              className="admin-btn-ghost min-h-11"
            >
              {t('EDIT_POLICY')}
            </button>
          </article>

          <article className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
            <div>
              <h3 className="font-semibold text-text-primary">{t('POLICY_TWO_FACTOR_TITLE')}</h3>
              <p className="mt-1 text-sm text-text-secondary">
                {t('POLICY_TWO_FACTOR_DESCRIPTION')}
              </p>
            </div>
            <span
              data-testid="admin_security-AdminSettingsSecurityMain-state-two-factor-policy"
              className={`admin-badge ${policy?.mfaRequired ? 'admin-badge-success' : ''}`}
            >
              {policy?.mfaRequired ? t('MFA_ENFORCED') : t('MFA_OPTIONAL')}
            </span>
          </article>

          <article className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
            <div className="min-w-0">
              <h3 className="font-semibold text-text-primary">{t('IP_ALLOWLIST_TITLE')}</h3>
              <p className="mt-1 break-words text-sm text-text-secondary" data-testid="admin_security-AdminSettingsSecurityMain-state-ip-allowlist">
                {policy?.ipAllowlist && policy.ipAllowlist.length > 0
                  ? policy.ipAllowlist.join(', ')
                  : t('IP_ALLOWLIST_UNRESTRICTED')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(true)}
              disabled={isError || !policy}
              data-testid="admin_security-AdminSettingsSecurityMain-control-edit-ip-allowlist"
              className="admin-btn-ghost min-h-11"
            >
              {t('EDIT')}
            </button>
          </article>

          <article className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
            <div>
              <h3 className="font-semibold text-text-primary">{t('POLICY_SESSION_TIMEOUT_TITLE')}</h3>
              <p className="mt-1 text-sm text-text-secondary">
                {t('POLICY_TIMEOUT_DESC', { minutes: policy?.sessionTimeoutMinutes ?? 60 })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(true)}
              disabled={isError || !policy}
              data-testid="admin_security-AdminSettingsSecurityMain-control-edit-session-policy"
              className="admin-btn-ghost min-h-11"
            >
              {t('EDIT')}
            </button>
          </article>
        </div>
      )}

      {editing && (
        <Dialog open onOpenChange={(nextOpen) => {
          if (!nextOpen && !isSaving) {
            if (policy) form.reset({ maxFailedAttempts: policy.maxFailedAttempts, sessionTimeoutMinutes: policy.sessionTimeoutMinutes, mfaRequired: policy.mfaRequired, ipAllowlistText: Array.isArray(policy.ipAllowlist) ? policy.ipAllowlist.join(', ') : '' });
            setEditing(false);
          }
        }}>
          <DialogContent className="relative w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog">
            <DialogTitle className="text-lg font-bold text-text-primary">{t('LOGIN_SECURITY_TITLE')}</DialogTitle>
            <DialogDescription className="mt-1 text-sm text-text-secondary">
              {t('POLICY_DIALOG_DESC')}
            </DialogDescription>

            <form onSubmit={form.handleSubmit(handleSave)} className="mt-4 space-y-4">
              <div>
                <label htmlFor="sec-max-failed" className="block text-xs font-semibold text-text-secondary">
                  {t('POLICY_MAX_FAILED_LABEL')}
                </label>
                <input
                  id="sec-max-failed"
                  type="number"
                  min={1}
                  max={50}
                  step={1}
                  {...form.register('maxFailedAttempts')}
                  className="admin-input mt-1 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary"
                />
                {form.formState.errors.maxFailedAttempts && (
                  <p className="mt-1 text-xs text-danger-text">{form.formState.errors.maxFailedAttempts.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="sec-session-timeout" className="block text-xs font-semibold text-text-secondary">
                  {t('POLICY_TIMEOUT_LABEL')}
                </label>
                <input
                  id="sec-session-timeout"
                  type="number"
                  min={5}
                  max={1440}
                  step={1}
                  {...form.register('sessionTimeoutMinutes')}
                  className="admin-input mt-1 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary"
                />
                {form.formState.errors.sessionTimeoutMinutes && (
                  <p className="mt-1 text-xs text-danger-text">{form.formState.errors.sessionTimeoutMinutes.message}</p>
                )}
              </div>

              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface-highlight px-3 py-2">
                <input
                  type="checkbox"
                  {...form.register('mfaRequired')}
                  className="h-4 w-4 rounded border-border text-primary-text"
                />
                <span className="text-sm font-medium text-text-primary">{t('POLICY_TWO_FACTOR_DESCRIPTION')}</span>
              </label>

              <div>
                <label htmlFor="sec-ip-allowlist" className="block text-xs font-semibold text-text-secondary">
                  {t('IP_ALLOWLIST_INPUT_LABEL')}
                </label>
                <textarea
                  id="sec-ip-allowlist"
                  rows={2}
                  maxLength={4000}
                  placeholder={t('IP_ALLOWLIST_INPUT_PLACEHOLDER')}
                  {...form.register('ipAllowlistText')}
                  className="admin-input mt-1 w-full rounded-lg border border-border bg-input px-3 py-2 font-mono text-xs text-text-primary"
                />
                {form.formState.errors.ipAllowlistText && (
                  <p className="mt-1 text-xs text-danger-text">{form.formState.errors.ipAllowlistText.message}</p>
                )}
              </div>

              <DialogFooter className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  disabled={isSaving}
                  className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover"
                >
                  {t('CANCEL')}
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  data-testid="admin_security-policy-save-btn"
                  className="inline-flex min-h-11 min-w-28 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
                >
                  {isSaving && <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" />}
                  <span>{t('SAVE_POLICY')}</span>
                </button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
