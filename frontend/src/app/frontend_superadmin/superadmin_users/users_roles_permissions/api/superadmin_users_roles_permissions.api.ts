// RESPONSIBILITY: Define the typed API/query boundary for users roles permissions.
// FLOW: Feature caller -> superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api.ts -> apiFetch -> backend controller.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_API } from '../config/superadmin_users_roles_permissions.url_config';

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
    headers: { 'Idempotency-Key': idempotencyKey ?? crypto.randomUUID() },
    body: JSON.stringify(payload),
  });
}

export async function updateRoleMatrix(payload: Record<string, unknown>): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.UPDATE_MATRIX, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
