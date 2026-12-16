// RESPONSIBILITY: Own RHF v7 form setup, edit-plan hydration, and tier preset population for SuperadminPlansPricingCatalogModal.
// DATA FLOW: SuperadminPlansPricingCatalogModal -> useSuperadminPlansPricingCatalogModalForm -> RHF -> onSave prop.
'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/schemas/SuperadminPlansPricingCatalogPlanSchema';
import type {
  SuperadminSubscriptionPlan,
  SuperadminSubscriptionPlanFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

const DEFAULT_PLAN_VALUES: SuperadminSubscriptionPlanFormValues = {
  name: '',
  price: 999,
  priceHalfYearly: 5394,
  priceAnnual: 9990,
  branches: 1,
  members: 250,
  storage: '5 GB',
  adminUsers: 1,
  staffUsers: 3,
  smsCredits: 500,
  whatsappCredits: 200,
  apiAccess: false,
  exportAccess: true,
  advancedReports: false,
  backupPolicy: 'Daily',
  supportLevel: 'Standard',
  freeTrial: true,
  trialDays: 14,
  tierType: 'Starter',
  isPopular: false,
  active: true,
};

const TIER_PRESETS: Record<'starter' | 'pro' | 'enterprise', Partial<SuperadminSubscriptionPlanFormValues>> = {
  starter: {
    name: 'Starter Tier', price: 999, priceHalfYearly: 5394, priceAnnual: 9990,
    branches: 1, members: 250, storage: '5 GB', adminUsers: 1, staffUsers: 3,
    smsCredits: 500, whatsappCredits: 200, apiAccess: false, advancedReports: false,
    supportLevel: 'Standard', tierType: 'Starter',
  },
  pro: {
    name: 'Professional Tier', price: 2999, priceHalfYearly: 16194, priceAnnual: 29990,
    branches: 3, members: 1500, storage: '35 GB', adminUsers: 5, staffUsers: 15,
    smsCredits: 3500, whatsappCredits: 1500, apiAccess: true, advancedReports: true,
    supportLevel: 'Priority', tierType: 'Professional',
  },
  enterprise: {
    name: 'Enterprise Cloud', price: 4999, priceHalfYearly: 26994, priceAnnual: 49990,
    branches: 10, members: 5000, storage: '100 GB', adminUsers: 20, staffUsers: 50,
    smsCredits: 10000, whatsappCredits: 5000, apiAccess: true, advancedReports: true,
    supportLevel: 'Dedicated 24/7', tierType: 'Enterprise',
  },
};

function mapEditPlanToFormValues(editPlan: SuperadminSubscriptionPlan): SuperadminSubscriptionPlanFormValues {
  const backupRaw = String(editPlan.backupPolicy ?? 'Daily').toUpperCase();
  const supportRaw = String(editPlan.supportLevel ?? 'Standard').toUpperCase();
  const tierRaw = String(editPlan.tierType ?? 'Starter').toUpperCase();

  return {
    name: editPlan.name,
    price: editPlan.price,
    priceHalfYearly: editPlan.priceHalfYearly ?? Math.round(editPlan.price * 6 * 0.9),
    priceAnnual: editPlan.priceAnnual ?? Math.round(editPlan.price * 10),
    branches: editPlan.branches,
    members: editPlan.members,
    storage: editPlan.storage ?? '5 GB',
    adminUsers: editPlan.adminUsers ?? 1,
    staffUsers: editPlan.staffUsers ?? 3,
    smsCredits: editPlan.smsCredits ?? 500,
    whatsappCredits: editPlan.whatsappCredits ?? 200,
    apiAccess: editPlan.apiAccess ?? false,
    exportAccess: editPlan.exportAccess ?? true,
    advancedReports: editPlan.advancedReports ?? false,
    backupPolicy: backupRaw === 'WEEKLY' ? 'Weekly' : backupRaw === 'REALTIME' ? 'Realtime' : 'Daily',
    supportLevel: supportRaw.includes('DEDICATED') ? 'Dedicated 24/7' : supportRaw === 'PRIORITY' ? 'Priority' : 'Standard',
    freeTrial: editPlan.freeTrial ?? true,
    trialDays: editPlan.trialDays ?? 14,
    tierType: tierRaw === 'PROFESSIONAL' ? 'Professional' : tierRaw === 'ENTERPRISE' ? 'Enterprise' : tierRaw === 'CUSTOM' ? 'Custom' : 'Starter',
    isPopular: Boolean(editPlan.isPopular),
    active: editPlan.active !== false,
  };
}

/**
 * @description Manages RHF v7 form state, plan hydration, and preset selection for the pricing catalog modal.
 */
export function useSuperadminPlansPricingCatalogModalForm(
  isOpen: boolean,
  editPlan: SuperadminSubscriptionPlan | null,
) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SuperadminSubscriptionPlanFormValues>({
    resolver: zodResolver(SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA),
    defaultValues: { ...DEFAULT_PLAN_VALUES, price: 0 },
  });

  useEffect(() => {
    if (!isOpen) return;
    reset(editPlan ? mapEditPlanToFormValues(editPlan) : DEFAULT_PLAN_VALUES);
  }, [isOpen, editPlan, reset]);

  const applyPreset = (preset: 'starter' | 'pro' | 'enterprise') => {
    const values = TIER_PRESETS[preset];
    (Object.entries(values) as Array<[keyof SuperadminSubscriptionPlanFormValues, SuperadminSubscriptionPlanFormValues[keyof SuperadminSubscriptionPlanFormValues]]>).forEach(
      ([key, val]) => {
        setValue(key, val);
      },
    );
  };

  return { register, handleSubmit, errors, isSubmitting, applyPreset };
}
