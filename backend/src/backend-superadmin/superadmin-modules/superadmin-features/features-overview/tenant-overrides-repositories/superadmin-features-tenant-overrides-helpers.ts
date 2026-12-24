// RESPONSIBILITY: Pure row mapper, UUID helper, and PG error translation for features-tenant-overrides repositories.
// FLOW: SuperadminFeaturesTenantOverridesSearchRepository -> superadmin-features-tenant-overrides-helpers.ts

import {
  SuperadminTenantOverridesConflictException,
  SuperadminTenantOverridesInternalException,
  SuperadminTenantOverridesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-exceptions/superadmin-features-tenant-overrides-exceptions.js';
import type { TenantModuleOverrideRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface TenantOverrideRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly tenant_name: string;
  readonly branch_id: string | null;
  readonly branch_name: string | null;
  readonly portal_scope?: TenantModuleOverrideRecord['portalScope'] | null;
  readonly module_id: string;
  readonly module_name: string;
  readonly override_status: TenantModuleOverrideRecord['overrideStatus'];
  readonly reason: string;
  readonly updated_at: Date | string;
  readonly updated_by: string;
  readonly expires_at: string | null;
}

export interface TenantOverrideAuditContext {
  readonly actorId: string;
  readonly actorRole: string;
}

export function toNullableUuid(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export function mapTenantOverrideRow(row: TenantOverrideRow): TenantModuleOverrideRecord {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    tenantName: row.tenant_name,
    ...(row.branch_id != null ? { branchId: row.branch_id } : {}),
    ...(row.branch_name != null ? { branchName: row.branch_name } : {}),
    portalScope: row.portal_scope === 'ADMIN' || row.portal_scope === 'MANAGER' ? row.portal_scope : 'BOTH',
    moduleId: row.module_id,
    moduleName: row.module_name,
    overrideStatus: row.override_status,
    reason: row.reason,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    updatedBy: row.updated_by,
    ...(row.expires_at != null ? { expiresAt: row.expires_at } : {}),
  };
}

export function mapTenantOverridePgError(error: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (
    error instanceof SuperadminTenantOverridesInternalException ||
    error instanceof SuperadminTenantOverridesConflictException ||
    error instanceof SuperadminTenantOverridesValidationException
  ) {
    throw error;
  }
  const pgCode =
    (error as { code?: unknown; driverError?: { code?: unknown } } | null)?.code ??
    (error as { driverError?: { code?: unknown } } | null)?.driverError?.code;
  if (pgCode === '23505') throw new SuperadminTenantOverridesConflictException('FEATURES.TENANT_OVERRIDES.DUPLICATE_KEY', 'A tenant override with the same ID already exists.');
  if (pgCode === '22P02') throw new SuperadminTenantOverridesValidationException('Invalid identifier or value syntax for tenant overrides query.', 'FEATURES.TENANT_OVERRIDES.INVALID_INPUT_SYNTAX');
  throw new SuperadminTenantOverridesInternalException(fallbackCode, fallbackMessage);
}

export function formatTenantOverrideZodIssues(error: { issues?: ReadonlyArray<{ path?: ReadonlyArray<PropertyKey>; message?: string }> }): string {
  const parts = (error.issues ?? []).slice(0, 5).map((issue) => {
    const field = (issue.path ?? []).map(String).filter(Boolean).join('.');
    return field ? `${field}: ${issue.message ?? 'Invalid value'}` : (issue.message ?? 'Invalid value');
  });
  return parts.length > 0 ? parts.join('; ') : 'Invalid tenant override request payload.';
}
