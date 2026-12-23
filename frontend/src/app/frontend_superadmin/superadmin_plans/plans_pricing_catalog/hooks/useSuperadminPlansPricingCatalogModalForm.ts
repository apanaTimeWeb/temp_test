// RESPONSIBILITY: Own RHF v7 form setup, edit-plan hydration, and explicit tier preset population for SuperadminPlansPricingCatalogModal.
// DATA FLOW: SuperadminPlansPricingCatalogModal -> useSuperadminPlansPricingCatalogModalForm -> RHF -> onSave prop.
'use client';

import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/schemas/SuperadminPlansPricingCatalogPlanSchema';
import type {
  SuperadminSubscriptionPlan,
  SuperadminSubscriptionPlanFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

const EMPTY_PLAN_VALUES: SuperadminSubscriptionPlanFormValues = {
  name: '',
  price: 0,
  priceHalfYearly: undefined,
  priceAnnual: undefined,
  branches: 1,
  members: 1,
  storage: '',
  adminUsers: undefined,
  staffUsers: undefined,
  seatLimit: undefined,
  lockerLimit: undefined,
  smsCredits: undefined,
  whatsappCredits: undefined,
  apiAccess: false,
  exportAccess: true,
  advancedReports: false,
  backupPolicy: 'Daily',
  supportLevel: 'Standard',
  freeTrial: false,
  trialDays: 0,
  tierType: 'Starter',
  isPopular: false,
  active: true,
};

const TIER_PRESETS: Record<'starter' | 'pro' | 'enterprise', Partial<SuperadminSubscriptionPlanFormValues>> = {
  starter: {
    name: 'Starter Tier', price: 999, priceHalfYearly: 5394, priceAnnual: 9990,
    branches: 1, members: 250, storage: '5 GB', adminUsers: 1, staffUsers: 3, seatLimit: 150, lockerLimit: 30,
    smsCredits: 500, whatsappCredits: 200, apiAccess: false, advancedReports: false,
    supportLevel: 'Standard', tierType: 'Starter', freeTrial: true, trialDays: 14,
  },
  pro: {
    name: 'Professional Tier', price: 2999, priceHalfYearly: 16194, priceAnnual: 29990,
    branches: 3, members: 1500, storage: '35 GB', adminUsers: 5, staffUsers: 15, seatLimit: 500, lockerLimit: 100,
    smsCredits: 3500, whatsappCredits: 1500, apiAccess: true, advancedReports: true,
    supportLevel: 'Priority', tierType: 'Professional', freeTrial: true, trialDays: 14,
  },
  enterprise: {
    name: 'Enterprise Cloud', price: 4999, priceHalfYearly: 26994, priceAnnual: 49990,
    branches: 10, members: 5000, storage: '100 GB', adminUsers: 20, staffUsers: 50, seatLimit: 2000, lockerLimit: 400,
    smsCredits: 10000, whatsappCredits: 5000, apiAccess: true, advancedReports: true,
    supportLevel: 'Dedicated 24/7', tierType: 'Enterprise', freeTrial: true, trialDays: 14,
  },
};

function mapEditPlanToFormValues(editPlan: SuperadminSubscriptionPlan): SuperadminSubscriptionPlanFormValues {
  const backupRaw = String(editPlan.backupPolicy ?? 'Daily').toUpperCase();
  const supportRaw = String(editPlan.supportLevel ?? 'Standard').toUpperCase();
  const tierRaw = String(editPlan.tierType ?? 'Starter').toUpperCase();

  return {
    name: editPlan.name,
    price: editPlan.price,
    priceHalfYearly: editPlan.priceHalfYearly && editPlan.priceHalfYearly > 0 ? editPlan.priceHalfYearly : undefined,
    priceAnnual: editPlan.priceAnnual && editPlan.priceAnnual > 0 ? editPlan.priceAnnual : undefined,
    branches: editPlan.branches,
    members: editPlan.members,
    storage: editPlan.storage ?? '',
    adminUsers: editPlan.adminUsers,
    staffUsers: editPlan.staffUsers,
    seatLimit: editPlan.seatLimit,
    lockerLimit: editPlan.lockerLimit,
    smsCredits: editPlan.smsCredits,
    whatsappCredits: editPlan.whatsappCredits,
    apiAccess: Boolean(editPlan.apiAccess),
    exportAccess: Boolean(editPlan.exportAccess),
    advancedReports: Boolean(editPlan.advancedReports),
    backupPolicy: backupRaw === 'WEEKLY' ? 'Weekly' : backupRaw === 'REALTIME' ? 'Realtime' : 'Daily',
    supportLevel: supportRaw.includes('DEDICATED') ? 'Dedicated 24/7' : supportRaw === 'PRIORITY' ? 'Priority' : 'Standard',
    freeTrial: Boolean(editPlan.freeTrial),
    trialDays: editPlan.trialDays ?? 0,
    tierType: tierRaw === 'PROFESSIONAL' ? 'Professional' : tierRaw === 'ENTERPRISE' ? 'Enterprise' : tierRaw === 'CUSTOM' ? 'Custom' : 'Starter',
    isPopular: Boolean(editPlan.isPopular),
    active: editPlan.active !== false,
  };
}

export function useSuperadminPlansPricingCatalogModalForm(
  isOpen: boolean,
  editPlan: SuperadminSubscriptionPlan | null,
) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setFocus,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SuperadminSubscriptionPlanFormValues>({
    resolver: zodResolver(SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA),
    defaultValues: EMPTY_PLAN_VALUES,
  });

  useEffect(() => {
    if (!isOpen) return;
    reset(editPlan ? mapEditPlanToFormValues(editPlan) : EMPTY_PLAN_VALUES);
  }, [isOpen, editPlan, reset]);

  const applyPreset = (preset: 'starter' | 'pro' | 'enterprise') => {
    const values = TIER_PRESETS[preset];
    (Object.entries(values) as Array<[keyof SuperadminSubscriptionPlanFormValues, SuperadminSubscriptionPlanFormValues[keyof SuperadminSubscriptionPlanFormValues]]>).forEach(
      ([key, val]) => setValue(key, val, { shouldDirty: true, shouldValidate: true }),
    );
  };

  return { register, handleSubmit, errors, isSubmitting, isDirty, applyPreset, watch, setValue, setFocus };
}
