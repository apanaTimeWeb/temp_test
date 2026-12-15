// RESPONSIBILITY: Define the typed API/query boundary for users directory.
// FLOW: Feature caller -> superadmin_users/users_directory/api/superadmin_users_directory.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_USERS_DIRECTORY_API } from '@/app/frontend_superadmin/superadmin_users/users_directory/config/superadmin_users_directory.url_config';

export const SUPERADMIN_USERS_DIRECTORY_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_USERS_DIRECTORY_API,
} as const;

export interface SuperadminDirectoryUserDto {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: 'SuperAdmin' | 'Admin' | 'Manager' | string;
  readonly status?: string;
}

export async function fetchUsersDirectory(query?: { search?: string }): Promise<ApiResponse<unknown>> {
  const params = new URLSearchParams();
  if (query?.search) params.set('search', query.search);
  const qs = params.toString();
  return apiFetch<unknown>(`${SUPERADMIN_USERS_DIRECTORY_API.LIST}${qs ? `?${qs}` : ''}`);
}

export async function fetchUsersDirectoryLibraries(search?: string): Promise<ApiResponse<unknown>> {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  params.set('limit', '100');
  params.set('page', '1');
  const qs = params.toString();
  return apiFetch<unknown>(`${SUPERADMIN_USERS_DIRECTORY_API.LIBRARIES_LIST}${qs ? `?${qs}` : ''}`);
}

export async function createDirectoryUser(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<SuperadminDirectoryUserDto>> {
  return apiFetch<SuperadminDirectoryUserDto>(SUPERADMIN_USERS_DIRECTORY_API.CREATE, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function dispatchDirectoryUserWhatsapp(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_USERS_DIRECTORY_API.WHATSAPP_DISPATCH, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function updateDirectoryUser(
  id: string,
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<SuperadminDirectoryUserDto>> {
  return apiFetch<SuperadminDirectoryUserDto>(SUPERADMIN_USERS_DIRECTORY_API.UPDATE(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function updateDirectoryUserStatus(
  id: string,
  status: 'Active' | 'Suspended',
  idempotencyKey?: string,
): Promise<ApiResponse<SuperadminDirectoryUserDto>> {
  return apiFetch<SuperadminDirectoryUserDto>(SUPERADMIN_USERS_DIRECTORY_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify({ status }),
  });
}
