// RESPONSIBILITY: Define the typed API/query boundary for settings library configuration with runtime Zod validation.
// FLOW: Feature caller -> api.ts -> apiFetch -> Zod -> backend controller.

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractLibraryConfigObject } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/utils/SuperadminSettingsLibraryConfigEnvelope';
import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/config/settings_library_configuration.url_config';
import {
  NotificationConnectionStatusSchema,
  SuperadminLibraryConfigurationRecordSchema,
  SuperadminSettingsGeneralSettingsLibraryConfigurationSchema,
  type NotificationConnectionStatusDto,
  type SuperadminLibraryConfigurationRecordDto,
  type SuperadminSystemSettingsFormValues,
} from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/schemas/SuperadminSettingsGeneralSettingsLibraryConfigurationSchema';

export const SUPERADMINSYSTEMSETTINGS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_CONTROLLER_PARITY',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API,
} as const;

function assertApiOk(res: unknown, fallbackMessage: string): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success: unknown }).success === false) {
    const msg = (res as { message?: unknown }).message;
    throw new Error(typeof msg === 'string' && msg.trim().length > 0 ? msg : fallbackMessage);
  }
}

export async function fetchLibraryConfigurationSettings(): Promise<SuperadminLibraryConfigurationRecordDto> {
  const res = await apiFetch<unknown>(SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API.GET);
  assertApiOk(res, 'Failed to load library configuration.');
  const obj = extractLibraryConfigObject(res);
  const parsed = SuperadminLibraryConfigurationRecordSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Unexpected library configuration response from server.');
  }
  return parsed.data;
}

export async function updateLibraryConfigurationSettings(
  payload: SuperadminSystemSettingsFormValues,
  idempotencyKey = createIdempotencyKey(),
): Promise<SuperadminLibraryConfigurationRecordDto> {
  const validated = SuperadminSettingsGeneralSettingsLibraryConfigurationSchema.parse(payload);
  const res = await apiFetch<unknown>(SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API.UPDATE, {
    method: 'PUT',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(validated),
  });
  assertApiOk(res, 'Failed to save library configuration.');
  const obj = extractLibraryConfigObject(res);
  const parsed = SuperadminLibraryConfigurationRecordSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Unexpected library configuration update response from server.');
  }
  return parsed.data;
}

export async function testLibraryConfigurationConnection(
  idempotencyKey = createIdempotencyKey(),
): Promise<{ message: string; status: NotificationConnectionStatusDto }> {
  const res = await apiFetch<unknown>(SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_API.TEST_CONNECTION, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({}),
  });
  assertApiOk(res, 'Connection check failed.');
  const msg =
    res && typeof res === 'object' && 'message' in res && typeof (res as { message?: unknown }).message === 'string'
      ? (res as { message: string }).message
      : 'Notification connection verified.';
  const obj = extractLibraryConfigObject(res);
  const parsed = NotificationConnectionStatusSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Unexpected notification connection status response from server.');
  }
  return {
    message: msg,
    status: parsed.data,
  };
}
