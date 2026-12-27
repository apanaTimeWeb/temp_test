'use client';

// RESPONSIBILITY: Signed-in admin identity card with personal displayName editing separated from tenant library details.

import { useState } from 'react';
import { useAdminSettingsProfileMutations } from '@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileMutations';
import type { AdminProfileSignedInAccount } from '@/app/frontend_admin/admin_settings/settings_profile/types/AdminSettingsProfileTypes';
import { displayValue } from '@/lib/display_value';
import { toast } from '@/lib/toast';
import { Check, Loader2, Pencil, Shield, UserCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminSettingsProfileSignedInCardProps {
  readonly account: AdminProfileSignedInAccount | null;
}

export function AdminSettingsProfileSignedInCard({ account }: AdminSettingsProfileSignedInCardProps) {
  if (!account) return null;
  return <AdminSettingsProfileSignedInCardBody account={account} />;
}

function AdminSettingsProfileSignedInCardBody({ account }: { readonly account: AdminProfileSignedInAccount }) {
  const t = useTranslations('ADMIN_PROFILE');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const { saveAccount, isSavingAccount } = useAdminSettingsProfileMutations();
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const startEdit = () => {
    setDisplayName(account.displayName ?? '');
    setError(null);
    setIsEditing(true);
  };

  const handleCancel = () => {
    if (isSavingAccount) return;
    setError(null);
    setIsEditing(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setError(tOr('ERROR_NAME_TOO_SHORT', 'Enter at least 2 characters for your name.'));
      return;
    }
    if (trimmed.length > 120) {
      setError(tOr('ERROR_NAME_TOO_LONG', 'Name must be 120 characters or fewer.'));
      return;
    }
    setError(null);
    try {
      await saveAccount({ displayName: trimmed });
      setIsEditing(false);
      toast.success(tOr('SIGNED_IN_NAME_SAVED', 'Account name updated successfully.'), { id: 'admin-account-name-saved' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : tOr('SIGNED_IN_NAME_ERROR', 'Failed to update account name.');
      setError(msg);
      toast.error(msg, { id: 'admin-account-name-error' });
    }
  };

  return (
    <div
      data-testid="admin-profile-signed-in-account"
      className="rounded-2xl border border-border bg-surface-highlight p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text">
            <UserCheck size={17} aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              {tOr('SIGNED_IN_ACCOUNT_TITLE', 'Signed-in Admin Account')}
            </h3>
            <p className="text-xs text-text-secondary">
              {tOr('SIGNED_IN_ACCOUNT_SUBTITLE', 'Your personal login identity (separate from shared Library Details below).')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {account.role && (
            <span className="inline-flex items-center gap-1 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
              <Shield size={12} aria-hidden="true" />
              {account.role}
            </span>
          )}
          {!isEditing && (
            <button
              type="button"
              data-testid="admin-profile-edit-account-name-btn"
              onClick={startEdit}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <Pencil size={12} aria-hidden="true" />
              {tOr('SIGNED_IN_EDIT_NAME_BTN', 'Edit Name')}
            </button>
          )}
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="font-semibold uppercase tracking-wider text-text-secondary">
            {tOr('SIGNED_IN_DISPLAY_NAME', 'Account Name')}
          </dt>
          {isEditing ? (
            <dd className="mt-1">
              <form onSubmit={(e) => { void handleSave(e); }} className="space-y-1.5" noValidate>
                <div className="flex items-center gap-1.5">
                  <input
                    id="signed-in-account-display-name"
                    type="text"
                    maxLength={120}
                    autoFocus
                    aria-label={tOr('SIGNED_IN_DISPLAY_NAME', 'Account Name')}
                    aria-invalid={Boolean(error)}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  />
                  <button
                    type="submit"
                    data-testid="admin-profile-save-account-name-btn"
                    disabled={isSavingAccount}
                    aria-label={tOr('SIGNED_IN_SAVE_NAME_BTN', 'Save name')}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  >
                    {isSavingAccount ? <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    data-testid="admin-profile-cancel-account-name-btn"
                    disabled={isSavingAccount}
                    onClick={handleCancel}
                    aria-label={tOr('BTN_CANCEL', 'Cancel')}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
                {error && <p role="alert" className="text-xs text-danger-text">{error}</p>}
              </form>
            </dd>
          ) : (
            <dd className="mt-0.5 truncate font-semibold text-text-primary">{displayValue(account.displayName)}</dd>
          )}
        </div>
        <div className="min-w-0">
          <dt className="font-semibold uppercase tracking-wider text-text-secondary">
            {tOr('SIGNED_IN_EMAIL', 'Login Email')}
          </dt>
          <dd className="mt-0.5 truncate font-medium text-text-primary">{displayValue(account.email)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="font-semibold uppercase tracking-wider text-text-secondary">
            {tOr('SIGNED_IN_USERNAME', 'Username')}
          </dt>
          <dd className="mt-0.5 truncate font-mono text-text-primary">{displayValue(account.username)}</dd>
        </div>
      </dl>
    </div>
  );
}
