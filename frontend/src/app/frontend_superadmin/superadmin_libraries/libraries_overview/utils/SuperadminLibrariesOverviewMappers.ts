// RESPONSIBILITY: Pure DTO normalization and mutation payload builders for libraries_overview (Strict WET).
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';
import type { LibraryCreateBillingCycle } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

export interface CreateLibraryOrganizationPayload {
  legalBusinessName: string | null;
  ownerName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  state: string | null;
  postalCode: string | null;
  countryCode: string | null;
  timezone: string;
  taxRegistrationNumber: string | null;
  websiteUrl: string | null;
}

export interface CreateLibraryInput {
  code?: string;
  name: string;
  city: string;
  status?: 'DRAFT' | 'ACTIVE' | 'TRIAL' | 'MAINTENANCE' | 'SUSPENDED';
  planId?: string;
  billingCycle?: LibraryCreateBillingCycle;
  isTrial?: boolean;
  couponCode?: string;
  organization?: CreateLibraryOrganizationPayload;
}

export const readLibraryRevision = (lib?: SuperadminLibrariesLibrary): number | undefined => {
  const rev = lib && (lib as unknown as { revision?: unknown }).revision;
  return typeof rev === 'number' ? rev : undefined;
};

export function normalizeDirectoryRow(raw: Record<string, unknown>): SuperadminLibrariesLibrary {
  const upperStatus = String(raw.status ?? '').trim().toUpperCase();
  const status: SuperadminLibrariesLibrary['status'] =
    upperStatus === 'ACTIVE'
      ? 'Active'
      : upperStatus === 'TRIAL'
        ? 'Trial'
        : upperStatus === 'SUSPENDED'
          ? 'Suspended'
          : upperStatus === 'DRAFT'
            ? 'Draft'
            : 'Maintenance';
  const rawPlan = raw.plan;
  const rawPlanStr = (
    rawPlan && typeof rawPlan === 'object'
      ? String((rawPlan as { tier?: unknown; name?: unknown }).tier ?? (rawPlan as { name?: unknown }).name ?? '')
      : String(rawPlan ?? '')
  ).trim().toUpperCase();
  const plan: SuperadminLibrariesLibrary['plan'] = !rawPlanStr
    ? 'Unassigned'
    : rawPlanStr.includes('ENTERPRISE')
      ? 'Enterprise'
      : rawPlanStr.includes('PRO')
        ? 'Pro'
        : 'Starter';
  return {
    ...(raw as unknown as SuperadminLibrariesLibrary),
    id: String(raw.id ?? ''),
    ...(typeof raw.code === 'string' ? { code: raw.code } : {}),
    ...(typeof raw.city === 'string' ? { city: raw.city } : {}),
    ...(typeof raw.revision === 'number' ? { revision: raw.revision } : {}),
    name: String(raw.name ?? ''),
    location: String(raw.location ?? raw.city ?? ''),
    owner: typeof raw.owner === 'string' ? raw.owner : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    phone: typeof raw.phone === 'string' ? raw.phone : '',
    gstNumber: typeof raw.gstNumber === 'string' ? raw.gstNumber : '',
    plan,
    status,
    branches: Number.isFinite(Number(raw.branches)) ? Number(raw.branches) : 0,
    students: Number.isFinite(Number(raw.students)) ? Number(raw.students) : 0,
    revenue: Number.isFinite(Number(raw.revenue)) ? Number(raw.revenue) : 0,
    joinedAt: String(raw.joinedAt ?? ''),
    nextRenewal: typeof raw.nextRenewal === 'string' ? raw.nextRenewal : '',
  };
}

function nullIfBlank(val: string | null | undefined): string | null {
  const trimmed = typeof val === 'string' ? val.trim() : '';
  return trimmed.length > 0 ? trimmed : null;
}

export function buildCreateLibraryPayload(input: CreateLibraryInput): Record<string, unknown> {
  const name = input.name.trim().slice(0, 120);
  const city = input.city.trim().slice(0, 120);
  if (name.length < 2) throw new Error('Library name must be at least 2 characters');
  if (city.length < 2) throw new Error('City / location must be at least 2 characters');

  const payload: Record<string, unknown> = { name, city };
  if (typeof input.code === 'string' && input.code.trim().length > 0) {
    payload.code = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  }
  if (input.status) payload.status = input.status;
  if (input.planId) payload.planId = input.planId;
  if (input.billingCycle) payload.billingCycle = input.billingCycle;
  if (typeof input.isTrial === 'boolean') payload.isTrial = input.isTrial;
  if (typeof input.couponCode === 'string' && input.couponCode.trim().length > 0) {
    payload.couponCode = input.couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  }
  if (input.organization) {
    const o = input.organization;
    payload.organization = {
      legalBusinessName: nullIfBlank(o.legalBusinessName),
      ownerName: nullIfBlank(o.ownerName),
      contactEmail: nullIfBlank(o.contactEmail),
      contactPhone: nullIfBlank(o.contactPhone),
      address: nullIfBlank(typeof o.address === 'string' ? o.address.replace(/\r\n?/g, '\n') : o.address),
      state: nullIfBlank(o.state),
      postalCode: nullIfBlank(o.postalCode),
      countryCode: nullIfBlank(o.countryCode)?.toUpperCase().slice(0, 2) ?? null,
      timezone: nullIfBlank(o.timezone) ?? 'Asia/Kolkata',
      taxRegistrationNumber: nullIfBlank(o.taxRegistrationNumber)?.toUpperCase() ?? null,
      websiteUrl: nullIfBlank(o.websiteUrl),
    };
  }
  return payload;
}

export function buildLibrarySettingsPayload(updates: Partial<SuperadminLibrariesLibrary>): Record<string, unknown> {
  const isFlagsOnly = updates.adminPanelEnabled !== undefined || updates.managerModules !== undefined;
  const payload: Record<string, unknown> = {
    ...(updates.adminPanelEnabled !== undefined ? { adminPanelEnabled: Boolean(updates.adminPanelEnabled) } : {}),
    ...(updates.managerModules !== undefined ? { managerModules: updates.managerModules } : {}),
  };
  if (isFlagsOnly) return payload;
  if (updates.name !== undefined && updates.name.trim()) payload.name = updates.name.trim();
  const cityVal = (updates.city ?? updates.location)?.split(',')[0]?.trim();
  if (cityVal) payload.city = cityVal;
  if (updates.owner !== undefined) payload.ownerName = nullIfBlank(updates.owner);
  if (updates.email !== undefined) payload.contactEmail = nullIfBlank(updates.email);
  if (updates.phone !== undefined) payload.contactPhone = nullIfBlank(updates.phone);
  if (updates.gstNumber !== undefined) payload.taxRegistrationNumber = nullIfBlank(updates.gstNumber);
  return payload;
}
