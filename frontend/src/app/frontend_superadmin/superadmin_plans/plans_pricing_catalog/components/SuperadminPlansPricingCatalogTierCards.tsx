'use client';

import { Package, Building2, Users, Edit3, Shield, MessageSquare, Check } from 'lucide-react';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogFormatters';
import type { SuperadminSubscriptionPlan } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

interface SuperadminPlansPricingCatalogTierCardsProps {
  plans: SuperadminSubscriptionPlan[];
  selectedCycle: 'monthly' | 'half_yearly' | 'annual';
  onOpenEdit: (plan: SuperadminSubscriptionPlan) => void;
  locale: string;
  t: (key: string) => string;
}

export default function SuperadminPlansPricingCatalogTierCards({
  plans,
  selectedCycle,
  onOpenEdit,
  locale,
  t,
}: SuperadminPlansPricingCatalogTierCardsProps) {
  if (plans.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-text-secondary">
        No SaaS pricing plans match the current catalog filter. Create a plan or clear filters to view tiers.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {plans.map((p) => {
        const isPop = p.isPopular;
        const monthlyPrice = p.price;
        const halfYearlyPrice = p.priceHalfYearly ?? Math.round(p.price * 6 * 0.9);
        const annualPrice = p.priceAnnual ?? Math.round(p.price * 10);

        const displayPrice = selectedCycle === 'monthly'
          ? monthlyPrice
          : selectedCycle === 'half_yearly'
            ? halfYearlyPrice
            : annualPrice;

        const cycleUnit = selectedCycle === 'monthly'
          ? `/${t('COPY.MO')}`
          : selectedCycle === 'half_yearly'
            ? '/6 mo'
            : '/yr';

        const effectiveMonthly = selectedCycle === 'half_yearly'
          ? `(₹${Math.round(halfYearlyPrice / 6).toLocaleString()}/mo)`
          : selectedCycle === 'annual'
            ? `(₹${Math.round(annualPrice / 12).toLocaleString()}/mo)`
            : null;

        return (
          <div
            key={p.id}
            className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all hover:scale-[1.01] ${
              isPop
                ? 'border-border-focus ring-1 ring-focus-ring'
                : 'border-border'
            }`}
          >
            {isPop && (
              <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-on-primary shadow-xs">
                <Check size={11} />
                {t('COPY.MOST_POPULAR')}
              </span>
            )}

            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
                  <Package className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-text-primary">{p.name}</h3>
                    {p.active === false && (
                      <span className="rounded bg-danger-bg px-1.5 py-0.5 text-xs font-semibold text-danger-text border border-border">
                        Inactive
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
                    {p.tierType ?? (p.branches === 1 ? 'Starter Tier' : p.branches <= 3 ? 'Pro Tier' : 'Enterprise Tier')}
                  </span>
                </div>
              </div>

              <div className="my-4 flex flex-col border-b border-border pb-4">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-3xl font-black text-text-primary">
                    {formatSuperadminSubscriptionsMajorPreviewCurrency(displayPrice, 'INR', locale)}
                  </span>
                  <span className="text-xs font-semibold text-primary-text">{cycleUnit}</span>
                </div>
                {effectiveMonthly && (
                  <span className="text-xs text-success-text font-medium mt-0.5">
                    Effective {effectiveMonthly}
                  </span>
                )}
                {p.freeTrial && (
                  <span className="text-xs text-warning-text font-medium mt-1">
                    ✓ {p.trialDays ?? 14}-Day Free Trial Included
                  </span>
                )}
              </div>

              {/* Core Limits Specification */}
              <div className="space-y-2.5 mb-4 text-xs">
                <div className="flex items-center justify-between text-text-secondary">
                  <span className="flex items-center gap-1.5 text-text-secondary">
                    <Building2 className="h-3.5 w-3.5 text-primary-text" />
                    <span>Max Branches:</span>
                  </span>
                  <span className="font-bold text-text-primary bg-primary-subtle px-2 py-0.5 rounded border border-border">
                    {p.branches} {p.branches === 1 ? 'Branch' : 'Branches'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-text-secondary">
                  <span className="flex items-center gap-1.5 text-text-secondary">
                    <Users className="h-3.5 w-3.5 text-info-text" />
                    <span>Max Members:</span>
                  </span>
                  <span className="font-semibold text-text-primary">{p.members.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-text-secondary">
                  <span className="flex items-center gap-1.5 text-text-secondary">
                    <Shield className="h-3.5 w-3.5 text-purple-text" />
                    <span>Admin / Staff:</span>
                  </span>
                  <span className="font-semibold text-text-primary">{p.adminUsers ?? 1} Admin · {p.staffUsers ?? 3} Staff</span>
                </div>
                <div className="flex items-center justify-between text-text-secondary">
                  <span className="flex items-center gap-1.5 text-text-secondary">
                    <MessageSquare className="h-3.5 w-3.5 text-warning-text" />
                    <span>SMS / WhatsApp:</span>
                  </span>
                  <span className="font-semibold text-text-primary">{p.smsCredits ?? 500} / {p.whatsappCredits ?? 200} mo</span>
                </div>
              </div>

              {/* Entitlement Badges */}
              <div className="mb-4 pt-3 border-t border-border flex flex-wrap gap-1.5">
                <span className={`text-xs px-2 py-0.5 rounded-md font-medium border border-border flex items-center gap-1 ${p.apiAccess ? 'bg-success-bg text-success-text' : 'bg-surface text-text-secondary'}`}>
                  {p.apiAccess ? <Check size={10} /> : '✕'} API Access
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-md font-medium border border-border flex items-center gap-1 ${p.exportAccess !== false ? 'bg-success-bg text-success-text' : 'bg-surface text-text-secondary'}`}>
                  <Check size={10} /> Data Export
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-md font-medium border border-border flex items-center gap-1 ${p.advancedReports ? 'bg-primary-subtle text-primary-text' : 'bg-surface text-text-secondary'}`}>
                  {p.advancedReports ? <Check size={10} /> : '✕'} Adv. Reports
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-purple-bg text-purple-text border border-border">
                  {p.supportLevel ?? 'Standard'} Support
                </span>
              </div>
            </div>

            <button
              type="button"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-primary-subtle py-2.5 text-xs font-semibold text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all cursor-pointer active:scale-95"
              onClick={() => onOpenEdit(p)}
              data-testid={`superadmin-subscriptions-subscriptions-overview-edit-limits-pricing-4-${String(p.id)}`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>{t('COPY.EDIT_LIMITS_PRICING')}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
