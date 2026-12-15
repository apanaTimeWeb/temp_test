// RESPONSIBILITY: Define the typed API/query boundary for settings branding.
// FLOW: Feature caller -> superadmin_settings/settings_branding/api/superadmin_settings_branding.api.ts -> apiFetch -> backend controller.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SETTINGS_BRANDING_API } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/config/superadmin_settings_branding.url_config';

export const SUPERADMINSYSTEMBRANDING_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SETTINGS_BRANDING_API,
} as const;

export async function fetchBrandingSettings(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SETTINGS_BRANDING_API.GET);
}

export async function updateBrandingSettings(
  payload: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SETTINGS_BRANDING_API.UPDATE, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
}
