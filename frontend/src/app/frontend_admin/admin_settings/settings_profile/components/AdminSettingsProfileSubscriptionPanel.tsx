'use client';

// RESPONSIBILITY: AdminSettingsProfileSubscriptionPanel component owned by admin_settings/settings_profile.

import { ADMIN_SETTINGS_PROFILE_ROUTES } from '@/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config';
import {
  useAdminSettingsProfileRecord,
  useAdminSettingsProfileSubscription,
} from '@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileData';
import {
  formatAdminSubscriptionQuotaCsvValue,
  formatAdminSubscriptionQuotaDisplay,
  formatAdminSubscriptionQuotaNote,
  formatStorageQuotaDisplay,
  resolveQuotaLimit,
  resolveQuotaOverBy,
} from '@/app/frontend_admin/admin_settings/settings_profile/utils/formatAdminSubscriptionQuota';
import { escapeAdminProfileCsvCell } from '@/app/frontend_admin/admin_settings/settings_profile/utils/resolveAdminSettingsProfileErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { displayValue } from '@/lib/display_value';
import { format } from 'date-fns';
import { Armchair, Building2, CheckCircle2, Clock, Crown, FileText, HardDrive, Layers, Lock, MessageSquare, ShieldCheck, UserCheck, Users, Zap } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { toast } from '@/lib/toast';

function getStatusBadgeClasses(status: string, expired?: boolean): { badge: string; dot: string } {
  const upper = status.toUpperCase();
  if (expired || upper === 'SUSPENDED' || upper === 'CANCELLED' || upper === 'EXPIRED') {
    return { badge: 'border-danger bg-danger-bg text-danger-text', dot: 'bg-danger' };
  }
  if (upper === 'PAST_DUE' || upper === 'GRACE_PERIOD' || upper === 'DRAFT' || upper === 'NONE') {
    return { badge: 'border-warning bg-warning-bg text-warning-text', dot: 'bg-warning' };
  }
  return { badge: 'border-success bg-success-bg text-success-text', dot: 'bg-success motion-safe:animate-pulse' };
}

function formatSubscriptionAmount(minorStr: string | null | undefined, currency: string, locale: string): string {
  if (!minorStr || !/^\d+$/.test(minorStr)) return '—';
  const normalizedCurrency = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
  const localeCode = locale === 'hi' ? 'hi-IN' : 'en-IN';
  try {
    const currencyDigits =
      new Intl.NumberFormat(localeCode, {
        style: 'currency',
        currency: normalizedCurrency,
      }).resolvedOptions().maximumFractionDigits ?? 2;
    const divisor = 10 ** currencyDigits;
    const amount = Number(minorStr) / divisor;
    return new Intl.NumberFormat(localeCode, {
      style: 'currency',
      currency: normalizedCurrency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : currencyDigits,
    }).format(amount);
  } catch {
    return '—';
  }
}

export function AdminSettingsProfileSubscriptionPanel() {
  const locale = useLocale();
  const t = useTranslations('ADMIN_PROFILE');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const { branches } = useAdminBranch();
  const profile = useAdminSettingsProfileRecord(true);
  const { subscription, isLoading, isError, reload } = useAdminSettingsProfileSubscription(true);

  const planName =
    subscription?.planName ??
    (profile?.saasPlanId ? `Plan (${String(profile.saasPlanId).slice(0, 8)})` : 'Library Subscription');
  const provider = subscription?.provider ?? tOr('SUB_PROVIDER_MANAGED', 'Managed Subscription');
  const licenseKey = displayValue(subscription?.licenseKey ?? profile?.licenseKey);
  const status = displayValue(subscription?.status ?? profile?.saasSubscriptionStatus ?? '—');
  const statusStyles = getStatusBadgeClasses(status, subscription?.subscriptionExpired);
  const billingCycle = displayValue(subscription?.billingCycle ?? 'MONTHLY');
  const priceFormatted = formatSubscriptionAmount(
    subscription?.recurringAmountMinor,
    subscription?.currency ?? String(profile?.currencyCode ?? 'INR'),
    locale,
  );
  const parsedExpiry = subscription?.expiresAt ? new Date(subscription.expiresAt) : null;
  const expiryDate = parsedExpiry && !Number.isNaN(parsedExpiry.getTime()) ? format(parsedExpiry, 'dd MMM yyyy') : '—';
  const daysRemaining = subscription?.daysRemaining ?? 0;
  const supportLevel = subscription?.supportLevel ?? 'STANDARD';
  const features = subscription?.features ?? [];

  const unlimitedDefault = { used: 0, total: 0, limit: null, isUnlimited: true, isExceeded: false, overBy: 0 };
  const quotas = subscription?.quotas ?? { branches: { used: branches.length, total: Math.max(branches.length, 1), limit: Math.max(branches.length, 1), isUnlimited: false, isExceeded: false, overBy: 0 }, members: unlimitedDefault, seats: unlimitedDefault, lockers: unlimitedDefault, messages: unlimitedDefault, staff: unlimitedDefault };
  const membersQuota = quotas.members ?? unlimitedDefault;
  const lockersQuota = quotas.lockers ?? unlimitedDefault;

  const handleDownloadStatement = () => {
    const csvLines = [
      'Field,Value',
      `Plan,${escapeAdminProfileCsvCell(planName)}`,
      `Provider,${escapeAdminProfileCsvCell(provider)}`,
      `License Key,${escapeAdminProfileCsvCell(licenseKey)}`,
      `Status,${escapeAdminProfileCsvCell(status)}`,
      `Billing Cycle,${escapeAdminProfileCsvCell(billingCycle)}`,
      `Fee,${escapeAdminProfileCsvCell(priceFormatted)}`,
      `Expires At,${escapeAdminProfileCsvCell(expiryDate)}`,
      `Branches Used,${escapeAdminProfileCsvCell(formatAdminSubscriptionQuotaCsvValue(quotas.branches))}`,
      `Members Used,${escapeAdminProfileCsvCell(formatAdminSubscriptionQuotaCsvValue(membersQuota))}`,
      `Physical Seats,${escapeAdminProfileCsvCell(formatAdminSubscriptionQuotaCsvValue(quotas.seats))}`,
      `Physical Lockers,${escapeAdminProfileCsvCell(formatAdminSubscriptionQuotaCsvValue(lockersQuota))}`,
      `Staff Accounts,${escapeAdminProfileCsvCell(formatAdminSubscriptionQuotaCsvValue(quotas.staff))}`,
      `Messages Sent,${escapeAdminProfileCsvCell(formatAdminSubscriptionQuotaCsvValue(quotas.messages))}`,
    ];
    if (typeof window !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blob = new Blob([`\uFEFF${csvLines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'subscription-license-statement.csv';
      anchor.click();
      URL.revokeObjectURL(url);
    }
    toast.success(tOr('SUB_STATEMENT_DOWNLOADED', 'Subscription statement downloaded.'), { id: 'admin-profile-download-invoice' });
  };

  return (
    <div className="space-y-6" data-testid="admin-superadmin-plan-section">
      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{t('ERROR_LOAD_SUBSCRIPTION')}</span>
          <button
            type="button"
            onClick={() => { void reload(); }}
            className="min-h-11 cursor-pointer rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text"
          >
            {t('ROUTE_TRY_AGAIN')}
          </button>
        </div>
      )}

      <section
        className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8"
        aria-labelledby="superadmin-saas-plan-title"
      >
        <div className="pointer-events-none absolute -end-16 -top-16 h-48 w-48 rounded-full bg-primary-subtle blur-2xl" aria-hidden="true" />

        <div className="relative flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary shadow-card">
              <Crown size={24} strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-primary-text bg-primary-subtle border border-border-focus px-2.5 py-0.5 rounded-full">
                  {tOr('SUB_LICENSE_BADGE', 'SuperAdmin SaaS License')}
                </span>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusStyles.badge}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusStyles.dot}`} />
                  {status}{subscription?.subscriptionExpired ? ` • ${tOr('SUB_EXPIRED_TAG', 'Expired')}` : ''}{subscription?.autoRenewal ? ` • ${tOr('SUB_AUTORENEW_TAG', 'Auto-Renew')}` : ''}
                </span>
              </div>
              <h2 id="superadmin-saas-plan-title" className="text-xl sm:text-2xl font-extrabold text-text-primary">
                {isLoading && !subscription ? tOr('SUB_LOADING', 'Loading Subscription...') : planName}
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary">
                {tOr('SUB_ISSUED_BY', 'Issued by')} <strong className="text-primary-text font-semibold">{provider}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-1 shrink-0 rounded-xl bg-surface-highlight border border-border p-3.5">
            <span className="text-xs text-text-secondary font-medium">{tOr('SUB_FEE_LABEL', 'Subscription Fee')}</span>
            <span className="text-lg sm:text-xl font-extrabold text-text-primary font-mono">{priceFormatted}</span>
            <span className="text-xs font-medium text-warning-text flex items-center gap-1">
              <Clock size={12} aria-hidden="true" /> {tOr('SUB_VALID_TILL', `Valid till ${expiryDate} (${daysRemaining} days left)`, { date: expiryDate, days: daysRemaining })}
            </span>
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-surface-highlight p-3.5 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary-subtle text-primary-text flex items-center justify-center shrink-0">
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary uppercase font-semibold">{tOr('SUB_LICENSE_KEY', 'License Key')}</p>
              <p className="text-xs font-mono font-bold text-text-primary truncate">{licenseKey}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface-highlight p-3.5 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-success-bg text-success-text flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary uppercase font-semibold">{tOr('SUB_SUPPORT_TIER', 'Support Tier')}</p>
              <p className="text-xs font-semibold text-text-primary truncate">{tOr('SUB_SUPPORT_SUFFIX', `${supportLevel} Support`, { level: supportLevel })}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface-highlight p-3.5 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-purple-bg text-purple-text flex items-center justify-center shrink-0">
              <Zap size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary uppercase font-semibold">{tOr('SUB_BILLING_MODE', 'Billing Mode')}</p>
              <p className="text-xs font-semibold text-text-primary truncate">{billingCycle} • {status}</p>
            </div>
          </div>
        </div>

        <div className="relative mt-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-3 flex items-center gap-2">
            <Layers size={14} className="text-primary-text" aria-hidden="true" />
            {tOr('SUB_QUOTAS_TITLE', 'Resource Usage & Quotas')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[
              { label: tOr('SUB_QUOTA_BRANCHES', 'Branch Licenses'), Icon: Building2, q: quotas.branches, noun: 'branch slots', accent: 'text-primary-text' },
              { label: tOr('SUB_QUOTA_MEMBERS', 'Enrolled Members'), Icon: Users, q: membersQuota, noun: 'members', accent: 'text-info-text' },
              { label: tOr('SUB_QUOTA_SEATS', 'Physical Seats'), Icon: Armchair, q: quotas.seats, noun: 'seats', accent: 'text-text-secondary' },
              { label: tOr('SUB_QUOTA_LOCKERS', 'Physical Lockers'), Icon: Lock, q: lockersQuota, noun: 'lockers', accent: 'text-warning-text' },
              { label: tOr('SUB_QUOTA_MESSAGES', 'WhatsApp / SMS API'), Icon: MessageSquare, q: quotas.messages, noun: 'messages', accent: 'text-success-text' },
              { label: tOr('SUB_QUOTA_STAFF', 'Staff & Managers'), Icon: Users, q: quotas.staff, noun: 'account slots', accent: 'text-purple-text' },
              ...(quotas.admins ? [{ label: tOr('SUB_QUOTA_ADMINS', 'Admin Accounts'), Icon: UserCheck, q: quotas.admins, noun: 'admin slots', accent: 'text-primary-text' }] : []),
            ].map(({ label, Icon, q, noun, accent }) => {
              const limitVal = resolveQuotaLimit(q);
              const overBy = resolveQuotaOverBy(q);
              const exceeded = Boolean(q.isExceeded || overBy > 0);
              const fmt = formatAdminSubscriptionQuotaDisplay(q);
              const pct = limitVal !== null && limitVal > 0 ? Math.min(100, Math.max(0, Math.round((q.used / limitVal) * 100))) : 0;
              return (
                <div key={label} className={`rounded-xl border p-4 flex flex-col justify-between ${exceeded ? 'border-danger bg-danger-bg' : 'border-border bg-surface-highlight'}`}>
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-2">
                      <span className="text-text-secondary font-medium flex items-center gap-1.5 min-w-0 truncate">
                        <Icon size={13} className={accent} aria-hidden="true" /> {label}
                      </span>
                      <span className={`font-bold font-mono shrink-0 ${exceeded ? 'text-danger-text' : 'text-text-primary'}`}>{fmt}</span>
                    </div>
                    <div className="h-2 w-full bg-border rounded-full overflow-hidden">
                      <div className={`h-full rounded-full admin-dynamic-width-${pct} ${exceeded ? 'bg-danger' : 'bg-primary'}`} />
                    </div>
                  </div>
                  <p className={`text-xs mt-2 ${exceeded ? 'font-semibold text-danger-text' : 'text-text-secondary'}`}>
                    {formatAdminSubscriptionQuotaNote(q.used, limitVal ?? 0, noun, limitVal === null, overBy)}
                  </p>
                </div>
              );
            })}
            {quotas.storageBytes && (
              <div className="rounded-xl border border-border bg-surface-highlight p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 text-xs mb-2">
                  <span className="text-text-secondary font-medium flex items-center gap-1.5 min-w-0 truncate"><HardDrive size={13} className="text-info-text" aria-hidden="true" /> {tOr('SUB_QUOTA_STORAGE', 'Storage')}</span>
                  <span className="font-bold font-mono shrink-0 text-text-primary">{formatStorageQuotaDisplay(quotas.storageBytes, tOr('SUB_STORAGE_NOT_TRACKED', 'Not tracked'))}</span>
                </div>
                <p className="text-xs text-text-secondary">{quotas.storageBytes.isTracked ? `${formatStorageQuotaDisplay(quotas.storageBytes)}` : tOr('SUB_STORAGE_NOT_TRACKED_NOTE', 'Storage usage is not yet tracked centrally.')}</p>
              </div>
            )}
          </div>
        </div>

        <div className="relative mt-6 pt-5 border-t border-border">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-3 flex items-center gap-2">
            <CheckCircle2 size={14} className="text-warning-text" aria-hidden="true" />
            {tOr('SUB_CAPABILITIES_TITLE', 'Included Platform Capabilities')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {features.map((feat) => (
              <div key={feat} className="flex items-center gap-2 text-xs text-text-secondary bg-surface-highlight border border-border rounded-lg px-3 py-2">
                <CheckCircle2 size={14} className="text-success-text shrink-0" aria-hidden="true" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mt-6 pt-5 border-t border-border flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-text-secondary">
            {tOr('SUB_FOOTER_NOTE', 'Manage multi-branch scaling and license renewals via SuperAdmin Support.')}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadStatement}
              className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary bg-card hover:bg-surface-hover border border-border rounded-xl motion-safe:transition-colors cursor-pointer shadow-card"
            >
              <FileText size={14} aria-hidden="true" />
              <span>{tOr('SUB_DOWNLOAD_STATEMENT', 'Download Statement')}</span>
            </button>
            <Link
              href={ADMIN_SETTINGS_PROFILE_ROUTES.SUBSCRIPTION_SUPPORT}
              className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 text-xs font-bold text-on-primary bg-primary hover:bg-primary-hover rounded-xl shadow-card motion-safe:transition-colors"
            >
              <Crown size={14} aria-hidden="true" />
              <span>{tOr('SUB_CONTACT_UPGRADE', 'Contact SuperAdmin to Upgrade')}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
