'use client';
// RESPONSIBILITY: Render executive multi-branch operational pulse cards covering complaints, pending dues, expiring memberships, and locker occupancy.
import {
  ADMIN_DASHBOARD_DEFAULT_CURRENCY,
  ADMIN_DASHBOARD_PULSE_SKELETON_KEYS,
  ADMIN_OPERATIONS_PULSE_CARDS,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';
import type {
  AdminDashboardOperationsPulseCard,
  AdminDashboardOperationsPulseProps,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { formatAdminDashboardCurrencyMinor } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import { displayValue } from '@/lib/display_value';
import { ArrowRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';

function parseMinorBigInt(raw?: string): bigint {
  if (!raw || !/^-?\d+$/.test(raw.trim())) return 0n;
  try {
    return BigInt(raw.trim());
  } catch {
    return 0n;
  }
}

const NEUTRAL_BADGE_THEME = 'border-border bg-surface-highlight text-text-secondary';
const SUCCESS_BADGE_THEME = 'border-success bg-success-bg text-success-text';
const WARNING_BADGE_THEME = 'border-warning bg-warning-bg text-warning-text';
const DANGER_BADGE_THEME = 'border-danger bg-danger-bg text-danger-text';

/**
 * Displays real-time operational pulse cards with accurate sync status badge,
 * live data-driven card badges, and CLS-stable loading skeletons.
 */
export function AdminDashboardOperationsPulse({
  remoteOverview,
  isLoading = false,
  syncStatus = 'synced',
}: AdminDashboardOperationsPulseProps) {
  const t = useTranslations('ADMIN_DASHBOARD');
  const locale = useLocale();

  const resolveCardBadge = (card: AdminDashboardOperationsPulseCard): { text: string; theme: string } => {
    if (!remoteOverview) {
      return { text: displayValue(null), theme: NEUTRAL_BADGE_THEME };
    }
    switch (card.id) {
      case 'pulse-complaints': {
        const count = remoteOverview.openComplaints ?? 0;
        return count > 0
          ? { text: t('PULSE_COMPLAINTS_BADGE_OPEN', { count }), theme: DANGER_BADGE_THEME }
          : { text: t('PULSE_COMPLAINTS_BADGE_CLEAR'), theme: SUCCESS_BADGE_THEME };
      }
      case 'pulse-settlement': {
        const hasDues = parseMinorBigInt(remoteOverview.pendingDuesMinor) > 0n;
        return hasDues
          ? { text: t('PULSE_SETTLEMENT_BADGE_DUE'), theme: WARNING_BADGE_THEME }
          : { text: t('PULSE_SETTLEMENT_BADGE_SETTLED'), theme: SUCCESS_BADGE_THEME };
      }
      case 'pulse-renewals': {
        const count = remoteOverview.expiringMembers ?? 0;
        return count > 0
          ? { text: t('PULSE_RENEWALS_BADGE_COUNT', { count }), theme: card.badgeTheme }
          : { text: t('PULSE_RENEWALS_BADGE_CLEAR'), theme: SUCCESS_BADGE_THEME };
      }
      case 'pulse-facility': {
        const total = remoteOverview.totalLockers ?? 0;
        if (total <= 0) {
          return { text: t('PULSE_FACILITY_BADGE_NONE'), theme: NEUTRAL_BADGE_THEME };
        }
        const occupied = remoteOverview.occupiedLockers ?? 0;
        const percent = Math.round((occupied / total) * 100);
        if (occupied >= total) {
          return { text: t('PULSE_FACILITY_BADGE_FULL', { percent }), theme: DANGER_BADGE_THEME };
        }
        return {
          text: t('PULSE_FACILITY_BADGE_USED', { percent }),
          theme: percent >= 90 ? WARNING_BADGE_THEME : SUCCESS_BADGE_THEME,
        };
      }
    }
  };

  const resolveCardValue = (card: AdminDashboardOperationsPulseCard): string => {
    if (!remoteOverview) return displayValue(null);
    if (card.id === 'pulse-complaints') return displayValue(remoteOverview.openComplaints ?? 0);
    if (card.id === 'pulse-settlement') {
      return formatAdminDashboardCurrencyMinor(
        remoteOverview.pendingDuesMinor,
        locale,
        remoteOverview.currency ?? ADMIN_DASHBOARD_DEFAULT_CURRENCY,
      );
    }
    if (card.id === 'pulse-renewals') return displayValue(remoteOverview.expiringMembers ?? 0);
    if (card.id === 'pulse-facility') {
      return `${remoteOverview.occupiedLockers ?? 0}/${remoteOverview.totalLockers ?? 0}`;
    }
    return t(card.valueKey);
  };

  const statusBadgeText =
    syncStatus === 'loading' || syncStatus === 'syncing'
      ? t('PULSE_UPDATED_SYNCING')
      : syncStatus === 'error'
        ? t('PULSE_UPDATED_ERROR')
        : t('PULSE_UPDATED_SYNCED');

  const statusDotClass =
    syncStatus === 'error'
      ? 'bg-danger'
      : syncStatus === 'loading' || syncStatus === 'syncing'
        ? 'bg-warning motion-safe:animate-pulse'
        : 'bg-success motion-safe:animate-pulse';

  const statusBadgeClass =
    syncStatus === 'error'
      ? 'border-danger bg-danger-bg text-danger-text'
      : syncStatus === 'loading' || syncStatus === 'syncing'
        ? 'border-warning bg-warning-bg text-warning-text'
        : 'border-border bg-card text-text-secondary';

  return (
    <section aria-labelledby="operations-pulse-heading" className="space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <h2
            id="operations-pulse-heading"
            className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2"
          >
            <span className={`flex h-2 w-2 shrink-0 rounded-full ${statusDotClass}`} aria-hidden="true" />
            <span className="break-words">{t('PULSE_HEADING')}</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5 break-words">{t('PULSE_SUBTITLE')}</p>
        </div>
        <span
          className={`text-xs font-semibold px-2.5 py-1 rounded-lg border self-start sm:self-auto shrink-0 ${statusBadgeClass}`}
        >
          {statusBadgeText}
        </span>
      </div>

      {isLoading ? (
        <div
          aria-busy="true"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          <span className="sr-only">{t('LOADING_PULSE_LABEL')}</span>
          {ADMIN_DASHBOARD_PULSE_SKELETON_KEYS.map((key) => (
            <div
              key={key}
              aria-hidden="true"
              className="min-h-44 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="h-10 w-10 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
                <div className="h-6 w-20 rounded-full bg-skeleton-base motion-safe:animate-pulse" />
              </div>
              <div className="h-3 w-1/2 rounded bg-skeleton-base motion-safe:animate-pulse" />
              <div className="h-5 w-3/4 rounded bg-skeleton-base motion-safe:animate-pulse" />
              <div className="h-7 w-1/3 rounded bg-skeleton-base motion-safe:animate-pulse" />
              <div className="h-3 w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {ADMIN_OPERATIONS_PULSE_CARDS.map((card) => {
            const Icon = card.icon;
            const badge = resolveCardBadge(card);
            return (
              <div
                key={card.id}
                className={`min-h-44 min-w-0 rounded-2xl border p-4 sm:p-5 shadow-card motion-safe:transition-colors motion-safe:duration-base flex flex-col justify-between gap-4 ${card.borderTheme}`}
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className={`p-2.5 rounded-xl border shrink-0 ${card.iconBoxTheme}`}>
                      <Icon size={18} strokeWidth={2} aria-hidden="true" />
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border tracking-wide tabular-nums break-words ${badge.theme}`}
                    >
                      {badge.text}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <span className="text-xs font-bold uppercase tracking-wider text-text-secondary break-words">
                      {t(card.categoryKey)}
                    </span>
                    <h3 className="text-sm font-bold text-text-primary break-words line-clamp-2 mt-0.5">
                      {t(card.titleKey)}
                    </h3>
                    <div className="text-lg sm:text-xl font-black text-text-primary tracking-tight mt-1 tabular-nums">
                      {resolveCardValue(card)}
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed mt-1.5 break-words line-clamp-2">
                      {t(card.detailKey)}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <Link
                    href={card.actionHref}
                    className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-primary-text hover:underline motion-safe:transition-colors group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                  >
                    <span className="break-words">{t(card.actionTextKey)}</span>
                    <ArrowRight
                      size={18}
                      strokeWidth={2}
                      className="shrink-0 motion-safe:transition-transform motion-safe:duration-fast motion-safe:group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default AdminDashboardOperationsPulse;
