// RESPONSIBILITY: Render localized SaaS pricing tier cards with storage, backup policy, active subscriber counts, and safe Archive/Activate controls.
// FLOW: PageClient -> SuperadminPlansPricingCatalogTierCards -> onOpenEdit / onToggleActive callbacks.
'use client';

import { Archive, Building2, Check, Database, Edit3, HardDrive, MessageSquare, Package, RotateCcw, Shield, Users, X } from 'lucide-react';
import type { SuperadminSubscriptionPlan } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';
import { displayValue } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogDisplayValue';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogFormatters';

type TranslateFn = (key: string, values?: Record<string, string | number>) => string;

interface SuperadminPlansPricingCatalogTierCardsProps {
  plans: SuperadminSubscriptionPlan[];
  subscriberCounts?: Readonly<Record<string, number>>;
  selectedCycle: 'monthly' | 'half_yearly' | 'annual';
  onOpenEdit: (plan: SuperadminSubscriptionPlan) => void;
  onToggleActive?: (plan: SuperadminSubscriptionPlan, subscriberCount: number) => void;
  locale: string;
  t: TranslateFn;
}

export default function SuperadminPlansPricingCatalogTierCards({
  plans,
  subscriberCounts,
  selectedCycle,
  onOpenEdit,
  onToggleActive,
  locale,
  t,
}: SuperadminPlansPricingCatalogTierCardsProps) {
  if (plans.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-text-secondary">
        {t('COPY.PLANS_EMPTY_FILTERED')}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 2xl:grid-cols-4">
      {plans.map((p) => {
        const isPop = p.isPopular;
        const isActive = p.active !== false;
        const subCount = subscriberCounts?.[p.id] ?? 0;
        const displayPrice =
          selectedCycle === 'monthly'
            ? p.price
            : selectedCycle === 'half_yearly'
              ? p.priceHalfYearly
              : p.priceAnnual;

        const cycleUnit =
          selectedCycle === 'monthly'
            ? t('COPY.MO')
            : selectedCycle === 'half_yearly'
              ? t('COPY.PLANS_UNIT_HALF_YEARLY')
              : t('COPY.PLANS_UNIT_ANNUAL');

        const effectiveMonthly =
          selectedCycle === 'half_yearly' && typeof p.priceHalfYearly === 'number'
            ? t('COPY.PLANS_EFFECTIVE_MONTHLY', {
                amount: formatSuperadminSubscriptionsMajorPreviewCurrency(Math.round(p.priceHalfYearly / 6), 'INR', locale),
              })
            : selectedCycle === 'annual' && typeof p.priceAnnual === 'number'
              ? t('COPY.PLANS_EFFECTIVE_MONTHLY', {
                  amount: formatSuperadminSubscriptionsMajorPreviewCurrency(Math.round(p.priceAnnual / 12), 'INR', locale),
                })
              : null;

        const numberFmt = new Intl.NumberFormat(locale);
        const adminStaffText =
          p.adminUsers !== undefined || p.staffUsers !== undefined
            ? t('COPY.PLANS_ADMIN_STAFF_VALUE', {
                admins: String(displayValue(p.adminUsers)),
                staff: String(displayValue(p.staffUsers)),
              })
            : String(displayValue(null));
        const messagingText =
          p.smsCredits !== undefined || p.whatsappCredits !== undefined
            ? t('COPY.PLANS_CREDITS_VALUE', {
                sms: String(displayValue(p.smsCredits)),
                wa: String(displayValue(p.whatsappCredits)),
              })
            : String(displayValue(null));

        return (
          <div
            key={p.id}
            className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:hover:scale-[1.01] ${
              isPop ? 'border-border-focus ring-1 ring-focus-ring' : 'border-border'
            } ${!isActive ? 'opacity-80' : ''}`}
          >
            {isPop && (
              <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-on-primary shadow-xs">
                <Check size={11} aria-hidden="true" />
                {t('COPY.MOST_POPULAR')}
              </span>
            )}

            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
                  <Package className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-text-primary break-words">{p.name}</h3>
                    {!isActive && (
                      <span className="rounded bg-danger-bg px-1.5 py-0.5 text-xs font-semibold text-danger-text border border-border">
                        {t('COPY.PLANS_BADGE_INACTIVE')}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
                      {displayValue(p.tierType ?? null)}
                    </span>
                    <span className="text-xs text-text-secondary">
                      · {subCount === 1
                        ? t('COPY.PLANS_ACTIVE_SUBS_COUNT', { count: 1 }).replace(/subscribers\b/, 'subscriber')
                        : t('COPY.PLANS_ACTIVE_SUBS_COUNT', { count: subCount })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="my-4 flex flex-col border-b border-border pb-4">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-3xl font-black text-text-primary">
                    {typeof displayPrice === 'number'
                      ? formatSuperadminSubscriptionsMajorPreviewCurrency(displayPrice, 'INR', locale)
                      : displayValue(null)}
                  </span>
                  <span className="text-xs font-semibold text-primary-text">{cycleUnit}</span>
                </div>
                {effectiveMonthly && (
                  <span className="text-xs text-success-text font-medium mt-0.5">{effectiveMonthly}</span>
                )}
                {p.freeTrial && (
                  <span className="text-xs text-warning-text font-medium mt-1">
                    {t('COPY.PLANS_FREE_TRIAL_DAYS', { days: String(displayValue(p.trialDays ?? null)) })}
                  </span>
                )}
              </div>

              {/* Core Limits Specification */}
              <div className="space-y-2.5 mb-4 text-xs">
                <div className="flex items-center justify-between gap-2 text-text-secondary">
                  <span className="flex items-center gap-1.5 text-text-secondary">
                    <Building2 className="h-3.5 w-3.5 text-primary-text shrink-0" aria-hidden="true" />
                    <span>{t('COPY.PLANS_CARD_MAX_BRANCHES')}</span>
                  </span>
                  <span className="font-bold text-text-primary bg-primary-subtle px-2 py-0.5 rounded border border-border">
                    {p.branches === 1
                      ? t('COPY.PLANS_BRANCH_SINGULAR', { count: p.branches })
                      : t('COPY.PLANS_BRANCH_PLURAL', { count: p.branches })}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-text-secondary">
                  <span className="flex items-center gap-1.5 text-text-secondary">
                    <Users className="h-3.5 w-3.5 text-info-text shrink-0" aria-hidden="true" />
                    <span>{t('COPY.PLANS_CARD_MAX_MEMBERS')}</span>
                  </span>
                  <span className="font-semibold text-text-primary">{numberFmt.format(p.members)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-text-secondary">
                  <span className="flex items-center gap-1.5 text-text-secondary">
                    <Shield className="h-3.5 w-3.5 text-purple-text shrink-0" aria-hidden="true" />
                    <span>{t('COPY.PLANS_CARD_ADMIN_STAFF')}</span>
                  </span>
                  <span className="font-semibold text-text-primary">{adminStaffText}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-text-secondary">
                  <span className="flex items-center gap-1.5 text-text-secondary">
                    <MessageSquare className="h-3.5 w-3.5 text-warning-text shrink-0" aria-hidden="true" />
                    <span>{t('COPY.PLANS_CARD_MESSAGING')}</span>
                  </span>
                  <span className="font-semibold text-text-primary">{messagingText}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-text-secondary">
                  <span className="text-text-secondary">{t('COPY.PLANS_CARD_SEATS_LOCKERS')}</span>
                  <span className="font-semibold text-text-primary">
                    {p.seatLimit !== undefined ? numberFmt.format(p.seatLimit) : t('COPY.PLANS_UNLIMITED')}
                    {' / '}
                    {p.lockerLimit !== undefined ? numberFmt.format(p.lockerLimit) : t('COPY.PLANS_UNLIMITED')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-text-secondary">
                  <span className="flex items-center gap-1.5 text-text-secondary">
                    <HardDrive className="h-3.5 w-3.5 text-info-text shrink-0" aria-hidden="true" />
                    <span>{t('COPY.PLANS_CARD_STORAGE')}</span>
                  </span>
                  <span className="font-semibold text-text-primary">{displayValue(p.storage ?? null)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-text-secondary">
                  <span className="flex items-center gap-1.5 text-text-secondary">
                    <Database className="h-3.5 w-3.5 text-success-text shrink-0" aria-hidden="true" />
                    <span>{t('COPY.PLANS_CARD_BACKUP')}</span>
                  </span>
                  <span className="font-semibold text-text-primary">{displayValue(p.backupPolicy ?? null)}</span>
                </div>
              </div>

              {/* Entitlement Badges */}
              <div className="mb-4 pt-3 border-t border-border flex flex-wrap gap-1.5">
                <span className={`text-xs px-2 py-0.5 rounded-md font-medium border border-border inline-flex items-center gap-1 ${p.apiAccess ? 'bg-success-bg text-success-text' : 'bg-surface text-text-secondary'}`}>
                  {p.apiAccess ? <Check size={10} aria-hidden="true" /> : <X size={10} aria-hidden="true" />}
                  {t('COPY.PLANS_BADGE_API_ACCESS')}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-md font-medium border border-border inline-flex items-center gap-1 ${p.exportAccess ? 'bg-success-bg text-success-text' : 'bg-surface text-text-secondary'}`}>
                  {p.exportAccess ? <Check size={10} aria-hidden="true" /> : <X size={10} aria-hidden="true" />}
                  {t('COPY.PLANS_BADGE_DATA_EXPORT')}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-md font-medium border border-border inline-flex items-center gap-1 ${p.advancedReports ? 'bg-primary-subtle text-primary-text' : 'bg-surface text-text-secondary'}`}>
                  {p.advancedReports ? <Check size={10} aria-hidden="true" /> : <X size={10} aria-hidden="true" />}
                  {t('COPY.PLANS_BADGE_ADV_REPORTS')}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-purple-bg text-purple-text border border-border">
                  {t('COPY.PLANS_BADGE_SUPPORT', { level: String(displayValue(p.supportLevel ?? null)) })}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex-1 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-primary-subtle px-3 py-2.5 text-xs font-semibold text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer whitespace-nowrap"
                onClick={() => onOpenEdit(p)}
                data-testid={`superadmin-subscriptions-subscriptions-overview-edit-limits-pricing-4-${String(p.id)}`}
              >
                <Edit3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t('COPY.EDIT_LIMITS_PRICING')}</span>
              </button>
              {onToggleActive && (
                <button
                  type="button"
                  aria-label={isActive ? t('COPY.PLANS_ARCHIVE_ARIA', { name: p.name }) : t('COPY.PLANS_ACTIVATE_ARIA', { name: p.name })}
                  title={isActive ? t('COPY.PLANS_ARCHIVE_BTN') : t('COPY.PLANS_ACTIVATE_BTN')}
                  onClick={() => onToggleActive(p, subCount)}
                  data-testid={`superadmin_plans_pricing_catalog-toggle-active-${String(p.id)}`}
                  className={`min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                    isActive
                      ? 'border-danger bg-danger-bg text-danger-text hover:bg-surface-hover'
                      : 'border-success bg-success-bg text-success-text hover:bg-surface-hover'
                  }`}
                >
                  {isActive ? <Archive className="h-4 w-4" aria-hidden="true" /> : <RotateCcw className="h-4 w-4" aria-hidden="true" />}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
