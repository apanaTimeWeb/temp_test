// RESPONSIBILITY: Define the typed API/query boundary for settings general with canonical envelope contracts and idempotency.
// FLOW: Feature caller -> superadmin_settings/settings_general/api/superadmin_settings_general.api.ts -> canonical URL contract and host transport boundary -> typed result/error handling.
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import type { SuperadminSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_general/types/SuperadminSettingsGeneralTypes';
import { SUPERADMIN_SETTINGS_GENERAL_API } from '@/app/frontend_superadmin/superadmin_settings/settings_general/config/superadmin_settings_general.url_config';

export const SUPERADMIN_SETTINGS_GENERAL_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_SETTINGS_GENERAL',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SETTINGS_GENERAL_API,
} as const;

export async function fetchSuperadminSettingsGeneral(): Promise<ApiResponse<SuperadminSettingsFormValues>> {
  return apiFetch<SuperadminSettingsFormValues>(SUPERADMIN_SETTINGS_GENERAL_API.get, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function updateSuperadminSettingsGeneral(
  payload: SuperadminSettingsFormValues,
  idempotencyKey?: string,
): Promise<ApiResponse<SuperadminSettingsFormValues>> {
  return apiFetch<SuperadminSettingsFormValues>(SUPERADMIN_SETTINGS_GENERAL_API.update, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey ?? createIdempotencyKey(),
    },
    body: JSON.stringify(payload),
  });
}

export async function resetSuperadminSettingsGeneral(
  idempotencyKey?: string,
): Promise<ApiResponse<SuperadminSettingsFormValues>> {
  return apiFetch<SuperadminSettingsFormValues>(SUPERADMIN_SETTINGS_GENERAL_API.reset, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey ?? createIdempotencyKey(),
    },
  });
}
