// RESPONSIBILITY: Typed API client for libraries_profile_configuration wired to backend /api/v1/superadmin/libraries/profile.
// FLOW: Feature caller -> superadmin_libraries_profile_configuration.api.ts -> apiFetch -> backend LibraryProfile controllers
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/config/superadmin_libraries_profile_configuration.url_config';

export const SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API,
} as const;

export async function fetchLibraryProfile(): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.getProfile, { method: 'GET' });
}

export async function updateLibraryProfile(
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.updateProfile, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function changeLibraryProfilePassword(
  payload: { currentPassword: string; newPassword: string },
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<ApiResponse<unknown>>(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.changePassword, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}
