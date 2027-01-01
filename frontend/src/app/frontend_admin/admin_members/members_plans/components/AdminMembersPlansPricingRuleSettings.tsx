'use client';

import { resolveAdminMembersPlansErrorMessage } from '@/app/frontend_admin/admin_members/members_plans/utils/resolveAdminMembersPlansErrorMessage';
import {
  useAdminPricingRules,
  useAdminPricingRulesMutation,
} from '@/app/frontend_admin/admin_members/members_plans/hooks/useAdminMembersPlansMain';
import {
  formatAdminMembersPlansInr,
  getAdminMembersPlansCurrencySymbol,
} from '@/app/frontend_admin/admin_members/members_plans/utils/formatAdminMembersPlansInr';
import type { LibraryPricingConfig } from '@/app/frontend_admin/admin_members/members_plans/types/AdminMembersPlansComponentTypes';
import { DEFAULT_LIBRARY_PRICING_CONFIG } from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import { Armchair, Layers, Loader2, Lock, Percent } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from '@/lib/toast';

export function AdminMembersPlansPricingRuleSettings() {
  const t = useTranslations('ADMIN_PLANS');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const locale = useLocale();
  const currencySymbol = getAdminMembersPlansCurrencySymbol(locale);
  const pricingQuery = useAdminPricingRules(true);
  const saveMutation = useAdminPricingRulesMutation();
  const config = pricingQuery.data ?? DEFAULT_LIBRARY_PRICING_CONFIG;
  const [isEditing, setIsEditing] = useState(false);
  const [draftConfig, setDraftConfig] = useState<LibraryPricingConfig>(config);

  useEffect(() => {
    if (!isEditing) {
      setDraftConfig(config);
    }
  }, [config, isEditing]);

  const handleSave = () => {
    saveMutation.mutate(draftConfig, {
      onSuccess: (saved) => {
        setDraftConfig(saved);
        setIsEditing(false);
        toast.success(t('PRICING_RULES_UPDATED'), { id: 'admin-plans-pricing-rules-saved' });
      },
      onError: (err) => {
        toast.error(resolveAdminMembersPlansErrorMessage(err, (k) => t(k), 'PERSISTENCE_BLOCKED'), {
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
          <span>{tOr('PRICING_LOAD_ERROR', 'Failed to load pricing rules from database. Showing default reference values.')}</span>
          <button type="button" onClick={() => void pricingQuery.refetch()} className="rounded-lg border border-danger bg-card px-3 py-1 font-semibold hover:bg-surface-hover">
            {t('RETRY')}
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
              {t('PRICING_ENGINE_TITLE')}
            </h2>
            <span className="rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
              {tOr('PRICING_AUTO_BADGE', 'Auto-Applied in New Admission')}
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-1">
            {tOr('PRICING_ENGINE_SUBTITLE', 'Manager New Admission auto-calculates plan rates based on these shift rules, tenure tiers, and add-on surcharges.')}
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
                {t('CANCEL')}
              </button>
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={handleSave}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover shadow-card disabled:opacity-50 motion-safe:transition-colors"
              >
                {saveMutation.isPending && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
                <span>{saveMutation.isPending ? tOr('PRICING_SAVING', 'Saving...') : tOr('PRICING_SAVE_BTN', 'Save Pricing Rules')}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={pricingQuery.isError || pricingQuery.isPending}
              onClick={() => setIsEditing(true)}
              className="inline-flex min-h-11 items-center rounded-xl border border-border-focus bg-primary-subtle px-3.5 py-2 text-xs font-semibold text-primary-text hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-opacity shadow-card"
            >
              {tOr('PRICING_CONFIGURE_BTN', 'Configure Rates & Discounts')}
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
                {tier.months} {tier.months === 1 ? tOr('PRICING_MONTH_ONE', 'Month') : tOr('PRICING_MONTH_OTHER', 'Months')}
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-xs text-text-secondary flex items-center gap-1">
                <Percent size={12} className="text-text-secondary" aria-hidden="true" /> {tOr('PRICING_DISCOUNT_RATE', 'Discount Rate')}
              </span>
              {isEditing ? (
                <div className="flex items-center gap-1">
                  <input id="adm-members-plans-pricing-rule-settings-0-4" name="adm-members-plans-pricing-rule-settings-0-4"
                    type="number"
                    min="0"
                    max="90"
                    value={tier.discountPercent === 0 ? '' : tier.discountPercent}
                    placeholder="0"
                    onChange={(e) => {
                      const raw = e.target.value;
                      const val = raw === '' ? 0 : Math.max(0, Math.min(90, Number(raw) || 0));
                      const nextTiers = [...draftConfig.durationTiers];
                      const targetTier = nextTiers[idx];
                      if (targetTier) {
                        nextTiers[idx] = { ...targetTier, discountPercent: val };
                        setDraftConfig({ ...draftConfig, durationTiers: nextTiers });
                      }
                    }}
                    className="w-16 rounded-lg border border-border bg-input px-2 py-0.5 text-end text-xs font-bold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus"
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
                  {tier.discountPercent > 0 ? tOr('PRICING_OFF_SUFFIX', `${tier.discountPercent}% Off`, { pct: tier.discountPercent }) : tOr('PRICING_STANDARD_RATE', 'Standard Rate')}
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
              <p className="text-xs font-semibold text-text-primary">{t('PRICING_LOCKER_FEE')}</p>
              <p className="text-xs text-text-secondary">{t('PRICING_LOCKER_SUB')}</p>
              <p className="mt-0.5 text-xs text-text-secondary">
                {tOr('PRICING_LOCKER_FALLBACK_NOTE', 'Fallback only — Lockers Matrix policy takes priority when set')}
              </p>
            </div>
          </div>
          {isEditing ? (
            <div className="flex items-center gap-1">
              <span className="text-xs text-text-secondary">{currencySymbol}</span>
              <input id="adm-members-plans-pricing-rule-settings-0-3" name="adm-members-plans-pricing-rule-settings-0-3"
                type="number"
                min="0"
                step="50"
                value={draftConfig.lockerMonthlyFee === 0 ? '' : draftConfig.lockerMonthlyFee}
                placeholder="0"
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftConfig({ ...draftConfig, lockerMonthlyFee: raw === '' ? 0 : Math.max(0, Number(raw) || 0) });
                }}
                className="w-20 rounded-lg border border-border bg-input px-2 py-1 text-end text-xs font-bold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus"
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
              <input id="adm-members-plans-pricing-rule-settings-0-2" name="adm-members-plans-pricing-rule-settings-0-2"
                type="number"
                min="0"
                step="50"
                value={draftConfig.reservedSeatMonthlyFee === 0 ? '' : draftConfig.reservedSeatMonthlyFee}
                placeholder="0"
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftConfig({ ...draftConfig, reservedSeatMonthlyFee: raw === '' ? 0 : Math.max(0, Number(raw) || 0) });
                }}
                className="w-20 rounded-lg border border-border bg-input px-2 py-1 text-end text-xs font-bold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus"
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
              <p className="text-xs font-semibold text-text-primary">{t('PRICING_MULTI_SHIFT')}</p>
              <p className="text-xs text-text-secondary">{t('PRICING_MULTI_SHIFT_SUB')}</p>
            </div>
          </div>
          {isEditing ? (
            <div className="flex items-center gap-1">
              <input id="adm-members-plans-pricing-rule-settings-0" name="adm-members-plans-pricing-rule-settings-0"
                type="number"
                min="0"
                max="50"
                value={draftConfig.multiShiftDiscountPercent === 0 ? '' : draftConfig.multiShiftDiscountPercent}
                placeholder="0"
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftConfig({ ...draftConfig, multiShiftDiscountPercent: raw === '' ? 0 : Math.max(0, Math.min(50, Number(raw) || 0)) });
                }}
                className="w-16 rounded-lg border border-border bg-input px-2 py-1 text-end text-xs font-bold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus"
              />
              <span className="text-xs text-text-secondary">%</span>
            </div>
          ) : (
            <span className="rounded-lg border border-success bg-success-bg px-2.5 py-1 text-xs font-bold text-success-text">
              {t('PRICING_COMBO_OFF', { pct: config.multiShiftDiscountPercent })}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-border pt-4">
        <div className="flex items-center justify-between rounded-xl border border-border bg-surface-highlight p-3.5 hover:border-border-focus motion-safe:transition-colors">
          <div>
            <p className="text-xs font-semibold text-text-primary">{tOr('PRICING_DEFAULT_REG_FEE', 'Default Registration Fee')}</p>
            <p className="text-xs text-text-secondary">{tOr('PRICING_DEFAULT_REG_FEE_SUB', 'One-time fee applied on new admissions')}</p>
          </div>
          {isEditing ? (
            <div className="flex items-center gap-1">
              <span className="text-xs text-text-secondary">{currencySymbol}</span>
              <input id="adm-members-plans-pricing-rule-settings-number-2" name="adm-members-plans-pricing-rule-settings-number-2"
                type="number"
                min="0"
                step="50"
                aria-label={tOr('PRICING_DEFAULT_REG_FEE', 'Default Registration Fee')}
                value={draftConfig.defaultRegistrationFee}
                onChange={(e) => setDraftConfig({ ...draftConfig, defaultRegistrationFee: Math.max(0, Number(e.target.value) || 0) })}
                className="w-24 rounded-lg border border-border bg-input px-2 py-1 text-end text-xs font-bold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus"
              />
            </div>
          ) : (
            <span className="text-xs font-bold text-text-primary font-mono tabular-nums">{formatAdminMembersPlansInr(config.defaultRegistrationFee, locale)}</span>
          )}
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border bg-surface-highlight p-3.5 hover:border-border-focus motion-safe:transition-colors">
          <div>
            <p className="text-xs font-semibold text-text-primary">{tOr('PRICING_DEFAULT_SEC_DEPOSIT', 'Default Security Deposit')}</p>
            <p className="text-xs text-text-secondary">{tOr('PRICING_DEFAULT_SEC_DEPOSIT_SUB', 'Refundable deposit prefill on new admissions')}</p>
          </div>
          {isEditing ? (
            <div className="flex items-center gap-1">
              <span className="text-xs text-text-secondary">{currencySymbol}</span>
              <input id="adm-members-plans-pricing-rule-settings-number" name="adm-members-plans-pricing-rule-settings-number"
                type="number"
                min="0"
                step="50"
                aria-label={tOr('PRICING_DEFAULT_SEC_DEPOSIT', 'Default Security Deposit')}
                value={draftConfig.defaultSecurityDeposit}
                onChange={(e) => setDraftConfig({ ...draftConfig, defaultSecurityDeposit: Math.max(0, Number(e.target.value) || 0) })}
                className="w-24 rounded-lg border border-border bg-input px-2 py-1 text-end text-xs font-bold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus"
              />
            </div>
          ) : (
            <span className="text-xs font-bold text-text-primary font-mono tabular-nums">{formatAdminMembersPlansInr(config.defaultSecurityDeposit, locale)}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminMembersPlansPricingRuleSettings;
