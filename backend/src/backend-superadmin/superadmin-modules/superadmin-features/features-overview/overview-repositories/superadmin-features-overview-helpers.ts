// RESPONSIBILITY: Pure row mapper, UUID helper, filter helper, and PG error translation for features-overview repositories.
// FLOW: overview repositories -> superadmin-features-overview-helpers.ts

import {
  SuperadminFeaturesOverviewConflictException,
  SuperadminFeaturesOverviewInternalException,
  SuperadminFeaturesOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import type { PlatformModuleStateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface PlatformModuleStateRow {
  readonly module_id: string;
  readonly module_key: string;
  readonly name: string;
  readonly description: string;
  readonly category: PlatformModuleStateRecord['category'];
  readonly min_plan_tier: PlatformModuleStateRecord['minPlanTier'];
  readonly portal_scope?: PlatformModuleStateRecord['portalScope'] | null;
  readonly parent_module_id?: string | null;
  readonly is_core?: boolean | null;
  readonly api_endpoints: readonly string[] | string;
  readonly platform_default: boolean;
  readonly starter_plan_allowed: boolean;
  readonly professional_plan_allowed: boolean;
  readonly enterprise_plan_allowed: boolean;
  readonly custom_plan_allowed?: boolean | null;
  readonly updated_at: Date | string;
}

export interface FeatureGovernanceAuditContext {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly eventType: string;
  readonly payload?: Record<string, unknown>;
}

export function toNullableUuid(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export function mapPlatformModuleRow(row: PlatformModuleStateRow): PlatformModuleStateRecord {
  let endpoints: readonly string[] = [];
  if (typeof row.api_endpoints === 'string') {
    try {
      const parsed = JSON.parse(row.api_endpoints) as unknown;
      if (!Array.isArray(parsed)) {
        throw new SuperadminFeaturesOverviewInternalException('FEATURES.OVERVIEW.CORRUPT_ENDPOINTS', `Corrupt api_endpoints JSON for module ${row.module_id}.`);
      }
      endpoints = parsed as readonly string[];
    } catch (err) {
      if (err instanceof SuperadminFeaturesOverviewInternalException) throw err;
      throw new SuperadminFeaturesOverviewInternalException('FEATURES.OVERVIEW.CORRUPT_ENDPOINTS', `Corrupt api_endpoints JSON for module ${row.module_id}.`);
    }
  } else if (Array.isArray(row.api_endpoints)) {
    endpoints = row.api_endpoints;
  }
  return {
    moduleId: row.module_id,
    key: row.module_key,
    name: row.name,
    description: row.description,
    category: row.category,
    minPlanTier: row.min_plan_tier,
    portalScope: row.portal_scope === 'ADMIN' || row.portal_scope === 'MANAGER' ? row.portal_scope : 'BOTH',
    parentModuleId: row.parent_module_id ?? null,
    isCore: Boolean(row.is_core),
    apiEndpoints: endpoints,
    platformDefault: Boolean(row.platform_default),
    starterPlanAllowed: Boolean(row.starter_plan_allowed),
    professionalPlanAllowed: Boolean(row.professional_plan_allowed),
    enterprisePlanAllowed: Boolean(row.enterprise_plan_allowed),
    customPlanAllowed: Boolean(row.custom_plan_allowed ?? row.is_core ?? false),
    isPersisted: true,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function filterOverviewRows(
  rows: readonly PlatformModuleStateRecord[],
  filters: { search?: string; category?: string; portalScope?: string },
): readonly PlatformModuleStateRecord[] {
  const search = filters.search?.trim().toLowerCase() ?? '';
  const category = filters.category?.trim().toLowerCase() ?? '';
  const portalScope = filters.portalScope?.trim().toUpperCase() ?? '';
  return rows.filter((mod) => {
    if (search && !`${mod.moduleId} ${mod.key} ${mod.name} ${mod.description}`.toLowerCase().includes(search)) return false;
    if (category && category !== 'all' && mod.category !== category) return false;
    if (portalScope && portalScope !== 'ALL' && (mod.portalScope ?? 'BOTH') !== portalScope) return false;
    return true;
  });
}

export function mapOverviewPgError(error: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (
    error instanceof SuperadminFeaturesOverviewInternalException ||
    error instanceof SuperadminFeaturesOverviewConflictException ||
    error instanceof SuperadminFeaturesOverviewValidationException
  ) {
    throw error;
  }
  const pgCode =
    (error as { code?: unknown; driverError?: { code?: unknown } } | null)?.code ??
    (error as { driverError?: { code?: unknown } } | null)?.driverError?.code;
  if (pgCode === '23505') throw new SuperadminFeaturesOverviewConflictException('FEATURES.OVERVIEW.DUPLICATE_KEY', 'A platform feature module with the same ID already exists.');
  if (pgCode === '22P02') throw new SuperadminFeaturesOverviewValidationException('Invalid identifier or value syntax for features overview query.', 'FEATURES.OVERVIEW.INVALID_INPUT_SYNTAX');
  throw new SuperadminFeaturesOverviewInternalException(fallbackCode, fallbackMessage);
}

export function formatFeaturesZodIssues(error: { issues?: ReadonlyArray<{ path?: ReadonlyArray<PropertyKey>; message?: string }> }): string {
  const parts = (error.issues ?? []).slice(0, 5).map((issue) => {
    const field = (issue.path ?? []).map(String).filter(Boolean).join('.');
    return field ? `${field}: ${issue.message ?? 'Invalid value'}` : (issue.message ?? 'Invalid value');
  });
  return parts.length > 0 ? parts.join('; ') : 'Invalid features overview request payload.';
}
