// RESPONSIBILITY: Orchestrate SaaS Pricing Plans catalog presentation, cycle selection, URL-synced filtering, pagination, and modal lifecycle.
// FLOW: Screen -> PageClient -> Hooks -> API / Query Cache -> HeaderKpis + TierCards + Modal.
'use client';

import { useCallback, useState } from 'react';
import { AlertCircle, Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import SuperadminPlansPricingCatalogHeaderKpis from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogHeaderKpis';
import SuperadminPlansPricingCatalogListSkeleton from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogListSkeleton';
import SuperadminPlansPricingCatalogModal from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModal';
import SuperadminPlansPricingCatalogSectionBoundary from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogSectionBoundary';
import SuperadminPlansPricingCatalogTierCards from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogTierCards';
import { useSuperadminPlansPricingCatalogConfirm } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogConfirm';
import { useSuperadminPlansPricingCatalog } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalog';
import type { PlansCatalogTierFilter } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogUrlState';
import { useSuperadminPlansPricingCatalogValidationMessage } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogValidationMessage';
import { resolvePlansCatalogError } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogError';
import type {
  SuperadminSubscriptionPlan,
  SuperadminSubscriptionPlanFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

const TIER_FILTERS: readonly PlansCatalogTierFilter[] = ['ALL', 'Starter', 'Professional', 'Enterprise', 'Custom'];

export default function SuperadminPlansPricingCatalogPageClient() {
  const locale = useLocale();
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const translateValidationMessage = useSuperadminPlansPricingCatalogValidationMessage();
  const confirm = useSuperadminPlansPricingCatalogConfirm();

  const {
    plans,
    meta,
    summary,
    page,
    setPage,
    searchQuery,
    setSearchQuery,
    tierFilter,
    setTierFilter,
    hasActiveFilters,
    resetFilters,
    isLoading,
    isRefreshing,
    refetchPlans,
    errorMessage,
    savePlan,
  } = useSuperadminPlansPricingCatalog();

  const [selectedCycle, setSelectedCycle] = useState<'monthly' | 'half_yearly' | 'annual'>('monthly');
  const [showModal, setShowModal] = useState(false);
  const [editPlan, setEditPlan] = useState<(SuperadminSubscriptionPlan & { revision?: number }) | null>(null);

  const showToast = useCallback((msg: string, isErr = false) => {
    const id = 'superadmin:superadmin_subscriptions:SuperadminPlansPricingCatalogPageClient:feedback';
    if (isErr) toast.error(msg, { id });
    else toast.success(msg, { id });
  }, []);

  const handleOpenAdd = useCallback(() => {
    setEditPlan(null);
    setShowModal(true);
  }, []);

  const handleOpenEdit = useCallback((plan: SuperadminSubscriptionPlan) => {
    setEditPlan(plan);
    setShowModal(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditPlan(null);
  }, []);

  const handleSavePlan = useCallback(
    async (formValues: SuperadminSubscriptionPlanFormValues) => {
      try {
        const savedName = await savePlan(formValues, editPlan);
        showToast(
          editPlan
            ? t('COPY.PLANS_TOAST_UPDATED', { name: savedName })
            : t('COPY.PLANS_TOAST_CREATED', { name: savedName }),
        );
        setShowModal(false);
        setEditPlan(null);
      } catch (err) {
        const resolved = resolvePlansCatalogError(err);
        const baseMsg = t(resolved.key);
        showToast(resolved.errorCode ? `${baseMsg} (${resolved.errorCode})` : baseMsg, true);
        if (resolved.shouldRefetch) {
          void refetchPlans();
        }
      }
    },
    [editPlan, refetchPlans, savePlan, showToast, t],
  );

  const handleToggleActive = useCallback(
    async (plan: SuperadminSubscriptionPlan & { revision?: number }, subscriberCount: number) => {
      const nextActive = plan.active === false;
      const msg = nextActive
        ? t('COPY.PLANS_ACTIVATE_CONFIRM', { name: plan.name })
        : subscriberCount > 0
          ? t('COPY.PLANS_ARCHIVE_CONFIRM_WITH_SUBS', { name: plan.name, count: subscriberCount })
          : t('COPY.PLANS_ARCHIVE_CONFIRM', { name: plan.name });
      const ok = await confirm(msg, {
        title: nextActive ? t('COPY.PLANS_ACTIVATE_TITLE') : t('COPY.PLANS_ARCHIVE_TITLE'),
        confirmLabel: nextActive ? t('COPY.PLANS_ACTIVATE_BTN') : t('COPY.PLANS_ARCHIVE_BTN'),
        cancelLabel: t('COPY.CANCEL'),
        destructive: !nextActive,
      });
      if (!ok) return;
      try {
        await savePlan({ ...plan, active: nextActive }, plan);
        showToast(
          nextActive
            ? t('COPY.PLANS_TOAST_ACTIVATED', { name: plan.name })
            : t('COPY.PLANS_TOAST_ARCHIVED', { name: plan.name }),
        );
      } catch (err) {
        const resolved = resolvePlansCatalogError(err);
        const baseMsg = t(resolved.key);
        showToast(resolved.errorCode ? `${baseMsg} (${resolved.errorCode})` : baseMsg, true);
        if (resolved.shouldRefetch) void refetchPlans();
      }
    },
    [confirm, refetchPlans, savePlan, showToast, t],
  );

  if (isLoading && !showModal) {
    return <SuperadminPlansPricingCatalogListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      {errorMessage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-xs text-danger-text" role="alert">
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span className="min-w-0 flex-1">{t('COPY.PLANS_LOAD_ERROR')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetchPlans()}
            className="min-h-11 rounded-xl border border-danger bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('COPY.RETRY_MODULE_ROUTE')}
          </button>
        </div>
      )}

      <SuperadminPlansPricingCatalogSectionBoundary
        sectionName="header_kpis"
        title={t('COPY.PLANS_SECTION_ERROR_TITLE')}
        message={t('COPY.PLANS_SECTION_ERROR_MESSAGE')}
        retryLabel={t('COPY.RETRY_MODULE_ROUTE')}
      >
        <SuperadminPlansPricingCatalogHeaderKpis
          plans={plans}
          totalPlans={meta.total}
          summary={summary}
          selectedCycle={selectedCycle}
          onCycleChange={setSelectedCycle}
          onOpenAdd={handleOpenAdd}
          onRefresh={() => void refetchPlans()}
          isRefreshing={isRefreshing}
          locale={locale}
          t={t}
        />
      </SuperadminPlansPricingCatalogSectionBoundary>

      {/* Server-synced Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-card">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input
            id="plans-catalog-search"
            name="search"
            type="search"
            maxLength={100}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('COPY.PLANS_SEARCH_PLACEHOLDER')}
            aria-label={t('COPY.PLANS_SEARCH_ARIA')}
            className="min-h-11 w-full rounded-xl border border-border bg-input pl-9 pr-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {TIER_FILTERS.map((tier) => (
            <button
              key={tier}
              type="button"
              aria-pressed={tierFilter === tier}
              onClick={() => setTierFilter(tier)}
              className={`min-h-11 rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                tierFilter === tier
                  ? 'bg-primary text-on-primary border-border-focus'
                  : 'bg-surface text-text-secondary border-border hover:text-text-primary'
              }`}
            >
              {tier === 'ALL' ? t('COPY.PLANS_FILTER_ALL_TIERS') : tier}
            </button>
          ))}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-11 rounded-lg px-3 py-1.5 text-xs font-semibold border border-danger bg-danger-bg text-danger-text hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {t('COPY.PLANS_FILTER_RESET')}
            </button>
          )}
        </div>
      </div>

      <SuperadminPlansPricingCatalogSectionBoundary
        sectionName="tier_cards"
        title={t('COPY.PLANS_SECTION_ERROR_TITLE')}
        message={t('COPY.PLANS_SECTION_ERROR_MESSAGE')}
        retryLabel={t('COPY.RETRY_MODULE_ROUTE')}
      >
        <SuperadminPlansPricingCatalogTierCards
          plans={plans}
          subscriberCounts={summary?.activeSubscriberCounts}
          selectedCycle={selectedCycle}
          onOpenEdit={handleOpenEdit}
          onToggleActive={handleToggleActive}
          locale={locale}
          t={t}
        />
      </SuperadminPlansPricingCatalogSectionBoundary>

      {/* Server Pagination Controls */}
      {meta.total > 0 && (
        <nav aria-label={t('COPY.TABLE_PAGINATION')} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-xs text-text-secondary">
          <span>
            {t('COPY.PLANS_PAGINATION_SUMMARY', {
              page: meta.page,
              totalPages: Math.max(1, meta.totalPages),
              total: meta.total,
            })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!meta.hasPrevPage || page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="min-h-11 rounded-lg border border-border bg-surface px-3.5 py-2 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {t('COPY.TABLE_PREVIOUS')}
            </button>
            <button
              type="button"
              disabled={!meta.hasNextPage}
              onClick={() => setPage((prev) => prev + 1)}
              className="min-h-11 rounded-lg border border-border bg-surface px-3.5 py-2 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {t('COPY.TABLE_NEXT')}
            </button>
          </div>
        </nav>
      )}

      <SuperadminPlansPricingCatalogModal
        isOpen={showModal}
        editPlan={editPlan}
        onClose={handleCloseModal}
        onSave={handleSavePlan}
        translateValidationMessage={translateValidationMessage}
        t={t}
      />
    </div>
  );
}
