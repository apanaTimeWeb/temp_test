// RESPONSIBILITY: Read-only active SaaS plan catalog + live Admin/Manager module entitlement previews for libraries-overview (zero cross-module imports).
// FLOW: LibraryDirectoryQueryService -> SuperadminLibrariesOverviewPlanOptionsRepository -> PostgreSQL (superadmin_saas_plans, superadmin_features_overview_records) + resolvePortalEntitlements

import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';
import { resolvePortalEntitlements, normalizePlanTier } from '@/core/feature-governance/core-feature-entitlement-resolver.js';
import { getPortalCatalog } from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import type { FeatureModuleStateEntry, FeaturePlanTier, FeaturePortalScope } from '@/core/feature-governance/core-feature-entitlement.types.js';
import type { LibraryTx } from '@/core/tenant-registry/repositories/core-library-draft.repository.js';

export interface PlanModulePreviewItem {
  readonly moduleId: string;
  readonly name: string;
  readonly domain: string;
  readonly isCore: boolean;
}

export interface LibraryPlanOptionRecord {
  readonly id: string;
  readonly name: string;
  readonly tierType: string | null;
  readonly normalizedTier: FeaturePlanTier;
  readonly currency: string;
  readonly monthlyMinor: string;
  readonly halfYearlyMinor: string | null;
  readonly yearlyMinor: string | null;
  readonly branchLimit: number | null;
  readonly memberLimit: number | null;
  readonly adminLimit: number | null;
  readonly staffLimit: number | null;
  readonly seatLimit: number | null;
  readonly lockerLimit: number | null;
  readonly freeTrial: boolean;
  readonly trialDays: number | null;
  readonly isPopular: boolean;
  readonly adminModules: Readonly<{
    readonly enabled: readonly PlanModulePreviewItem[];
    readonly locked: readonly PlanModulePreviewItem[];
  }>;
  readonly managerModules: Readonly<{
    readonly enabled: readonly PlanModulePreviewItem[];
    readonly locked: readonly PlanModulePreviewItem[];
  }>;
}

interface PlanDbRow {
  readonly id: string;
  readonly name: string;
  readonly tier_type: string | null;
  readonly currency: string;
  readonly monthly_minor: string;
  readonly half_yearly_minor: string | null;
  readonly yearly_minor: string | null;
  readonly branch_limit: number | null;
  readonly member_limit: number | null;
  readonly admin_limit: number | null;
  readonly staff_limit: number | null;
  readonly seat_limit: number | null;
  readonly locker_limit: number | null;
  readonly free_trial: boolean | null;
  readonly trial_days: number | null;
  readonly is_popular: boolean;
}

interface ModuleStateDbRow {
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

function toScope(raw: string | null | undefined): FeaturePortalScope {
  const upper = String(raw ?? 'BOTH').trim().toUpperCase();
  return upper === 'ADMIN' || upper === 'MANAGER' ? upper : 'BOTH';
}

function buildPortalPreview(
  portal: 'ADMIN' | 'MANAGER',
  planTier: FeaturePlanTier,
  moduleStates: ReadonlyMap<string, FeatureModuleStateEntry>,
) {
  const snap = resolvePortalEntitlements({
    libraryId: 'plan-preview',
    portal,
    planTier,
    subscriptionStatus: 'ACTIVE',
    moduleStates,
    overrides: [],
  });
  const enabled: PlanModulePreviewItem[] = [];
  const locked: PlanModulePreviewItem[] = [];
  for (const entry of getPortalCatalog(portal)) {
    const decision = snap.decisions[entry.moduleId];
    if (!decision || decision.visibility === 'HIDDEN') continue;
    const item = Object.freeze({ moduleId: entry.moduleId, name: entry.name, domain: entry.domain, isCore: entry.isCore });
    if (decision.allowed) enabled.push(item);
    else locked.push(item);
  }
  return Object.freeze({ enabled: Object.freeze(enabled), locked: Object.freeze(locked) });
}

function toNullableInt(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

export class SuperadminLibrariesOverviewPlanOptionsRepository {
  constructor(private readonly db: string) {
    invariant(databaseName(db), 'LIBRARY.DATABASE.INVALID');
  }

  async listActive(tx: LibraryTx): Promise<readonly LibraryPlanOptionRecord[]> {
    invariant(tx.queryRunner?.isTransactionActive === true, 'LIBRARY.TRANSACTION.REQUIRED');
    const identity = (await tx.query(
      "SELECT current_database() AS name, current_setting('transaction_isolation', true) AS isolation",
    )) as Array<{ name?: string; isolation?: string }>;
    invariant(
      Array.isArray(identity) && identity.length === 1 && identity[0]?.name === this.db && identity[0]?.isolation === 'repeatable read',
      'LIBRARY.DATABASE.MISMATCH',
    );

    const planRows = (await tx.query(
      `SELECT id::text AS id, name, tier_type, currency,
              monthly_minor::text AS monthly_minor,
              half_yearly_minor::text AS half_yearly_minor,
              yearly_minor::text AS yearly_minor,
              branch_limit, member_limit, admin_limit, staff_limit, seat_limit, locker_limit,
              free_trial, trial_days, is_popular
       FROM public.superadmin_saas_plans
       WHERE deleted_at IS NULL AND active = TRUE AND current_database() = $1
       ORDER BY monthly_minor ASC, name ASC`,
      [this.db],
    )) as PlanDbRow[];

    const stateRows = (await tx.query(
      `SELECT module_id, portal_scope, parent_module_id, is_core, platform_default,
              starter_plan_allowed, professional_plan_allowed, enterprise_plan_allowed, custom_plan_allowed
       FROM public.superadmin_features_overview_records
       WHERE deleted_at IS NULL`,
    )) as ModuleStateDbRow[];

    const moduleStates = new Map<string, FeatureModuleStateEntry>(
      (Array.isArray(stateRows) ? stateRows : []).map((r) => [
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
          customPlanAllowed: Boolean(r.custom_plan_allowed ?? false),
        },
      ]),
    );

    const results: LibraryPlanOptionRecord[] = [];
    for (const r of Array.isArray(planRows) ? planRows : []) {
      invariant(uuid(r.id) && typeof r.name === 'string' && r.name.trim().length > 0, 'LIBRARY.DIRECTORY.EVIDENCE_INVALID');
      const normalizedTier = normalizePlanTier(r.tier_type ?? r.name);
      results.push(
        Object.freeze({
          id: r.id,
          name: r.name,
          tierType: r.tier_type ?? null,
          normalizedTier,
          currency: String(r.currency ?? 'INR').trim().toUpperCase(),
          monthlyMinor: String(r.monthly_minor),
          halfYearlyMinor: r.half_yearly_minor !== null ? String(r.half_yearly_minor) : null,
          yearlyMinor: r.yearly_minor !== null ? String(r.yearly_minor) : null,
          branchLimit: toNullableInt(r.branch_limit),
          memberLimit: toNullableInt(r.member_limit),
          adminLimit: toNullableInt(r.admin_limit),
          staffLimit: toNullableInt(r.staff_limit),
          seatLimit: toNullableInt(r.seat_limit),
          lockerLimit: toNullableInt(r.locker_limit),
          freeTrial: Boolean(r.free_trial),
          trialDays: toNullableInt(r.trial_days),
          isPopular: Boolean(r.is_popular),
          adminModules: buildPortalPreview('ADMIN', normalizedTier, moduleStates),
          managerModules: buildPortalPreview('MANAGER', normalizedTier, moduleStates),
        }),
      );
    }
    return Object.freeze(results);
  }
}
