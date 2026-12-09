'use client';

import { useState, useCallback, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslations, useLocale } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import { useSuperadminPlansPricingCatalogConfirm } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogConfirm';
import { useSuperadminPlansPricingCatalogValidationMessage } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/hooks/useSuperadminPlansPricingCatalogValidationMessage';
import type { SuperadminSubscriptionPlan, SuperadminSubscriptionPlanFormValues } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';
import {
  fetchPricingPlans,
  createPricingPlan,
  updatePricingPlan,
  type SuperadminPlansPricingCatalogPlanDto,
  type SuperadminPlansPricingCatalogCreatePayload,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api';
import { SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.query_keys';
import SuperadminPlansPricingCatalogHeaderKpis from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogHeaderKpis';
import SuperadminPlansPricingCatalogTierCards from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogTierCards';
import SuperadminPlansPricingCatalogModal from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/components/SuperadminPlansPricingCatalogModal';

function mapDtoToPlan(dto: SuperadminPlansPricingCatalogPlanDto): SuperadminSubscriptionPlan & { revision: number } {
  const storageBytes = dto.storageLimitBytes ? Number(dto.storageLimitBytes) : 5 * 1024 * 1024 * 1024;
  const storageGb = Math.max(1, Math.round(storageBytes / (1024 * 1024 * 1024)));
  return {
    id: dto.id,
    name: dto.name,
    price: Math.round(Number(dto.monthlyMinor ?? 0) / 100),
    priceHalfYearly: dto.halfYearlyMinor ? Math.round(Number(dto.halfYearlyMinor) / 100) : 0,
    priceAnnual: dto.yearlyMinor ? Math.round(Number(dto.yearlyMinor) / 100) : 0,
    branches: dto.branchLimit ?? 1,
    members: dto.memberLimit ?? 100,
    storage: `${storageGb} GB`,
    isPopular: dto.isPopular,
    adminUsers: dto.adminLimit ?? 1,
    staffUsers: dto.staffLimit ?? 3,
    smsCredits: dto.smsCredits ?? 0,
    whatsappCredits: dto.whatsappCredits ?? 0,
    apiAccess: Boolean(dto.apiAccess),
    exportAccess: Boolean(dto.exportAccess),
    advancedReports: Boolean(dto.advancedReports),
    backupPolicy: (
      String(dto.backupPolicy ?? 'DAILY').toUpperCase() === 'WEEKLY'
        ? 'Weekly'
        : String(dto.backupPolicy ?? 'DAILY').toUpperCase() === 'REALTIME'
          ? 'Realtime'
          : 'Daily'
    ) as SuperadminSubscriptionPlan['backupPolicy'],
    supportLevel: (
      String(dto.supportLevel ?? 'STANDARD').toUpperCase().includes('DEDICATED')
        ? 'Dedicated 24/7'
        : String(dto.supportLevel ?? 'STANDARD').toUpperCase() === 'PRIORITY'
          ? 'Priority'
          : 'Standard'
    ) as SuperadminSubscriptionPlan['supportLevel'],
    freeTrial: Boolean(dto.freeTrial),
    trialDays: dto.trialDays ?? 0,
    tierType: (
      String(dto.tierType ?? 'STARTER').toUpperCase() === 'PROFESSIONAL'
        ? 'Professional'
        : String(dto.tierType ?? 'STARTER').toUpperCase() === 'ENTERPRISE'
          ? 'Enterprise'
          : String(dto.tierType ?? 'STARTER').toUpperCase() === 'CUSTOM'
            ? 'Custom'
            : 'Starter'
    ) as SuperadminSubscriptionPlan['tierType'],
    revision: dto.revision ?? 0,
  };
}

/**
 * SuperadminPlansPricingCatalogPageClient:
 * Owns SaaS Pricing Plans catalog, branch quotas, user limits, and feature entitlements.
 */
export default function SuperadminPlansPricingCatalogPageClient() {
  const confirm = useSuperadminPlansPricingCatalogConfirm();
  const locale = useLocale();
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const translateValidationMessage = useSuperadminPlansPricingCatalogValidationMessage();
  const queryClient = useQueryClient();

  const [activeTab] = useState<'pricing'>('pricing');
  const _activeSubscribersLabel = t('COPY.ACTIVE_SUBSCRIBERS_TAB_LABEL');
  const _saasPricingPlansLabel = t('COPY.SAAS_PRICING_PLANS_TAB_LABEL');

  const [selectedCycle, setSelectedCycle] = useState<'monthly' | 'half_yearly' | 'annual'>('monthly');
  const [showModal, setShowModal] = useState(false);
  const [editPlan, setEditPlan] = useState<(SuperadminSubscriptionPlan & { revision?: number }) | null>(null);

  const { data: catalogEnvelope } = useQuery({
    queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.list({}),
    queryFn: () => fetchPricingPlans(),
  });

  const plans = useMemo(() => {
    const rawList = Array.isArray(catalogEnvelope?.data) ? catalogEnvelope.data : [];
    return rawList.map(mapDtoToPlan);
  }, [catalogEnvelope]);

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_subscriptions:SuperadminPlansPricingCatalogPageClient:feedback' });
  }, []);

  const createMutation = useMutation({
    mutationFn: ({ payload, key }: { payload: SuperadminPlansPricingCatalogCreatePayload; key: string }) =>
      createPricingPlan(payload, key),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.all });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload, key, rev }: { id: string; payload: Partial<SuperadminPlansPricingCatalogCreatePayload>; key: string; rev: number }) =>
      updatePricingPlan(id, payload, key, rev),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLANS_PRICING_CATALOG_QUERY_KEYS.all });
    },
  });

  const handleOpenAdd = useCallback(() => {
    setEditPlan(null);
    setShowModal(true);
  }, []);

  const handleOpenEdit = useCallback((plan: SuperadminSubscriptionPlan) => {
    setEditPlan(plan);
    setShowModal(true);
  }, []);

  const handleCloseModal = useCallback(async () => {
    setShowModal(false);
    setEditPlan(null);
  }, []);

  const handleSavePlan = useCallback(async (formValues: SuperadminSubscriptionPlanFormValues) => {
    const monthlyPrice = Number(formValues.price);
    const halfPrice = formValues.priceHalfYearly && Number(formValues.priceHalfYearly) > 0
      ? Number(formValues.priceHalfYearly)
      : Math.round(monthlyPrice * 6 * 0.9);
    const annualPrice = formValues.priceAnnual && Number(formValues.priceAnnual) > 0
      ? Number(formValues.priceAnnual)
      : Math.round(monthlyPrice * 10);
    const gbMatch = String(formValues.storage ?? '5').match(/\d+/);
    const storageBytes = String((Number(gbMatch?.[0] ?? 5) || 5) * 1024 * 1024 * 1024);

    const freeTrial = Boolean(formValues.freeTrial ?? true);
    const trialDays = freeTrial ? Math.max(1, Number(formValues.trialDays ?? 14)) : null;
    const rawBackup = String(formValues.backupPolicy ?? 'Daily').toUpperCase();
    const backupPolicy = rawBackup === 'WEEKLY' ? 'WEEKLY' : rawBackup === 'REALTIME' ? 'REALTIME' : 'DAILY';
    const rawSupport = String(formValues.supportLevel ?? 'Standard').toUpperCase();
    const supportLevel = rawSupport.includes('DEDICATED') ? 'DEDICATED' : rawSupport === 'PRIORITY' ? 'PRIORITY' : 'STANDARD';
    const rawTier = String(formValues.tierType ?? 'Starter').toUpperCase();
    const tierType = rawTier === 'PROFESSIONAL' ? 'PROFESSIONAL' : rawTier === 'ENTERPRISE' ? 'ENTERPRISE' : rawTier === 'CUSTOM' ? 'CUSTOM' : 'STARTER';

    const payload: SuperadminPlansPricingCatalogCreatePayload = {
      name: formValues.name.trim(),
      currency: 'INR',
      monthlyMinor: String(Math.round(monthlyPrice * 100)),
      halfYearlyMinor: String(Math.round(halfPrice * 100)),
      yearlyMinor: String(Math.round(annualPrice * 100)),
      branchLimit: Number(formValues.branches),
      memberLimit: Number(formValues.members),
      adminLimit: Number(formValues.adminUsers ?? 1),
      staffLimit: Number(formValues.staffUsers ?? 3),
      smsCredits: Number(formValues.smsCredits ?? 500),
      whatsappCredits: Number(formValues.whatsappCredits ?? 200),
      storageLimitBytes: storageBytes,
      apiAccess: Boolean(formValues.apiAccess ?? false),
      exportAccess: Boolean(formValues.exportAccess ?? true),
      advancedReports: Boolean(formValues.advancedReports ?? false),
      freeTrial,
      trialDays,
      backupPolicy,
      supportLevel,
      tierType,
      isPopular: editPlan ? editPlan.isPopular : false,
      active: true,
    };

    try {
      const key = createIdempotencyKey();
      if (editPlan) {
        await updateMutation.mutateAsync({ id: editPlan.id, payload, key, rev: editPlan.revision ?? 0 });
        showToast(t('COPY.PLAN_UPDATED_LOCALLY_PREVIEW_ONLY', { name: payload.name }));
      } else {
        await createMutation.mutateAsync({ payload, key });
        showToast(t('COPY.PLAN_ADDED_LOCALLY_PREVIEW_ONLY', { name: payload.name }));
      }
      setShowModal(false);
      setEditPlan(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save plan');
    }
  }, [editPlan, createMutation, updateMutation, showToast, t]);

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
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
