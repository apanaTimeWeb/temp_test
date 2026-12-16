// RESPONSIBILITY: Define the typed and Zod-validated API boundary for users roles permissions and user security controls.
// FLOW: Feature caller -> superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api.ts -> apiFetch -> backend controller.

import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_API } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/config/superadmin_users_roles_permissions.url_config';
import {
  SuperadminRoleRecordResponseSchema,
  SuperadminRolesSummaryResponseSchema,
  SuperadminSecurityUsersSummarySchema,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/schemas/superadmin_users_roles_permissions.schema';

export const SUPERADMIN_USERS_ROLES_PERMISSIONS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_USERS_ROLES_PERMISSIONS_API,
} as const;

export interface FetchRolesFilters {
  search?: string;
  roleCategory?: string;
  page?: number;
  limit?: number;
}

export interface FetchSecurityUsersFilters {
  search?: string;
  status?: 'all' | 'active' | 'locked';
  page?: number;
  limit?: number;
}

function buildQueryUrl(base: string, params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim().length > 0) {
      qs.set(k, String(v));
    }
  }
  const encoded = qs.toString();
  return encoded ? `${base}?${encoded}` : base;
}

function toApiEnvelope(res: unknown): ApiResponse<unknown> {
  if (res && typeof res === 'object' && 'success' in res) {
    return res as ApiResponse<unknown>;
  }
  return {
    success: true,
    data: res,
    message: 'OK',
    requestId: '',
  } as ApiResponse<unknown>;
}

export async function fetchRolesAndPermissions(filters: FetchRolesFilters = {}): Promise<ApiResponse<unknown>> {
  const url = buildQueryUrl(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.LIST, {
    search: filters.search,
    roleCategory: filters.roleCategory && filters.roleCategory !== 'all' ? filters.roleCategory : undefined,
    page: filters.page,
    limit: filters.limit,
  });
  const res = toApiEnvelope(await apiFetch<unknown>(url));
  if (res.success && res.data && typeof res.data === 'object' && !Array.isArray(res.data)) {
    const obj = res.data as Record<string, unknown>;
    if (Array.isArray(obj.items)) {
      const validItems = obj.items
        .map((item) => SuperadminRoleRecordResponseSchema.safeParse(item))
        .filter((p) => p.success)
        .map((p) => p.data);
      const parsedSummary = SuperadminRolesSummaryResponseSchema.safeParse(obj.summary);
      return {
        ...res,
        data: {
          ...obj,
          items: validItems,
          summary: parsedSummary.success ? parsedSummary.data : obj.summary,
        },
      };
    }
  }
  return res;
}

export async function createRole(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return toApiEnvelope(
    await apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.CREATE_ROLE, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
      body: JSON.stringify(payload),
    }),
  );
}

export async function updateRoleMatrix(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return toApiEnvelope(
    await apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.UPDATE_MATRIX, {
      method: 'PUT',
      headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
      body: JSON.stringify(payload),
    }),
  );
}

export async function deleteRole(
  roleKey: string,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return toApiEnvelope(
    await apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.DELETE_ROLE(roleKey), {
      method: 'DELETE',
      headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    }),
  );
}

export async function fetchSecurityAccountUsers(filters: FetchSecurityUsersFilters = {}): Promise<ApiResponse<unknown>> {
  const url = buildQueryUrl(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.USERS_DIRECTORY, {
    search: filters.search,
    status: filters.status && filters.status !== 'all' ? filters.status : undefined,
    page: filters.page,
    limit: filters.limit,
  });
  const res = toApiEnvelope(await apiFetch<unknown>(url));
  if (res.success && res.data && typeof res.data === 'object' && !Array.isArray(res.data)) {
    const obj = res.data as Record<string, unknown>;
    const parsedSummary = SuperadminSecurityUsersSummarySchema.safeParse(obj.summary);
    if (parsedSummary.success) {
      return {
        ...res,
        data: {
          ...obj,
          summary: parsedSummary.data,
        },
      };
    }
  }
  return res;
}

export async function lockSecurityAccount(
  payload: { userId: string; locked?: boolean; reason: string },
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.LOCK_ACCOUNT, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function grantSecurityTempElevation(
  payload: { userId: string; elevatedRole: string; durationHours: number; justification: string },
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.TEMP_ELEVATION, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function triggerSecurityPasswordReset(
  payload: { userId: string },
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.PASSWORD_RESET, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function resetSecurityUserMfa(
  payload: { userId: string },
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.RESET_MFA, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function revokeSecurityUserSession(
  payload: { userId: string; sessionId: string },
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.REVOKE_SESSION, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function revokeAllSecurityUserSessions(
  payload: { userId: string },
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.REVOKE_ALL_SESSIONS, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}
