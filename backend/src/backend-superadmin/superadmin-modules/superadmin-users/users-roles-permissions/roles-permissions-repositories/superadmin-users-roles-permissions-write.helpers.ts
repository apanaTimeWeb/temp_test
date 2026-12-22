// RESPONSIBILITY: Types, pure row hydration, escaping, audit metadata normalization, and PG error translation for users-roles-permissions (no DB I/O).
// FLOW: SuperadminUsersRolesPermissionsWriteRepository -> superadmin-users-roles-permissions-write.helpers.ts

import { isIP } from 'node:net';

import {
  SuperadminUsersRolesPermissionsConflictException,
  SuperadminUsersRolesPermissionsForbiddenException,
  SuperadminUsersRolesPermissionsInternalException,
  SuperadminUsersRolesPermissionsNotFoundException,
  SuperadminUsersRolesPermissionsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-exceptions/superadmin-users-roles-permissions-exceptions.js';

export type RoleCategory = 'internal_platform' | 'tenant_library' | 'custom_staff';
export type RoleAccessScope = 'platform_wide' | 'tenant_all_branches' | 'single_branch' | 'custom_scope';

export interface RoleDefinitionRecord {
  readonly roleKey: string;
  readonly name: string;
  readonly roleCategory: RoleCategory;
  readonly scope: RoleAccessScope;
  readonly description: string;
  readonly userCount: number;
  readonly isSystemRole: boolean;
  readonly temporaryExpiryAllowed: boolean;
  readonly permissions: Record<string, Record<string, boolean>>;
  readonly updatedAt: string;
}

export interface RolesPermissionsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface RolesListFilters {
  readonly search?: string;
  readonly roleCategory?: string;
  readonly page: number;
  readonly limit: number;
}

export interface RolesListKpiSummary {
  readonly totalRoles: number;
  readonly platformRoles: number;
  readonly tenantRoles: number;
}

export interface SecurityUsersListFilters {
  readonly search?: string;
  readonly status?: 'all' | 'active' | 'locked';
  readonly page: number;
  readonly limit: number;
}

export interface SecurityUsersKpiSummary {
  readonly totalAccounts: number;
  readonly lockedAccounts: number;
  readonly mfaEnabledCount: number;
}

export interface RolesPermissionsRepositoryPort {
  findAllAsync(): Promise<RoleDefinitionRecord[]>;
  listPaginatedAsync(filters: RolesListFilters): Promise<{
    items: RoleDefinitionRecord[]; total: number; page: number; limit: number; summary: RolesListKpiSummary;
  }>;
  findByKeyAsync(roleKey: string): Promise<RoleDefinitionRecord | undefined>;
  saveWithAuditAsync(params: {
    record: RoleDefinitionRecord; actor: RolesPermissionsActorContext; operation: 'ROLE_CREATED' | 'ROLE_PERMISSIONS_UPDATED';
  }): Promise<RoleDefinitionRecord>;
  softDeleteWithAuditAsync(roleKey: string, actor: RolesPermissionsActorContext): Promise<boolean>;
  listUsersPaginatedAsync(filters: SecurityUsersListFilters): Promise<{
    items: Record<string, unknown>[]; total: number; page: number; limit: number; summary: SecurityUsersKpiSummary;
  }>;
}

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const ROLE_DIRECTORY_COLUMNS = `role_key, name, role_category, scope, description, user_count, is_system_role, temporary_expiry_allowed, permissions, updated_at`;

export const ROLES_SUMMARY_SQL = `SELECT COUNT(*)::int AS total_roles,
  COUNT(*) FILTER (WHERE role_category = 'internal_platform')::int AS platform_roles,
  COUNT(*) FILTER (WHERE role_category IN ('tenant_library', 'custom_staff'))::int AS tenant_roles
FROM public.superadmin_users_roles_records WHERE deleted_at IS NULL`;

export const LIVE_USER_COUNT_SQL = `COALESCE((
  SELECT COUNT(DISTINCT rua.user_id)::int FROM public.roles core_r
  JOIN public.role_user_assignments rua ON rua.role_id = core_r.id AND rua.deleted_at IS NULL
  WHERE core_r.deleted_at IS NULL AND (lower(core_r.name) = lower(COALESCE(NULLIF(rec.name, ''), rec.role_key)) OR regexp_replace(upper(core_r.name), '[^A-Z0-9]+', '_', 'g') = rec.role_key)
), rec.user_count)`;

export function escapeRolesLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function normalizeRolesAuditMeta(actor: RolesPermissionsActorContext): {
  requestId: string | null; actorRole: string; ipAddress: string | null;
} {
  const actorRole = actor.roleId?.trim() ?? '';
  if (!actorRole) throw new SuperadminUsersRolesPermissionsForbiddenException('USERS.ROLES.ROLE_MISSING');
  const requestId = actor.requestId && UUID_REGEX.test(actor.requestId) ? actor.requestId : null;
  const ipCandidate = actor.ipAddress?.trim() || '';
  const ipAddress = ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

export function hydrateRoleRow(raw: Record<string, unknown>, liveCount?: number): RoleDefinitionRecord {
  const roleKey = String(raw.role_key ?? raw.roleKey ?? '');
  const catRaw = String(raw.role_category ?? raw.roleCategory ?? 'custom_staff');
  const roleCategory: RoleCategory = catRaw === 'internal_platform' || catRaw === 'tenant_library' ? catRaw : 'custom_staff';
  const scopeRaw = String(raw.scope ?? 'single_branch');
  const scope: RoleAccessScope = scopeRaw === 'platform_wide' || scopeRaw === 'tenant_all_branches' || scopeRaw === 'custom_scope' ? scopeRaw : 'single_branch';
  const updatedRaw = raw.updated_at ?? raw.updatedAt;
  return {
    roleKey,
    name: String(raw.name || roleKey),
    roleCategory,
    scope,
    description: String(raw.description ?? ''),
    userCount: typeof liveCount === 'number' ? liveCount : Number(raw.user_count ?? raw.userCount ?? 0),
    isSystemRole: Boolean(raw.is_system_role ?? raw.isSystemRole ?? false),
    temporaryExpiryAllowed: Boolean(raw.temporary_expiry_allowed ?? raw.temporaryExpiryAllowed ?? true),
    permissions: raw.permissions && typeof raw.permissions === 'object' ? (raw.permissions as Record<string, Record<string, boolean>>) : {},
    updatedAt: updatedRaw instanceof Date ? updatedRaw.toISOString() : String(updatedRaw ?? new Date().toISOString()),
  };
}

export function mapRolesPgError(error: unknown, fallbackCode: string): never {
  if (
    error instanceof SuperadminUsersRolesPermissionsInternalException ||
    error instanceof SuperadminUsersRolesPermissionsValidationException ||
    error instanceof SuperadminUsersRolesPermissionsConflictException ||
    error instanceof SuperadminUsersRolesPermissionsForbiddenException ||
    error instanceof SuperadminUsersRolesPermissionsNotFoundException
  ) {
    throw error;
  }
  const raw = error as { code?: unknown; driverError?: { code?: unknown } } | null;
  const code = typeof raw === 'object' && raw !== null ? String(raw.code ?? raw.driverError?.code ?? '') : '';
  if (code === '22P02') throw new SuperadminUsersRolesPermissionsValidationException('USERS.ROLES.INVALID_INPUT_FORMAT');
  if (code === '23505') throw new SuperadminUsersRolesPermissionsConflictException('USERS.ROLES.CONFLICT');
  if (code === '23503') throw new SuperadminUsersRolesPermissionsValidationException('USERS.ROLES.INVALID_REFERENCE');
  throw new SuperadminUsersRolesPermissionsInternalException(fallbackCode);
}
