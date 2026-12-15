// RESPONSIBILITY: Define the typed API/query boundary for settings library configuration.
// FLOW: Feature caller -> superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/config/settings_library_configuration.url_config';

export const SUPERADMINSYSTEMSETTINGS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API,
} as const;

export async function fetchLibraryConfigurationSettings(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API.GET);
}

export async function updateLibraryConfigurationSettings(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API.UPDATE, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}

export async function testLibraryConfigurationConnection(
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API.TEST_CONNECTION, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify({}),
  });
}
