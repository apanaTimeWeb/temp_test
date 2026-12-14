'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { useTranslations, useLocale } from 'next-intl';
import { useSuperadminPlansPricingCatalog } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalog';
import { useSuperadminPlansPricingCatalogValidationMessage } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogValidationMessage';
import type { SuperadminSubscriptionPlan, SuperadminSubscriptionPlanFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';
import SuperadminPlansPricingCatalogHeaderKpis from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogHeaderKpis';
import SuperadminPlansPricingCatalogTierCards from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogTierCards';
import SuperadminPlansPricingCatalogModal from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModal';
import SuperadminPlansPricingCatalogListSkeleton from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogListSkeleton';

/**
 * SuperadminPlansPricingCatalogPageClient:
 * Owns SaaS Pricing Plans catalog presentation, cycle selection, and modal orchestration.
 */
export default function SuperadminPlansPricingCatalogPageClient() {
  const locale = useLocale();
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const translateValidationMessage = useSuperadminPlansPricingCatalogValidationMessage();
  const { plans, isLoading, errorMessage, savePlan } = useSuperadminPlansPricingCatalog();

  const [activeTab] = useState<'pricing'>('pricing');
  void activeTab;
  const [selectedCycle, setSelectedCycle] = useState<'monthly' | 'half_yearly' | 'annual'>('monthly');
  const [showModal, setShowModal] = useState(false);
  const [editPlan, setEditPlan] = useState<(SuperadminSubscriptionPlan & { revision?: number }) | null>(null);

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
        locale={locale}
        t={t}
      />

      <SuperadminPlansPricingCatalogTierCards
        plans={plans}
        selectedCycle={selectedCycle}
        onOpenEdit={handleOpenEdit}
        locale={locale}
        t={t}
      />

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
