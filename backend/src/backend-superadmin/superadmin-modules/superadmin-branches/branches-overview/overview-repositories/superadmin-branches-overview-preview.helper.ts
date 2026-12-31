// RESPONSIBILITY: Pure mapping and entitlement preview helper for branches-overview library lookup (Rule 75 extract, zero I/O).
// FLOW: SuperadminBranchesOverviewSearchRepository -> superadmin-branches-overview-preview.helper.ts -> resolvePortalEntitlements

import { normalizeSubscriptionStatus, resolvePortalEntitlements } from '@/core/feature-governance/core-feature-entitlement-resolver.js';
import { getPortalCatalog } from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import type { FeatureModuleStateEntry, FeatureOverrideEntry, FeaturePlanTier, FeaturePortalScope } from '@/core/feature-governance/core-feature-entitlement.types.js';

import type { BranchLookupModulePreviewItemDto, SuperadminBranchesOverviewLibraryLookupItemDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-library-lookup-response.dto.js';

export interface BranchLookupModuleStateRow {
  readonly module_id: string;
  readonly portal_scope?: string | null;
  readonly parent_module_id?: string | null;
  readonly is_core?: boolean | null;
  readonly platform_default: boolean;
  readonly starter_plan_allowed: boolean;
  readonly professional_plan_allowed: boolean;
  readonly enterprise_plan_allowed: boolean;
  readonly custom_plan_allowed?: boolean | null;
}

export interface BranchLookupOverrideRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly branch_id?: string | null;
  readonly portal_scope?: string | null;
  readonly module_id: string;
  readonly override_status: FeatureOverrideEntry['overrideStatus'];
  readonly expires_at?: string | null;
  readonly updated_at: Date | string;
}

function toScope(raw: string | null | undefined): FeaturePortalScope {
  const upper = String(raw ?? 'BOTH').trim().toUpperCase();
  return upper === 'ADMIN' || upper === 'MANAGER' ? upper : 'BOTH';
}

export function toNullableInt(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

export function mapBranchLookupModuleStates(rows: readonly BranchLookupModuleStateRow[]): ReadonlyMap<string, FeatureModuleStateEntry> {
  return new Map<string, FeatureModuleStateEntry>(
    rows.map((r) => [
      String(r.module_id),
      {
        moduleId: String(r.module_id),
        portalScope: toScope(r.portal_scope),
        parentModuleId: r.parent_module_id ?? null,
        isCore: Boolean(r.is_core),
        platformDefault: Boolean(r.platform_default),
        starterPlanAllowed: Boolean(r.starter_plan_allowed),
        professionalPlanAllowed: Boolean(r.professional_plan_allowed),
        enterprisePlanAllowed: Boolean(r.enterprise_plan_allowed),
        customPlanAllowed: Boolean(r.custom_plan_allowed ?? r.is_core ?? false),
      },
    ]),
  );
}

export function groupBranchLookupOverrides(rows: readonly BranchLookupOverrideRow[]): ReadonlyMap<string, readonly FeatureOverrideEntry[]> {
  const grouped = new Map<string, FeatureOverrideEntry[]>();
  for (const r of rows) {
    const tenantId = String(r.tenant_id);
    const entry: FeatureOverrideEntry = {
      id: String(r.id),
      tenantId,
      branchId: r.branch_id ?? null,
      portalScope: toScope(r.portal_scope),
      moduleId: String(r.module_id),
      overrideStatus: r.override_status,
      expiresAt: r.expires_at ?? null,
      updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
    };
    const bucket = grouped.get(tenantId);
    if (bucket) bucket.push(entry);
    else grouped.set(tenantId, [entry]);
  }
  return grouped;
}

export function buildBranchLookupPortalPreview(input: {
  readonly libraryId: string;
  readonly portal: 'ADMIN' | 'MANAGER';
  readonly planTier: FeaturePlanTier;
  readonly subscriptionStatus: string;
  readonly subscriptionExpired: boolean;
  readonly librarySuspended: boolean;
  readonly moduleStates: ReadonlyMap<string, FeatureModuleStateEntry>;
  readonly overrides: readonly FeatureOverrideEntry[];
}): SuperadminBranchesOverviewLibraryLookupItemDto['adminModules'] {
  const snap = resolvePortalEntitlements({
    ...input,
    subscriptionStatus: normalizeSubscriptionStatus(input.subscriptionStatus),
  });
  const enabled: BranchLookupModulePreviewItemDto[] = [];
  const locked: BranchLookupModulePreviewItemDto[] = [];
  for (const entry of getPortalCatalog(input.portal)) {
    const decision = snap.decisions[entry.moduleId];
    if (!decision || decision.visibility === 'HIDDEN') continue;
    const item = Object.freeze({ moduleId: entry.moduleId, name: entry.name, domain: entry.domain, isCore: entry.isCore });
    if (decision.allowed) enabled.push(item);
    else locked.push(item);
  }
  return Object.freeze({ enabled: Object.freeze(enabled), locked: Object.freeze(locked) });
}
