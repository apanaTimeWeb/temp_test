'use client';

// RESPONSIBILITY: Self-service TOTP 2FA enrollment card for signed-in SuperAdmin actors (prevents MFA policy self-lockout).
// FLOW: SuperadminSecurityMfaPageClient -> SuperadminSecurityMfaSelfEnrollmentCard -> apiFetch(/api/v1/superadmin/security/mfa/self/*)

import { SUPERADMIN_SECURITY_MFA_API } from '@/app/frontend_superadmin/superadmin_security/security_mfa/config/superadmin_security_mfa.url_config';
import { apiFetch } from '@/lib/api';
import { CheckCircle2, Copy, KeyRound, Loader2, ShieldCheck, ShieldOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

interface SelfMfaStatus {
  mfaEnabled: boolean;
  enrollmentStatus: string | null;
}

interface SelfSetupData {
  secretKey: string;
  qrPayload: string;
}

export function SuperadminSecurityMfaSelfEnrollmentCard() {
  const [status, setStatus] = useState<SelfMfaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [setupData, setSetupData] = useState<SelfSetupData | null>(null);
  const [code, setCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<SelfMfaStatus>(SUPERADMIN_SECURITY_MFA_API.SELF_STATUS);
      if (res.success && res.data) setStatus(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadStatus(); }, [loadStatus]);

  const handleStartSetup = async () => {
    setBusy(true); setErrorMsg(null); setBackupCodes(null);
    try {
      const res = await apiFetch<SelfSetupData>(SUPERADMIN_SECURITY_MFA_API.SELF_SETUP, { method: 'POST' });
      if (!res.success || !res.data) {
        setErrorMsg(res.message || 'Unable to start 2FA setup.');
        return;
      }
      setSetupData(res.data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start 2FA setup.');
    } finally { setBusy(false); }
  };

  const handleVerify = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setErrorMsg('Enter a valid 6-digit authenticator code.');
      return;
    }
    setBusy(true); setErrorMsg(null);
    try {
      const res = await apiFetch<{ mfaEnabled: boolean; backupCodes: string[] }>(
        SUPERADMIN_SECURITY_MFA_API.SELF_VERIFY,
        { method: 'POST', body: JSON.stringify({ code: code.trim() }) },
      );
      if (!res.success || !res.data) {
        setErrorMsg(res.message || 'Invalid 6-digit authenticator code.');
        return;
      }
      setBackupCodes(res.data.backupCodes);
      setSetupData(null); setCode('');
      setStatus({ mfaEnabled: true, enrollmentStatus: 'ACTIVE' });
      toast.success('Personal 2FA enabled successfully.', { id: 'sa-self-mfa-enabled' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification failed.');
    } finally { setBusy(false); }
  };

  const handleDisable = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setErrorMsg('Enter your current 6-digit code to disable 2FA.');
      return;
    }
    setBusy(true); setErrorMsg(null);
    try {
      const res = await apiFetch<{ mfaEnabled: boolean }>(
        SUPERADMIN_SECURITY_MFA_API.SELF_DISABLE,
        { method: 'POST', body: JSON.stringify({ code: code.trim() }) },
      );
      if (!res.success) {
        setErrorMsg(res.message || 'Unable to disable 2FA.');
        return;
      }
      setCode(''); setBackupCodes(null);
      setStatus({ mfaEnabled: false, enrollmentStatus: 'DISABLED' });
      toast.success('Personal 2FA disabled.', { id: 'sa-self-mfa-disabled' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to disable 2FA.');
    } finally { setBusy(false); }
  };

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied.`, { id: `sa-self-mfa-copy-${label}` });
    } catch {
      toast.error('Clipboard unavailable.', { id: 'sa-self-mfa-copy-err' });
    }
  };

  return (
    <section
      className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4"
      aria-labelledby="sa-self-mfa-title"
      data-testid="superadmin_security_mfa-self-card"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-info bg-info-bg text-info-text">
            <KeyRound size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="sa-self-mfa-title" className="text-base font-bold text-text-primary">
              My Authenticator App (Personal 2FA)
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Enroll your personal TOTP app before enabling mandatory SuperAdmin MFA to prevent lockout.
            </p>
          </div>
        </div>
        {loading ? (
          <Loader2 size={18} className="motion-safe:animate-spin text-text-secondary shrink-0" aria-hidden="true" />
        ) : status?.mfaEnabled ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-3 py-1 text-xs font-semibold text-success-text shrink-0">
            <CheckCircle2 size={14} aria-hidden="true" /> 2FA Active
          </span>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => { void handleStartSetup(); }}
            data-testid="superadmin_security_mfa-self-setup-btn"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50 cursor-pointer shrink-0"
          >
            {busy ? <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" /> : <ShieldCheck size={15} aria-hidden="true" />}
            Set Up My 2FA
          </button>
        )}
      </div>

      {errorMsg && (
        <p role="alert" className="rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
          {errorMsg}
        </p>
      )}

      {setupData && (
        <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
          <p className="text-xs text-text-secondary">
            Add this Base32 key to Google Authenticator / Authy, then enter the 6-digit code below.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-lg border border-border bg-input px-3 py-2 text-xs font-mono text-text-primary break-all">
              {setupData.secretKey}
            </code>
            <button
              type="button"
              onClick={() => { void handleCopy(setupData.secretKey, 'Secret key'); }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
            >
              <Copy size={14} aria-hidden="true" /> Copy Key
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <input
              id="sa-mfa-enable-code"
              name="mfaEnableCode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); if (errorMsg) setErrorMsg(null); }}
              placeholder="6-digit OTP"
              aria-label="6-digit authenticator verification code"
              className="min-h-11 w-full sm:w-44 rounded-xl border border-border bg-input px-3 py-2 text-sm font-mono tracking-widest text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => { void handleVerify(); }}
              data-testid="superadmin_security_mfa-self-verify-btn"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-success px-4 py-2 text-xs font-semibold text-on-success hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {busy ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <CheckCircle2 size={14} aria-hidden="true" />}
              Verify &amp; Enable
            </button>
          </div>
        </div>
      )}

      {status?.mfaEnabled && (
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center pt-1">
          <input
            id="sa-mfa-disable-code"
            name="mfaDisableCode"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); if (errorMsg) setErrorMsg(null); }}
            placeholder="Current 6-digit OTP"
            aria-label="Current 6-digit code to disable 2FA"
            className="min-h-11 w-full sm:w-48 rounded-xl border border-border bg-input px-3 py-2 text-sm font-mono tracking-widest text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => { void handleDisable(); }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-4 py-2 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <ShieldOff size={14} aria-hidden="true" /> Disable My 2FA
          </button>
        </div>
      )}

      {backupCodes && backupCodes.length > 0 && (
        <div className="rounded-xl border border-warning bg-warning-bg p-4 space-y-2">
          <p className="text-xs font-semibold text-warning-text">
            Save these 8 one-time recovery codes now — they will not be shown again.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs text-text-primary">
            {backupCodes.map((c) => (
              <span key={c} className="rounded-lg border border-border bg-card px-2 py-1 text-center">{c}</span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
