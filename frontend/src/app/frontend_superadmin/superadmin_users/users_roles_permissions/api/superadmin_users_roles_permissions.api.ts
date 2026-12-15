// RESPONSIBILITY: Define the typed API/query boundary for users roles permissions.
// FLOW: Feature caller -> superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_API } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/config/superadmin_users_roles_permissions.url_config';

export const SUPERADMIN_USERS_ROLES_PERMISSIONS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_USERS_ROLES_PERMISSIONS_API,
} as const;

export async function fetchRolesAndPermissions(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.LIST);
}

export async function createRole(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.CREATE_ROLE, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function updateRoleMatrix(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.UPDATE_MATRIX, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function deleteRole(
  roleKey: string,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.DELETE_ROLE(roleKey), {
    method: 'DELETE',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
  });
}

export async function fetchSecurityAccountUsers(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.USERS_DIRECTORY);
}

export async function lockSecurityAccount(
  payload: { userId: string; reason: string },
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
