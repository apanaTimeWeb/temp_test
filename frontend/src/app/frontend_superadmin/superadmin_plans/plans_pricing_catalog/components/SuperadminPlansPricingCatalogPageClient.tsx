'use client';

import { useState, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { useTranslations, useLocale } from 'next-intl';
import { Search } from 'lucide-react';
import { useSuperadminPlansPricingCatalog } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalog';
import { useSuperadminPlansPricingCatalogValidationMessage } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogValidationMessage';
import type { SuperadminSubscriptionPlan, SuperadminSubscriptionPlanFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';
import SuperadminPlansPricingCatalogHeaderKpis from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogHeaderKpis';
import SuperadminPlansPricingCatalogTierCards from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogTierCards';
import SuperadminPlansPricingCatalogModal from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModal';
import SuperadminPlansPricingCatalogListSkeleton from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogListSkeleton';

/**
 * SuperadminPlansPricingCatalogPageClient:
 * Owns SaaS Pricing Plans catalog presentation, cycle selection, pagination, and modal orchestration.
 */
export default function SuperadminPlansPricingCatalogPageClient() {
  const locale = useLocale();
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const translateValidationMessage = useSuperadminPlansPricingCatalogValidationMessage();
  const {
    plans,
    meta,
    page,
    setPage,
    isLoading,
    isRefreshing,
    refetchPlans,
    errorMessage,
    savePlan,
  } = useSuperadminPlansPricingCatalog();

  const [activeTab] = useState<'pricing'>('pricing');
  void activeTab;
  const [selectedCycle, setSelectedCycle] = useState<'monthly' | 'half_yearly' | 'annual'>('monthly');
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'Starter' | 'Professional' | 'Enterprise' | 'Custom'>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editPlan, setEditPlan] = useState<(SuperadminSubscriptionPlan & { revision?: number }) | null>(null);

  const filteredPlans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return plans.filter((plan) => {
      if (tierFilter !== 'ALL' && (plan.tierType ?? 'Starter') !== tierFilter) return false;
      if (!q) return true;
      return (
        plan.name.toLowerCase().includes(q) ||
        (plan.tierType ?? '').toLowerCase().includes(q)
      );
    });
  }, [plans, searchQuery, tierFilter]);

  const showToast = useCallback((msg: string, isErr = false) => {
    if (isErr) toast.error(msg, { id: 'superadmin:superadmin_subscriptions:SuperadminPlansPricingCatalogPageClient:feedback' });
    else toast.success(msg, { id: 'superadmin:superadmin_subscriptions:SuperadminPlansPricingCatalogPageClient:feedback' });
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

  const handleSavePlan = useCallback(async (formValues: SuperadminSubscriptionPlanFormValues) => {
    try {
      const savedName = await savePlan(formValues, editPlan);
      showToast(editPlan ? `Plan "${savedName}" updated successfully` : `Plan "${savedName}" created successfully`);
      setShowModal(false);
      setEditPlan(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save plan', true);
    }
  }, [editPlan, savePlan, showToast]);

  if (isLoading) {
    return <SuperadminPlansPricingCatalogListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      {errorMessage && (
        <div className="rounded-xl border border-border bg-danger-bg p-4 text-xs text-danger-text" role="alert">
          {errorMessage}
        </div>
      )}

      <SuperadminPlansPricingCatalogHeaderKpis
        plans={plans}
        selectedCycle={selectedCycle}
        onCycleChange={setSelectedCycle}
        onOpenAdd={handleOpenAdd}
        onRefresh={() => { void refetchPlans(); }}
        isRefreshing={isRefreshing}
        locale={locale}
        t={t}
      />

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-card">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter visible plans by name or tier..."
            aria-label="Filter visible plans"
            className="w-full rounded-xl border border-border bg-input pl-9 pr-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'Starter', 'Professional', 'Enterprise', 'Custom'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border cursor-pointer motion-safe:transition-colors ${
                tierFilter === tier
                  ? 'bg-primary text-on-primary border-border-focus'
                  : 'bg-surface text-text-secondary border-border hover:text-text-primary'
              }`}
            >
              {tier === 'ALL' ? 'All Tiers' : tier}
            </button>
          ))}
        </div>
      </div>

      <SuperadminPlansPricingCatalogTierCards
        plans={filteredPlans}
        selectedCycle={selectedCycle}
        onOpenEdit={handleOpenEdit}
        locale={locale}
        t={t}
      />

      {/* Server Pagination Controls */}
      {meta.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-xs text-text-secondary">
          <span>
            Showing page <strong className="text-text-primary">{meta.page}</strong> of{' '}
            <strong className="text-text-primary">{Math.max(1, meta.totalPages)}</strong> ({meta.total} total plans)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!meta.hasPrevPage || page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!meta.hasNextPage}
              onClick={() => setPage((prev) => prev + 1)}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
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
