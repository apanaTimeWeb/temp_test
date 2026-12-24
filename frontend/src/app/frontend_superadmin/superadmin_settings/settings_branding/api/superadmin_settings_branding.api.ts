// RESPONSIBILITY: Define the typed API/query boundary for settings branding with runtime Zod validation.
// FLOW: Feature caller -> superadmin_settings/settings_branding/api/superadmin_settings_branding.api.ts -> apiFetch -> Zod -> backend controller.

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractBrandingObject } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/utils/SuperadminSettingsBrandingEnvelope';
import { SettingsBrandingRequestError } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/utils/SuperadminSettingsBrandingError';
import { SUPERADMIN_SETTINGS_BRANDING_API } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/config/superadmin_settings_branding.url_config';
import {
  SuperadminSettingsBrandingRecordSchema,
  SuperadminSettingsBrandingSchema,
  type SuperadminSettingsBrandingRecordDto,
  type SuperadminSystemBrandingFormValues,
} from '@/app/frontend_superadmin/superadmin_settings/settings_branding/schemas/SuperadminSettingsBrandingSchema';

export const SUPERADMINSYSTEMBRANDING_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SETTINGS_BRANDING_API,
} as const;

function assertApiOk(res: unknown, fallbackMessage: string): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success: unknown }).success === false) {
    const failure = res as { statusCode?: number; errorCode?: string };
    throw new SettingsBrandingRequestError(fallbackMessage, failure.statusCode, failure.errorCode);
  }
}

export async function fetchBrandingSettings(): Promise<SuperadminSettingsBrandingRecordDto> {
  const res = await apiFetch<unknown>(SUPERADMIN_SETTINGS_BRANDING_API.GET);
  assertApiOk(res, 'Failed to load branding settings.');
  const obj = extractBrandingObject(res);
  const parsed = SuperadminSettingsBrandingRecordSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Unexpected branding settings response from server.');
  }
  return parsed.data;
}

export async function updateBrandingSettings(
  payload: SuperadminSystemBrandingFormValues,
  idempotencyKey = createIdempotencyKey(),
): Promise<SuperadminSettingsBrandingRecordDto> {
  const validated = SuperadminSettingsBrandingSchema.parse(payload);
  const res = await apiFetch<unknown>(SUPERADMIN_SETTINGS_BRANDING_API.UPDATE, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(validated),
  });
  assertApiOk(res, 'Failed to save branding settings.');
  const obj = extractBrandingObject(res);
  const parsed = SuperadminSettingsBrandingRecordSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Unexpected branding update response from server.');
  }
  return parsed.data;
}
