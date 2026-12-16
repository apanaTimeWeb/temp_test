import type {
  SuperadminPlansPricingCatalogCreatePayload,
  SuperadminPlansPricingCatalogPlanDto,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api';
import type {
  SuperadminSubscriptionPlan,
  SuperadminSubscriptionPlanFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

export type SuperadminSubscriptionPlanWithRevision = SuperadminSubscriptionPlan & { revision: number };

export function mapDtoToPlan(dto: SuperadminPlansPricingCatalogPlanDto): SuperadminSubscriptionPlanWithRevision {
  const storageBytes = dto.storageLimitBytes ? Number(dto.storageLimitBytes) : 5 * 1024 * 1024 * 1024;
  const storageGb = Math.max(1, Math.round(storageBytes / (1024 * 1024 * 1024)));
  const rawBackup = String(dto.backupPolicy ?? 'DAILY').toUpperCase();
  const rawSupport = String(dto.supportLevel ?? 'STANDARD').toUpperCase();
  const rawTier = String(dto.tierType ?? 'STARTER').toUpperCase();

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
    backupPolicy: (rawBackup === 'WEEKLY' ? 'Weekly' : rawBackup === 'REALTIME' ? 'Realtime' : 'Daily') as SuperadminSubscriptionPlan['backupPolicy'],
    supportLevel: (rawSupport.includes('DEDICATED') ? 'Dedicated 24/7' : rawSupport === 'PRIORITY' ? 'Priority' : 'Standard') as SuperadminSubscriptionPlan['supportLevel'],
    freeTrial: Boolean(dto.freeTrial),
    trialDays: dto.trialDays ?? 0,
    tierType: (rawTier === 'PROFESSIONAL' ? 'Professional' : rawTier === 'ENTERPRISE' ? 'Enterprise' : rawTier === 'CUSTOM' ? 'Custom' : 'Starter') as SuperadminSubscriptionPlan['tierType'],
    active: Boolean(dto.active),
    revision: dto.revision ?? 0,
  };
}

export function buildPlanCreatePayload(
  formValues: SuperadminSubscriptionPlanFormValues,
  isPopular: boolean,
): SuperadminPlansPricingCatalogCreatePayload {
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

  return {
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
    isPopular: formValues.isPopular ?? isPopular,
    active: formValues.active ?? true,
  };
}
