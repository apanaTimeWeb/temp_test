'use client';

import { ApiResponseError } from '@/lib/apiSchema';
import {
  useAdminPricingRules,
  useAdminPricingRulesMutation,
} from '@/app/frontend_admin/admin_members/members_plans/hooks/useAdminMembersPlansMain';
import {
  formatAdminMembersPlansInr,
  getAdminMembersPlansCurrencySymbol,
} from '@/app/frontend_admin/admin_members/members_plans/utils/formatAdminMembersPlansInr';
import type { LibraryPricingConfig } from '@/app/frontend_admin/admin_members/members_plans/types/AdminMembersPlansComponentTypes';
import { getLibraryPricingConfig } from '@/app/frontend_admin/admin_members/members_plans/utils/AdminMembersPlansPricingEngine';
import { Armchair, Layers, Loader2, Lock, Percent } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from '@/lib/toast';

export function AdminMembersPlansPricingRuleSettings() {
  const t = useTranslations('ADMIN_PLANS');
  const locale = useLocale();
  const currencySymbol = getAdminMembersPlansCurrencySymbol(locale);
  const pricingQuery = useAdminPricingRules(true);
  const saveMutation = useAdminPricingRulesMutation();
  const [localFallback, setLocalFallback] = useState<LibraryPricingConfig>(() => getLibraryPricingConfig());
  const config = pricingQuery.data ?? localFallback;
  const [isEditing, setIsEditing] = useState(false);
  const [draftConfig, setDraftConfig] = useState<LibraryPricingConfig>(config);

  useEffect(() => {
    if (!isEditing) {
      setDraftConfig(config);
    }
  }, [config, isEditing]);

  useEffect(() => {
    const handleUpdate = () => {
      const current = getLibraryPricingConfig();
      setLocalFallback(current);
      if (!isEditing) setDraftConfig(current);
    };
    window.addEventListener('library_pricing_updated', handleUpdate);
    return () => window.removeEventListener('library_pricing_updated', handleUpdate);
  }, [isEditing]);

  const handleSave = () => {
    saveMutation.mutate(draftConfig, {
      onSuccess: (saved) => {
        setLocalFallback(saved);
        setDraftConfig(saved);
        setIsEditing(false);
        toast.success('Pricing rules saved successfully.', { id: 'admin-plans-pricing-rules-saved' });
      },
      onError: (err) => {
        toast.error(err instanceof ApiResponseError ? err.message : 'Failed to save pricing rules.', {
          id: 'admin-plans-pricing-rules-error',
        });
      },
    });
  };

  const handleCancel = () => {
    setDraftConfig(config);
    setIsEditing(false);
  };

  return (
    <div className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-card">
      {pricingQuery.isError && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger bg-danger-bg px-4 py-2.5 text-xs text-danger-text">
          <span>Failed to load pricing rules from database. Showing default reference values.</span>
          <button type="button" onClick={() => void pricingQuery.refetch()} className="rounded-lg border border-danger bg-card px-3 py-1 font-semibold hover:bg-surface-hover">
            Retry
          </button>
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-subtle text-primary-text">
              <Percent size={16} aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-text-primary tracking-tight">
              Shift Multiplier & Tenure Discount Engine
            </h2>
            <span className="rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
              Auto-Applied in New Admission
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-1">
            Manager New Admission auto-calculates plan rates based on these shift rules, tenure tiers, and add-on surcharges.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={handleSave}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover shadow-card disabled:opacity-50 motion-safe:transition-colors"
              >
                {saveMutation.isPending && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
                <span>{saveMutation.isPending ? 'Saving...' : 'Save Pricing Rules'}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex min-h-11 items-center rounded-xl border border-border-focus bg-primary-subtle px-3.5 py-2 text-xs font-semibold text-primary-text hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-opacity shadow-card"
            >
              Configure Rates & Discounts
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {draftConfig.durationTiers.map((tier, idx) => (
          <div key={tier.id} className="rounded-xl border border-border bg-surface-highlight p-3.5 hover:border-border-focus motion-safe:transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text-primary">{tier.name}</span>
              <span className="text-xs font-semibold text-primary-text font-mono">
                {tier.months} {tier.months === 1 ? 'Month' : 'Months'}
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-xs text-text-secondary flex items-center gap-1">
                <Percent size={12} className="text-text-secondary" aria-hidden="true" /> Discount Rate
              </span>
              {isEditing ? (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="90"
                    value={tier.discountPercent}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(90, Number(e.target.value) || 0));
                      const nextTiers = [...draftConfig.durationTiers];
                      const targetTier = nextTiers[idx];
                      if (targetTier) {
                        nextTiers[idx] = { ...targetTier, discountPercent: val };
                        setDraftConfig({ ...draftConfig, durationTiers: nextTiers });
                      }
                    }}
                    className="w-16 rounded-lg border border-border bg-input px-2 py-0.5 text-right text-xs font-bold text-text-primary focus:outline-none focus:border-border-focus"
                  />
                  <span className="text-xs text-text-secondary">%</span>
                </div>
              ) : (
                <span
                  className={`rounded-lg px-2 py-0.5 text-xs font-bold border ${
                    tier.discountPercent > 0
                      ? 'border-success bg-success-bg text-success-text'
                      : 'border-border bg-card text-text-secondary'
                  }`}
                >
                  {tier.discountPercent > 0 ? `${tier.discountPercent}% Off` : 'Standard Rate'}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-border pt-4">
        <div className="flex items-center justify-between rounded-xl border border-border bg-surface-highlight p-3.5 hover:border-border-focus motion-safe:transition-colors">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-info-bg text-info-text border border-info">
              <Lock size={16} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-text-primary">Locker Monthly Fee</p>
              <p className="text-xs text-text-secondary">Added to monthly shift rate</p>
            </div>
          </div>
          {isEditing ? (
            <div className="flex items-center gap-1">
              <span className="text-xs text-text-secondary">{currencySymbol}</span>
              <input
                type="number"
                min="0"
                step="50"
                value={draftConfig.lockerMonthlyFee}
                onChange={(e) => setDraftConfig({ ...draftConfig, lockerMonthlyFee: Math.max(0, Number(e.target.value) || 0) })}
                className="w-20 rounded-lg border border-border bg-input px-2 py-1 text-right text-xs font-bold text-text-primary focus:outline-none focus:border-border-focus"
              />
            </div>
          ) : (
            <span className="text-xs font-bold text-text-primary font-mono">{t('PRICING_PER_MO', { amount: formatAdminMembersPlansInr(config.lockerMonthlyFee, locale) })}</span>
          )}
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border bg-surface-highlight p-3.5 hover:border-border-focus motion-safe:transition-colors">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-bg text-purple-text border border-border">
              <Armchair size={16} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-text-primary">{t('PRICING_RESERVED_DESK')}</p>
              <p className="text-xs text-text-secondary">{t('PRICING_RESERVED_SUB')}</p>
            </div>
          </div>
          {isEditing ? (
            <div className="flex items-center gap-1">
              <span className="text-xs text-text-secondary">{currencySymbol}</span>
              <input
                type="number"
                min="0"
                step="50"
                value={draftConfig.reservedSeatMonthlyFee}
                onChange={(e) => setDraftConfig({ ...draftConfig, reservedSeatMonthlyFee: Math.max(0, Number(e.target.value) || 0) })}
                className="w-20 rounded-lg border border-border bg-input px-2 py-1 text-right text-xs font-bold text-text-primary focus:outline-none focus:border-border-focus"
              />
            </div>
          ) : (
            <span className="text-xs font-bold text-text-primary font-mono">{t('PRICING_PER_MO', { amount: formatAdminMembersPlansInr(config.reservedSeatMonthlyFee, locale) })}</span>
          )}
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border bg-surface-highlight p-3.5 hover:border-border-focus motion-safe:transition-colors">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-subtle text-primary-text border border-border-focus">
              <Layers size={16} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-text-primary">Multi-Shift Combo Discount</p>
              <p className="text-xs text-text-secondary">When 2+ shifts selected</p>
            </div>
          </div>
          {isEditing ? (
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="0"
                max="50"
                value={draftConfig.multiShiftDiscountPercent}
                onChange={(e) => setDraftConfig({ ...draftConfig, multiShiftDiscountPercent: Math.max(0, Math.min(50, Number(e.target.value) || 0)) })}
                className="w-16 rounded-lg border border-border bg-input px-2 py-1 text-right text-xs font-bold text-text-primary focus:outline-none focus:border-border-focus"
              />
              <span className="text-xs text-text-secondary">%</span>
            </div>
          ) : (
            <span className="rounded-lg border border-success bg-success-bg px-2.5 py-1 text-xs font-bold text-success-text">
              {config.multiShiftDiscountPercent}% Combo Off
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminMembersPlansPricingRuleSettings;
