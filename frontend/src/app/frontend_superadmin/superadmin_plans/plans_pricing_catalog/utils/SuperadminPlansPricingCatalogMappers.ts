// RESPONSIBILITY: Map between backend pricing catalog DTOs and frontend form/card models with exact backend enum parity.
// FLOW: Hooks/API -> SuperadminPlansPricingCatalogMappers -> typed DTO or UI plan model.

import type {
  SuperadminPlansPricingCatalogCreatePayload,
  SuperadminPlansPricingCatalogPlanDto,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api';
import type {
  SuperadminSubscriptionPlan,
  SuperadminSubscriptionPlanFormValues,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/types/SuperadminPlansPricingCatalogTypes';

export type SuperadminSubscriptionPlanWithRevision = SuperadminSubscriptionPlan & { revision: number };

const BYTES_PER_GB = 1024 * 1024 * 1024;

function normalizeBackupPolicy(raw: unknown): 'Daily' | 'Weekly' | 'Realtime' {
  const upper = String(raw ?? '').toUpperCase();
  if (upper === 'WEEKLY') return 'Weekly';
  if (upper === 'REALTIME') return 'Realtime';
  return 'Daily';
}

function normalizeSupportLevel(raw: unknown): 'Standard' | 'Priority' | 'Dedicated 24/7' {
  const upper = String(raw ?? '').toUpperCase();
  if (upper.includes('DEDICATED')) return 'Dedicated 24/7';
  if (upper === 'PRIORITY') return 'Priority';
  return 'Standard';
}

function normalizeTierType(raw: unknown): 'Starter' | 'Professional' | 'Enterprise' | 'Custom' {
  const upper = String(raw ?? '').toUpperCase();
  if (upper === 'PROFESSIONAL') return 'Professional';
  if (upper === 'ENTERPRISE') return 'Enterprise';
  if (upper === 'CUSTOM') return 'Custom';
  return 'Starter';
}

export function mapDtoToPlan(dto: SuperadminPlansPricingCatalogPlanDto): SuperadminSubscriptionPlanWithRevision {
  const storageGb = dto.storageLimitBytes
    ? Math.max(1, Math.round(Number(dto.storageLimitBytes) / BYTES_PER_GB))
    : undefined;

  return {
    id: dto.id,
    name: dto.name,
    price: Math.round(Number(dto.monthlyMinor ?? 0) / 100),
    priceHalfYearly: dto.halfYearlyMinor != null ? Math.round(Number(dto.halfYearlyMinor) / 100) : undefined,
    priceAnnual: dto.yearlyMinor != null ? Math.round(Number(dto.yearlyMinor) / 100) : undefined,
    branches: dto.branchLimit ?? 1,
    members: dto.memberLimit ?? 0,
    storage: storageGb !== undefined ? `${storageGb} GB` : undefined,
    isPopular: Boolean(dto.isPopular),
    adminUsers: dto.adminLimit ?? undefined,
    staffUsers: dto.staffLimit ?? undefined,
    seatLimit: dto.seatLimit ?? undefined,
    lockerLimit: dto.lockerLimit ?? undefined,
    smsCredits: dto.smsCredits ?? undefined,
    whatsappCredits: dto.whatsappCredits ?? undefined,
    apiAccess: dto.apiAccess ?? undefined,
    exportAccess: dto.exportAccess ?? undefined,
    advancedReports: dto.advancedReports ?? undefined,
    backupPolicy: dto.backupPolicy ? normalizeBackupPolicy(dto.backupPolicy) : undefined,
    supportLevel: dto.supportLevel ? normalizeSupportLevel(dto.supportLevel) : undefined,
    freeTrial: dto.freeTrial ?? undefined,
    trialDays: dto.trialDays ?? undefined,
    tierType: dto.tierType ? normalizeTierType(dto.tierType) : undefined,
    active: Boolean(dto.active),
    revision: dto.revision ?? 0,
  };
}

function toWireBackupPolicy(raw: unknown): 'DAILY' | 'WEEKLY' | 'REALTIME' {
  const upper = String(raw ?? '').toUpperCase();
  if (upper === 'WEEKLY') return 'WEEKLY';
  if (upper === 'REALTIME') return 'REALTIME';
  return 'DAILY';
}

function toWireSupportLevel(raw: unknown): 'STANDARD' | 'PRIORITY' | 'DEDICATED' {
  const upper = String(raw ?? '').toUpperCase();
  if (upper.includes('DEDICATED')) return 'DEDICATED';
  if (upper === 'PRIORITY') return 'PRIORITY';
  return 'STANDARD';
}

function toWireTierType(raw: unknown): 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE' | 'CUSTOM' {
  const upper = String(raw ?? '').toUpperCase();
  if (upper === 'PROFESSIONAL') return 'PROFESSIONAL';
  if (upper === 'ENTERPRISE') return 'ENTERPRISE';
  if (upper === 'CUSTOM') return 'CUSTOM';
  return 'STARTER';
}

export function buildPlanCreatePayload(
  formValues: SuperadminSubscriptionPlanFormValues,
  isPopular: boolean,
): SuperadminPlansPricingCatalogCreatePayload {
  const monthlyPrice = Number(formValues.price);
  const halfPrice = formValues.priceHalfYearly && Number(formValues.priceHalfYearly) > 0
    ? Number(formValues.priceHalfYearly)
    : null;
  const annualPrice = formValues.priceAnnual && Number(formValues.priceAnnual) > 0
    ? Number(formValues.priceAnnual)
    : null;
  const gbMatch = formValues.storage ? String(formValues.storage).match(/\d+/) : null;
  const parsedGb = gbMatch ? Number(gbMatch[0]) : 0;
  const storageLimitBytes = parsedGb > 0 ? String(parsedGb * BYTES_PER_GB) : null;

  const freeTrial = Boolean(formValues.freeTrial ?? false);
  const trialDays = freeTrial && formValues.trialDays !== undefined ? Number(formValues.trialDays) : null;

  return {
    name: formValues.name.trim(),
    currency: 'INR',
    monthlyMinor: String(Math.round(monthlyPrice * 100)),
    halfYearlyMinor: halfPrice !== null ? String(Math.round(halfPrice * 100)) : null,
    yearlyMinor: annualPrice !== null ? String(Math.round(annualPrice * 100)) : null,
    branchLimit: Number(formValues.branches),
    memberLimit: Number(formValues.members),
    adminLimit: formValues.adminUsers !== undefined ? Number(formValues.adminUsers) : null,
    staffLimit: formValues.staffUsers !== undefined ? Number(formValues.staffUsers) : null,
    seatLimit: formValues.seatLimit !== undefined ? Number(formValues.seatLimit) : null,
    lockerLimit: formValues.lockerLimit !== undefined ? Number(formValues.lockerLimit) : null,
    smsCredits: formValues.smsCredits !== undefined ? Number(formValues.smsCredits) : null,
    whatsappCredits: formValues.whatsappCredits !== undefined ? Number(formValues.whatsappCredits) : null,
    storageLimitBytes,
    apiAccess: formValues.apiAccess ?? null,
    exportAccess: formValues.exportAccess ?? null,
    advancedReports: formValues.advancedReports ?? null,
    freeTrial,
    trialDays,
    backupPolicy: formValues.backupPolicy ? toWireBackupPolicy(formValues.backupPolicy) : null,
    supportLevel: formValues.supportLevel ? toWireSupportLevel(formValues.supportLevel) : null,
    tierType: formValues.tierType ? toWireTierType(formValues.tierType) : null,
    isPopular: formValues.isPopular ?? isPopular,
    active: formValues.active ?? true,
  };
}
